// Card per il ristorante: per te, per la famiglia e per parenti o amici aggiunti a mano (anche senza profilo).
// Si scelgono allergie, intolleranze, gravidanza e lingua; si mostra al cameriere, si condivide come immagine o,
// si salva in Apple Wallet (iPhone) o Google Wallet (Android). Funziona offline (tranne Wallet). I dati restano sul telefono.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, Alert, Platform, Switch, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import Icon from '../src/components/Icon';
import { LINGUE, VOCI, GRAVIDANZA, testoCard, leggiPersone, salvaPersone, leggiExtra, salvaExtra, linkCard, ORE_OSPITE } from '../src/cardPasto';
import { TRACCE } from '../src/score';
import QR from '../src/components/QR';
import { aggiungiAWallet, WALLET_ATTIVO } from '../src/wallet';
import { KID } from '../src/bambino';
import Peluche from '../src/components/Peluche';

const nuovoId = () => `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export default function Card() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles } = useModes();
  const [extra, setExtra] = useState([]);          // parenti e amici aggiunti qui
  const [scelteProfili, setScelte] = useState({}); // per i profili famiglia: voci gravidanza e "anche…"
  const [selId, setSel] = useState(null);
  const par = useLocalSearchParams();
  const [lingua, setLingua] = useState(LINGUE.some(([k]) => k === par.lingua) ? par.lingua : 'en');
  const [modifica, setModifica] = useState(false);
  const [wallet, setWallet] = useState(false);
  const [qr, setQr] = useState(false);
  const card = useRef(null);

  useEffect(() => { leggiPersone().then(setExtra); leggiExtra().then(setScelte); }, []);

  // Tutte le persone: prima i profili famiglia (nome e intolleranze vengono dal profilo), poi quelle aggiunte qui
  const persone = useMemo(() => [
    // Profili famiglia: quello che c'è nel profilo, più le aggiunte fatte solo sulla card (allergie, gravidanza…)
    ...profiles.map((p) => {
      const x = scelteProfili[p.id] || {};
      return { ...x, id: `prof_${p.id}`, nome: p.name, famiglia: true, profiloId: p.id, bambino: !!p.child, dalProfilo: p.modes, tracce: p.tracce || 'attenzione',
        modes: [...new Set([...p.modes, ...(x.aggiunte || []), ...(x.gravidanza ? ['gravidanza'] : [])])] };
    }),
    ...extra,
  ], [profiles, extra, scelteProfili]);
  const p = persone.find((x) => x.id === selId) || persone[0];
  const t = p ? testoCard(p, lingua) : null;

  const aggiorna = (patch) => {
    if (p.famiglia) {
      const v = { ...scelteProfili, [p.profiloId]: { ...scelteProfili[p.profiloId], ...patch } };
      setScelte(v); salvaExtra(v);
    } else {
      const v = extra.map((x) => (x.id === p.id ? { ...x, ...patch } : x));
      setExtra(v); salvaPersone(v);
    }
  };
  const aggiungi = (ospite) => {
    const n = { id: nuovoId(), nome: '', modes: [], altro: '', ...(ospite ? { scade: Date.now() + ORE_OSPITE * 3600e3 } : {}) };
    const v = [...extra, n]; setExtra(v); salvaPersone(v); setSel(n.id); setModifica(true);
  };
  const elimina = () => Alert.alert('Eliminare la card?', `La card di ${p.nome || 'questa persona'} viene tolta da questo telefono.`, [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Elimina', style: 'destructive', onPress: () => { const v = extra.filter((x) => x.id !== p.id); setExtra(v); salvaPersone(v); setSel(null); setModifica(false); } },
  ]);
  // Per i profili famiglia le voci del profilo restano fisse: si aggiungono o tolgono solo quelle in più sulla card
  const dalProfilo = (k) => !!p.famiglia && p.dalProfilo.includes(k);
  const commuta = (k) => {
    if (dalProfilo(k)) return;
    if (p.famiglia) {
      const agg = p.aggiunte || [];
      aggiorna({ aggiunte: agg.includes(k) ? agg.filter((x) => x !== k) : [...agg, k] });
      return;
    }
    const modes = p.modes.includes(k) ? p.modes.filter((x) => x !== k) : [...p.modes, k];
    aggiorna({ modes });
  };
  const gravVoci = p?.gravVoci || Object.keys(GRAVIDANZA);
  const commutaGrav = (k) => aggiorna({ gravVoci: gravVoci.includes(k) ? gravVoci.filter((x) => x !== k) : [...gravVoci, k] });
  const setGravidanza = (on) => {
    if (dalProfilo('gravidanza')) return;
    if (p.famiglia) aggiorna({ gravidanza: on });
    else aggiorna({ modes: on ? [...new Set([...p.modes, 'gravidanza'])] : p.modes.filter((x) => x !== 'gravidanza') });
  };

  const condividi = async () => {
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('no');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Card per il ristorante' });
    } catch { Alert.alert('Non riesco a condividere', 'Riprova tra poco, oppure mostra direttamente lo schermo.'); }
  };
  const inWallet = async () => {
    setWallet(true);
    const r = await aggiungiAWallet(p, lingua);
    setWallet(false);
    if (r.errore) Alert.alert(Platform.OS === 'ios' ? 'Apple Wallet' : 'Google Wallet', r.errore);
  };

  if (!p) return null;
  const vuota = !t.voci.length && !t.altro && !t.grav.length;
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.mut}>Scegli la persona e la lingua, poi mostra la card al cameriere o mandala alla cucina.</Text>

      <View style={s.chips}>
        {persone.map((x) => (
          <Pressable key={x.id} onPress={() => { setSel(x.id); setModifica(!x.nome); }} style={[s.chip, x.id === p.id && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: x.id === p.id }}>
            <Text style={[s.chipT, x.id === p.id && { color: c.onDeep }]}>{`${x.nome || 'Senza nome'}${x.scade ? ' · ospite' : ''}`}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => aggiungi(false)} style={[s.chip, s.chipAdd]} accessibilityRole="button" accessibilityLabel="Aggiungi una persona">
          <Text style={[s.chipT, { color: c.deep }]}>+ Persona</Text>
        </Pressable>
        <Pressable onPress={() => aggiungi(true)} style={[s.chip, s.chipAdd]} accessibilityRole="button" accessibilityLabel="Aggiungi un ospite per oggi, si cancella dopo 24 ore">
          <Text style={[s.chipT, { color: c.deep }]}>+ Ospite per oggi</Text>
        </Pressable>
      </View>

      <View style={s.chips}>
        {LINGUE.map(([k, sigla, nome]) => (
          <Pressable key={k} onPress={() => setLingua(k)} style={[s.chip, lingua === k && s.chipScuro]} accessibilityRole="button" accessibilityLabel={nome} accessibilityState={{ selected: lingua === k }}>
            <Text style={[s.chipT, lingua === k && { color: c.bg }]}>{lingua === k ? `${sigla} ${nome}` : sigla}</Text>
          </Pressable>
        ))}
      </View>

      {/* La card: sempre chiara, anche col tema scuro, perché la legge il personale del ristorante. Per i bambini è azzurra, con l'orsetto */}
      <View ref={card} collapsable={false} style={[s.card, p.bambino && s.cardBimbo]}>
        {p.bambino && <Peluche tipo="orso" size={64} style={s.orsetto} />}
        <Text style={[s.kicker, p.bambino && { color: KID.indaco }]}>CELÌ · {t.titolo.toUpperCase()}</Text>
        <Text style={[s.nome, p.bambino && { color: KID.ink, marginRight: 56 }]}>{p.nome || '…'}</Text>
        <Text style={s.testo}>{t.intro}</Text>
        {!!t.voci.length && (
          <View style={{ gap: 8 }}>
            <Text style={s.h}>{t.nonPosso}</Text>
            <View style={s.tags}>{t.voci.map((v) => <Text key={v} style={[s.tag, p.bambino && s.tagBimbo]}>{v}</Text>)}</View>
          </View>
        )}
        {!!t.altro && <Text style={s.testo}>{t.altro}</Text>}
        {!!t.grav.length && (
          <View style={s.grav}>
            <Text style={[s.h, { color: '#9B1C4B' }]}>{t.gravidanzaTitolo}</Text>
            <Text style={s.testo}>{t.incinta}</Text>
            {t.grav.map((v) => <Text key={v} style={s.riga}>•  {v}</Text>)}
          </View>
        )}
        {t.note.map((n) => <Text key={n} style={s.nota}>{n}</Text>)}
        {vuota ? <Text style={s.nota}>Tocca "Modifica" per scegliere cosa non può mangiare.</Text> : <Text style={s.grazie}>{t.grazie}</Text>}
      </View>

      {!!p.scade && <Text style={[s.mut, { fontSize: 13 }]}>{`Ospite per un giorno: la card si cancella da sola ${new Date(p.scade).toLocaleString('it-IT', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.`}</Text>}
      <Pressable onPress={() => setQr((v) => !v)} disabled={vuota} style={({ pressed }) => [s.ghost, (pressed || vuota) && { opacity: 0.6 }]} accessibilityRole="button" accessibilityState={{ expanded: qr }}>
        <Icon name="scan" size={18} color={c.deep} /><Text style={[s.btnT, { color: c.deep }]}>{qr ? 'Nascondi il QR' : 'Mostra il QR al cameriere'}</Text>
      </Pressable>
      {qr && !vuota && (
        <View style={s.qrBox}>
          <QR valore={linkCard(p, lingua)} size={230} />
          <Text style={[s.mut, { textAlign: 'center', fontSize: 13 }]}>Il cameriere lo inquadra con la fotocamera e la card si apre sul suo telefono, nella sua lingua. I dati sono solo nel codice: non passano dal nostro server.</Text>
        </View>
      )}
      <Pressable onPress={condividi} disabled={vuota} style={({ pressed }) => [s.btn, (pressed || vuota) && { opacity: 0.6 }]} accessibilityRole="button">
        <Icon name="upload" size={18} color={c.onDeep} /><Text style={s.btnT}>Condividi come immagine</Text>
      </Pressable>
      {WALLET_ATTIVO && (Platform.OS === 'ios' || Platform.OS === 'android') && (
        <Pressable onPress={inWallet} disabled={vuota || wallet} style={({ pressed }) => [s.wallet, (pressed || vuota) && { opacity: 0.6 }]} accessibilityRole="button">
          {wallet ? <ActivityIndicator color="#fff" /> : <><Icon name="ticket" size={18} color="#fff" /><Text style={[s.btnT, { color: '#fff' }]}>{Platform.OS === 'ios' ? 'Aggiungi ad Apple Wallet' : 'Salva in Google Wallet'}</Text></>}
        </Pressable>
      )}
      <Pressable onPress={() => setModifica((v) => !v)} style={({ pressed }) => [s.ghost, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityState={{ expanded: modifica }}>
        <Icon name="note" size={18} color={c.deep} /><Text style={[s.btnT, { color: c.deep }]}>{modifica ? 'Chiudi modifica' : 'Modifica'}</Text>
      </Pressable>

      {modifica && (
        <View style={s.box}>
          {p.famiglia ? (
            <>
              <Text style={s.mut}>Nome e voci del profilo famiglia di {p.nome} restano come sono. Qui puoi aggiungere altro solo per la card.</Text>
              <Pressable onPress={() => router.push('/famiglia')} style={s.link}><Text style={{ color: c.deep, fontWeight: '700' }}>Modifica il profilo in Profili famiglia</Text></Pressable>
            </>
          ) : (
            <>
              <Text style={s.label}>Nome</Text>
              <Input value={p.nome} onChangeText={(nome) => aggiorna({ nome: nome.slice(0, 40) })} placeholder="Es. nonna Rita" accessibilityLabel="Nome sulla card" maxLength={40} />
              <View style={s.riga2}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', fontSize: 16 }}>È un bambino</Text>
                  <Text style={[s.mut, { fontSize: 13 }]}>La card diventa azzurra, con l'orsetto</Text>
                </View>
                <Switch value={!!p.bambino} onValueChange={(v) => aggiorna({ bambino: v })} trackColor={{ true: KID.indaco }} />
              </View>
            </>
          )}
          <Text style={s.label}>Allergie, intolleranze e scelte alimentari</Text>
          <View style={s.chips}>
            {Object.entries(VOCI).map(([k, v]) => {
              const on = p.modes.includes(k); const fisso = dalProfilo(k);
              return (
                <Pressable key={k} onPress={() => commuta(k)} disabled={fisso} style={[s.chip, on && s.chipOn, fisso && { opacity: 0.75 }]} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: fisso }} accessibilityHint={fisso ? 'Dal profilo famiglia' : undefined}>
                  <Text style={[s.chipT, on && { color: c.onDeep }]}>{fisso ? `${v.app} · profilo` : v.app}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={s.label}>Tracce ("può contenere")</Text>
          {p.famiglia ? (
            <Text style={[s.mut, { fontSize: 13 }]}>{`${TRACCE[p.tracce].label}: si cambia nel profilo famiglia.`}</Text>
          ) : (
            <View style={s.chips}>
              {Object.entries(TRACCE).map(([k, v]) => {
                const on = (p.tracce || 'attenzione') === k;
                return (
                  <Pressable key={k} onPress={() => aggiorna({ tracce: k })} style={[s.chip, on && s.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityHint={v.text}>
                    <Text style={[s.chipT, on && { color: c.onDeep }]}>{v.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <Text style={s.label}>Altro da evitare (scritto così com'è)</Text>
          <Input value={p.altro || ''} onChangeText={(altro) => aggiorna({ altro: altro.slice(0, 120) })} placeholder="Es. nichel, kiwi, fragole" accessibilityLabel="Altro da evitare" maxLength={120} />

          <View style={s.riga2}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>In gravidanza</Text>
              <Text style={[s.mut, { fontSize: 13 }]}>Si aggiunge alle allergie e intolleranze: cosa evitare per toxoplasmosi, listeria, mercurio e alcol</Text>
            </View>
            <Switch value={p.modes.includes('gravidanza')} onValueChange={setGravidanza} trackColor={{ true: c.deep }} disabled={dalProfilo('gravidanza')} />
          </View>
          {dalProfilo('gravidanza') && <Text style={[s.mut, { fontSize: 13 }]}>Attiva nel profilo famiglia.</Text>}
          {p.modes.includes('gravidanza') && (
            <>
              <Text style={s.label}>Voci sulla card (togli quelle che il medico ti ha detto di non considerare)</Text>
              {Object.entries(GRAVIDANZA).map(([k, v]) => (
                <View key={k} style={s.riga2}>
                  <Text style={{ flex: 1 }}>{v.it}</Text>
                  <Switch value={gravVoci.includes(k)} onValueChange={() => commutaGrav(k)} trackColor={{ true: c.deep }} />
                </View>
              ))}
              <Text style={[s.mut, { fontSize: 13 }]}>Indicazioni generali, dalle fonti qui sotto: segui sempre quelle del tuo medico o della tua ostetrica.</Text>
              <FontiUfficiali chiavi={['issToxo', 'issListeria']} />
            </>
          )}
          {!p.famiglia && (
            <Pressable onPress={elimina} style={s.link} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '700' }}>Elimina questa card</Text></Pressable>
          )}
        </View>
      )}
      <Text style={[s.mut, { fontSize: 13, textAlign: 'center' }]}>Le card restano solo su questo telefono. Traduzioni indicative: in caso di dubbio chiedi di parlare con lo chef.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 14, paddingBottom: 40 },
  mut: { color: c.mut },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: c.soft },
  chipOn: { backgroundColor: c.deep },
  chipScuro: { backgroundColor: c.ink },
  chipAdd: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: c.deep, borderStyle: 'dashed' },
  chipT: { fontWeight: '700', fontSize: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 20, gap: 12, borderWidth: 2, borderColor: '#C6283D', borderStyle: 'dashed' },
  cardBimbo: { backgroundColor: '#E3F2FF', borderColor: KID.indaco },
  orsetto: { position: 'absolute', right: 12, top: 10 },
  tagBimbo: { color: KID.indacoScuro, backgroundColor: '#FFFFFF' },
  kicker: { color: '#C6283D', fontWeight: '800', fontSize: 11, letterSpacing: 1.2 },
  nome: { color: '#15161A', fontSize: 30, fontWeight: '800', letterSpacing: -0.8 },
  testo: { color: '#15161A', fontSize: 16, lineHeight: 23 },
  h: { color: '#15161A', fontSize: 16, fontWeight: '800' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { color: '#A21E31', backgroundColor: '#FFF5F5', fontWeight: '700', fontSize: 15, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  grav: { backgroundColor: '#FDF0F5', borderRadius: 14, padding: 14, gap: 6 },
  riga: { color: '#15161A', fontSize: 15, lineHeight: 21 },
  nota: { color: '#6B6E76', fontSize: 14, lineHeight: 20 },
  grazie: { color: '#15161A', fontWeight: '700', fontSize: 15 },
  btn: { flexDirection: 'row', gap: 8, backgroundColor: c.deep, borderRadius: 13, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  wallet: { flexDirection: 'row', gap: 8, backgroundColor: '#000000', borderRadius: 13, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  ghost: { flexDirection: 'row', gap: 8, borderWidth: 1.5, borderColor: c.line, borderRadius: 13, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: c.onDeep, fontWeight: '700', fontSize: 16 },
  box: { gap: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 16 },
  label: { fontWeight: '700', marginTop: 6 },
  riga2: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  link: { paddingVertical: 8 },
  qrBox: { alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: c.line },
});
