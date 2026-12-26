// Richiami del Ministero della Salute che riguardano i prodotti salvati e quelli in dispensa.
// P0 dell'11/12/2026: scheda completa (F102), controllo del lotto (F101), dispensa (F100), stato del controllo (F110),
// apertura dalla notifica anche dopo averla chiusa (F099).
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Linking, StyleSheet, Share } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getRecalls, getRegistroUsciti, getRecallStatus, getRecentRecalls, cercaRichiami } from '../src/api';
import { getDispensa } from '../src/store';
import { confrontaLotto, richiamiPerDispensa, estraiLotti } from '../src/lotti';
import { takePhoto, readText } from '../src/ocr';
import { ensurePermission } from '../src/permissions';
import { registerPush } from '../src/push';
import { locale } from '../src/i18n';
import FontiUfficiali from '../src/components/FontiUfficiali';
import { useModes } from '../src/mode';
import { MODES } from '../src/score';
import { richiamiPerAllergeni } from '../src/richiamiAllergeni';

const ORE = 3600000;
const URL_MINISTERO = 'https://www.salute.gov.it/new/it/avvisi/avvisi-e-richiami-di-prodotti-alimentari/';
const quando = (d) => new Date(d).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// Richiami inseriti a mano dal pannello (prima del Ministero): il link è quello della fonte, con il segno #manuale
const manuale = (u) => /#manuale$/.test(u || '');
const fonteUrl = (u) => (u || '').replace(/#manuale$/, '');

export default function Richiami() {
  const { c } = useTheme(); const s = makeS(c);
  const { id } = useLocalSearchParams();
  const [list, setList] = useState(null);
  const [push, setPush] = useState(false);
  const [usciti, setUsciti] = useState([]);
  const [stato, setStato] = useState(null);
  const [dispensa, setDispensa] = useState([]);
  const [visti, setVisti] = useState({});
  useEffect(() => {
    getRecalls().then(setList).catch(() => setList([]));
    getRegistroUsciti().then(setUsciti).catch(() => {});
    getRecallStatus().then(setStato).catch(() => setStato({ errore: 'rete' }));
    Promise.all([getDispensa(), getRecentRecalls()]).then(([d, r]) => setDispensa(richiamiPerDispensa(d, r))).catch(() => {});
    AsyncStorage.getItem('richiami_visti').then((v) => setVisti(JSON.parse(v || '{}'))).catch(() => {});
  }, []);
  const segna = async (rid, esito) => {
    const n = { ...visti, [rid]: { esito, at: Date.now() } };
    setVisti(n); await AsyncStorage.setItem('richiami_visti', JSON.stringify(n));
  };

  const ok = stato?.ultimo_ok ? Date.parse(stato.ultimo_ok) : null;
  const vecchio = !ok || Date.now() - ok > 36 * ORE || !!stato?.errore;

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text>Controlliamo ogni giorno i richiami pubblicati dal Ministero della Salute e li confrontiamo con i prodotti che hai salvato e con la tua dispensa. Ti avvisiamo anche se un prodotto salvato esce dal Registro nazionale.</Text>

      {stato && (vecchio ? (
        <View style={[s.card, { borderColor: '#d7263d', borderWidth: 2 }]} accessibilityRole="alert">
          <Text style={{ fontWeight: '600', color: '#d7263d' }}>Il controllo automatico non è aggiornato</Text>
          <Text>{ok ? `L'ultimo controllo riuscito è del ${quando(ok)}.` : 'Non risulta ancora un controllo riuscito.'} Nel frattempo potrebbero essere usciti nuovi richiami: controlla direttamente il sito del Ministero.</Text>
          <Pressable onPress={() => Linking.openURL(URL_MINISTERO)} accessibilityRole="link"><Text style={{ color: c.deep, fontWeight: '600' }}>Apri i richiami sul sito del Ministero</Text></Pressable>
        </View>
      ) : (
        <Text style={s.mut}>{`Ultimo controllo riuscito: ${quando(ok)}.`}</Text>
      ))}

      <Pressable style={s.btn} onPress={async () => setPush(!!(await registerPush()))}>
        <Text style={s.btnT}>{push ? 'Notifiche attive ✓' : 'Attiva le notifiche'}</Text>
      </Pressable>

      {dispensa.length > 0 && <Text style={s.h}>Nella tua dispensa</Text>}
      {dispensa.map(({ dispensa: d, richiamo: r }) => (
        <Scheda key={`d${d.at}-${r.id}`} r={{ ...r, saved_name: d.name, match: 'possibile' }} aperta={String(r.id) === String(id)} visto={visti[r.id]} onVisto={segna} origine="dispensa" />
      ))}

      {usciti.length > 0 && <Text style={s.h}>Usciti dal Registro nazionale</Text>}
      {usciti.map((u) => (
        <Pressable key={u.ean} style={s.card} onPress={() => router.push(`/prodotto/${u.ean}`)}>
          <Text style={{ fontWeight: '600', color: '#ef7d22' }}>Non più erogabile con i buoni SSN</Text>
          <Text style={{ fontWeight: '600' }}>{u.name || u.nome}</Text>
          <Text style={s.mut}>Tolto dal Registro del Ministero{u.aggiornato ? ` nell'elenco del ${u.aggiornato}` : ''}. Il prodotto potrebbe essere cambiato: rileggi l'etichetta.</Text>
        </Pressable>
      ))}

      {list?.length > 0 && <Text style={s.h}>Sui prodotti che hai salvato</Text>}
      {list?.length === 0 && !dispensa.length && (
        <Text style={s.mut}>{ok && !vecchio ? `Nessun richiamo trovato sui tuoi prodotti salvati e in dispensa al controllo del ${quando(ok)}.` : 'Nessun richiamo trovato, ma il controllo non è aggiornato: verifica sul sito del Ministero.'}</Text>
      )}
      {list?.map((r) => <Scheda key={`${r.id}-${r.ean}`} r={r} aperta={String(r.id) === String(id)} visto={visti[r.id]} onVisto={segna} origine="salvati" />)}

      <PerAllergeni />
      <Archivio visti={visti} onVisto={segna} />
      <FontiUfficiali chiavi={['richiami', 'registro']} />
    </ScrollView>
  );
}

// Richiami recenti per gli allergeni dei tuoi profili (glutine, latte, frutta a guscio…), anche su prodotti mai salvati
function PerAllergeni() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const [lista, setLista] = useState(null);
  useEffect(() => { getRecentRecalls(60).then((r) => setLista(richiamiPerAllergeni(r, modes))).catch(() => setLista([])); }, [modes.join()]);
  if (!lista?.length) return null;
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      <Text style={s.h}>Per i tuoi allergeni (ultimi 60 giorni)</Text>
      {lista.slice(0, 10).map((r) => (
        <Pressable key={r.id} style={s.card} onPress={() => r.url && Linking.openURL(fonteUrl(r.url))}>
          <Text style={{ fontWeight: '600' }}>{`${r.brand || ''} · ${r.product || ''}`}</Text>
          <Text style={{ color: '#d7263d', fontWeight: '600' }}>{r.reason}</Text>
          <Text style={s.mut}>{`Riguarda: ${r.per.map((m) => MODES[m]).join(', ')}${r.published_at ? ` · ${new Date(r.published_at).toLocaleDateString('it-IT')}` : ''}`}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// F105: archivio dei richiami, per marchio, prodotto o lotto
function Archivio({ visti, onVisto }) {
  const { c } = useTheme(); const s = makeS(c);
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const cerca = async () => { if (q.trim().length < 2) return; setRes(await cercaRichiami(q.trim()).catch(() => [])); };
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      <Text style={s.h}>Cerca nell'archivio dei richiami</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={q} onChangeText={setQ} placeholder="Marchio, prodotto o lotto" onSubmitEditing={cerca} returnKeyType="search" />
        <Pressable onPress={cerca} style={{ backgroundColor: c.deep, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' }} accessibilityRole="button"><Text style={{ color: c.onDeep, fontWeight: '600' }}>Cerca</Text></Pressable>
      </View>
      {res && !res.length && <Text style={s.mut}>Nessun richiamo trovato nell'archivio di Celì. L'archivio parte da quando Celì ha iniziato a leggere gli avvisi: per quelli più vecchi guarda il sito del Ministero.</Text>}
      {res?.map((r) => <Scheda key={`a${r.id}`} r={{ ...r, match: 'archivio' }} visto={visti[r.id]} onVisto={onVisto} origine="archivio" />)}
    </View>
  );
}

// Scheda completa del richiamo, con il controllo del lotto
function Scheda({ r, aperta, visto, onVisto, origine }) {
  const { c } = useTheme(); const s = makeS(c);
  const [open, setOpen] = useState(aperta);
  const [lotto, setLotto] = useState('');
  const [proposte, setProposte] = useState(null);   // F103: lotti letti dalla foto, da confermare
  const fotoLotto = async () => {
    if (!(await ensurePermission('camera'))) return;
    try {
      const uri = await takePhoto(); if (!uri) return;
      const l = estraiLotti(await readText(uri));
      setProposte(l);
      if (l.length === 1) setLotto(l[0]);
    } catch { setProposte([]); }
  };
  // F109: l'esito del controllo si condivide con la famiglia con un messaggio, senza dati sul server
  const condividi = () => Share.share({ message: `Richiamo ${r.brand} · ${r.product} (${r.reason}). ${lotto ? `Ho controllato il nostro lotto ${lotto.toUpperCase()}: ${esito === 'coinvolto' ? 'È TRA QUELLI RICHIAMATI, non consumarlo.' : esito === 'non_in_elenco' ? 'non risulta nell\'elenco dei lotti richiamati.' : 'l\'avviso non riporta i lotti in modo chiaro, meglio non consumarlo.'}` : 'Controlla il lotto della confezione che abbiamo in casa.'}${r.url ? `\nAvviso ufficiale: ${r.url}` : ''}` });
  const esito = lotto ? confrontaLotto(lotto, r.lotti) : null;
  const d = r.dettagli || {};
  const righe = [
    ['Prodotto', d.nome || r.product], ['Marchio', d.marchio || r.brand], ['Produttore', d.produttore], ['Stabilimento', d.stabilimento],
    ['Lotti', r.lotti || d.lotti], ['Scadenza o TMC', r.scadenza || d.scadenza], ['Formato', r.formato || d.formato],
    ['Motivo', d.motivo || r.reason], ['Cosa fare', d.avvertenze],
  ].filter(([, v]) => v);
  return (
    <View style={[s.card, visto ? { opacity: 0.75 } : null]}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={{ fontWeight: '600', color: '#d7263d' }}>{r.reason}</Text>
        <Text style={{ fontWeight: '600' }}>{r.brand} · {r.product}</Text>
        <Text style={s.mut}>Pubblicato il {new Date(r.published_at).toLocaleDateString(locale())}{origine === 'archivio' ? '' : ` · ${origine === 'dispensa' ? 'in dispensa' : 'salvato'}: "${r.saved_name}"`}</Text>
        {origine !== 'archivio' && <Text style={s.mut}>{r.match === 'esatto' ? 'Stesso prodotto' : 'Possibile corrispondenza: controlla marchio, formato e lotto'}</Text>}
        {visto && <Text style={s.mut}>{`Controllato da te il ${new Date(visto.at).toLocaleDateString(locale())}${visto.esito === 'non_coinvolto' ? ': il tuo lotto non è coinvolto' : visto.esito === 'coinvolto' ? ': lotto coinvolto' : ''}`}</Text>}
        <Text style={{ color: c.deep, fontWeight: '600' }}>{open ? 'Chiudi la scheda' : 'Apri la scheda completa'}</Text>
      </Pressable>
      {open && (
        <View style={{ gap: 6, marginTop: 6 }}>
          {righe.map(([k, v]) => <Text key={k}><Text style={{ fontWeight: '600' }}>{k}: </Text>{v}</Text>)}
          <Text style={{ fontWeight: '600', marginTop: 4 }}>Controlla il tuo lotto</Text>
          <Input value={lotto} onChangeText={setLotto} autoCapitalize="characters" autoCorrect={false} placeholder="Scrivi il lotto come sulla confezione" accessibilityLabel="Lotto della tua confezione" />
          <Pressable onPress={fotoLotto}><Text style={{ color: c.deep, fontWeight: '600' }}>Oppure fotografa il lotto sulla confezione</Text></Pressable>
          {proposte && (proposte.length ? (
            <View style={{ gap: 4 }}>
              <Text style={s.mut}>Ho letto questi codici: tocca quello giusto e controlla carattere per carattere (0 e O, 1 e I si confondono).</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {proposte.map((x) => (
                  <Pressable key={x} onPress={() => setLotto(x)} style={{ borderWidth: 1, borderColor: lotto.toUpperCase() === x ? c.deep : c.line, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 }}>
                    <Text style={{ fontWeight: '600', letterSpacing: 1 }}>{x}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : <Text style={s.mut}>Non ho trovato un codice di lotto nella foto: scrivilo a mano.</Text>)}
          {esito === 'coinvolto' && <Text style={{ fontWeight: '600', color: '#d7263d' }}>Il tuo lotto è tra quelli richiamati: non consumarlo e segui le istruzioni dell'avviso.</Text>}
          {esito === 'non_in_elenco' && <Text style={{ fontWeight: '600' }}>Il lotto che hai scritto non è nell'elenco. Ricontrolla lettere e zeri, e anche formato e scadenza: in caso di dubbio non consumarlo.</Text>}
          {esito === 'da_controllare' && <Text style={{ fontWeight: '600' }}>L'avviso non riporta i lotti in modo leggibile: controlla la scheda ufficiale.</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {manuale(r.url) && <Text style={s.mut}>Avviso pubblicato da catena, produttore o AIC: Celì lo ha inserito prima che comparisse sul portale del Ministero.</Text>}
            {r.url && <Pressable onPress={() => Linking.openURL(fonteUrl(r.url))} accessibilityRole="link"><Text style={{ color: c.deep, fontWeight: '600' }}>{manuale(r.url) ? "Apri l'avviso originale" : 'Avviso ufficiale del Ministero'}</Text></Pressable>}
            <Pressable onPress={condividi}><Text style={{ color: c.deep, fontWeight: '600' }}>Avvisa la famiglia</Text></Pressable>
            <Pressable onPress={() => onVisto(r.id, esito === 'non_in_elenco' ? 'non_coinvolto' : esito === 'coinvolto' ? 'coinvolto' : 'visto')}><Text style={{ color: c.deep, fontWeight: '600' }}>Ho controllato</Text></Pressable>
          </View>
          {!!r.testo && <Text style={[s.mut, { fontSize: 12 }]}>Testo dell'avviso: {r.testo.slice(0, 1200)}{r.testo.length > 1200 ? '…' : ''}</Text>}
        </View>
      )}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  h: { fontWeight: '600', fontSize: 16 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 4 },
});
