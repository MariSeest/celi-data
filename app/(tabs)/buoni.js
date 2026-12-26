// Buoni celiachia SSN: tetto mensile e spesa del mese con i prodotti erogabili.
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, Switch } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { useTheme } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { getBuoni, setCap, removeBuono } from '../../src/store';
import { locale } from '../../src/i18n';
import FontiUfficiali from '../../src/components/FontiUfficiali';
import { getPromemoria, setFineMese, setScadenza } from '../../src/promemoria';
import { getStoricoBuoni, getExtraMese, setExtraMese } from '../../src/store';
import { FASCE, tetto } from '../../src/buonoTetti';
import { eur } from '../../src/format';


export default function Buoni() {
  const { c } = useTheme(); const s = makeS(c);
  const [cap, setCapState] = useState('');
  const [items, setItems] = useState([]);
  useFocusEffect(useCallback(() => { getBuoni().then((b) => { setItems(b.items); setCapState(b.cap != null ? String(b.cap) : ''); }); }, []));

  const capN = parseFloat(cap.replace(',', '.')) || 0;
  const spent = items.reduce((a, i) => a + (i.eur || 0), 0);
  const left = Math.max(0, capN - spent);
  const month = new Date().toLocaleDateString(locale(), { month: 'long' });

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.hero}>
        <Text style={s.heroL}>Ti restano a {month}</Text>
        <Text style={s.heroN}>{capN ? eur(left) : '—'}</Text>
        <View style={s.bar}><View style={[s.fill, { width: `${capN ? Math.min(100, (spent / capN) * 100) : 0}%` }]} /></View>
        <Text style={s.heroL}>Spesi {eur(spent)}{capN ? ` su ${eur(capN)}` : ''}</Text>
      </View>
      <Pressable style={s.btn} onPress={() => router.push('/scontrino')}><Text style={s.btnT}>Fotografa lo scontrino</Text></Pressable>
      <Pressable onPress={() => router.push('/registro')}><Text style={{ color: c.deep, textDecorationLine: 'underline', textAlign: 'center' }}>Cerca nel Registro nazionale dei prodotti erogabili</Text></Pressable>
      <Pressable onPress={() => router.push('/dove?buono=1')} accessibilityRole="button"><Text style={{ color: c.deep, textDecorationLine: 'underline', textAlign: 'center' }}>Negozi vicini che accettano il buono</Text></Pressable>
      <Text style={{ fontWeight: '600' }}>Il tuo tetto mensile (€)</Text>
      <Input value={cap} keyboardType="decimal-pad" placeholder="Lo trovi sulla tua tessera o nell'app della Regione"
        onChangeText={(v) => { setCapState(v); const n = parseFloat(v.replace(',', '.')); if (!isNaN(n)) setCap(n); }} />
      <Text style={s.mut}>Aggiungi i prodotti dalla scheda prodotto, con "Aggiungi ai buoni del mese". La lista si azzera a inizio mese.</Text>
      {items.map((i) => (
        <View key={i.at} style={s.row}>
          <Text style={{ flex: 1 }}>{i.name}</Text>
          <Text style={{ fontWeight: '600' }}>{eur(i.eur || 0)}</Text>
          <Pressable onPress={async () => setItems(await removeBuono(i.at))} accessibilityLabel="Rimuovi"><Text style={s.mut}>✕</Text></Pressable>
        </View>
      ))}
      <Tetto s={s} onCap={(v) => { setCapState(String(v)); setCap(v); }} />
      <Costo s={s} />
      <Pressable style={s.guida} onPress={() => router.push('/guida-buono')}><Text style={{ color: c.deep, fontWeight: '600' }}>Come funziona il buono: guida passo per passo</Text></Pressable>
      <Promemoria s={s} />
      <FontiUfficiali chiavi={['registro', 'legge123', 'dm2018']} />
    </ScrollView>
  );
}

// Tetto mensile secondo il decreto 10 agosto 2018, per fascia d'età e sesso
function Tetto({ s, onCap }) {
  const { c } = useTheme();
  const [aperto, setAperto] = useState(false);
  const [fascia, setFascia] = useState(null);
  const [sesso, setSesso] = useState('F');
  const v = fascia != null ? tetto(FASCE[fascia].da, sesso) : null;
  if (!aperto) return <Pressable onPress={() => setAperto(true)}><Text style={{ color: c.deep, textAlign: 'center' }}>Non sai il tuo tetto? Calcolalo per età</Text></Pressable>;
  return (
    <View style={s.card}>
      <Text style={{ fontWeight: '600' }}>Tetto mensile per età e sesso</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[['F', 'Femmina'], ['M', 'Maschio']].map(([k, l]) => <Pressable key={k} onPress={() => setSesso(k)} style={[s.ch, sesso === k && s.chOn]}><Text style={sesso === k ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {FASCE.map((f, i) => <Pressable key={f.label} onPress={() => setFascia(i)} style={[s.ch, fascia === i && s.chOn]}><Text style={fascia === i ? { color: c.onDeep, fontWeight: '600' } : null}>{f.label}</Text></Pressable>)}
      </View>
      {v != null && (
        <>
          <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.4 }}>{`${v} € al mese`}</Text>
          <Pressable style={s.small} onPress={() => onCap(v)}><Text style={{ color: c.onDeep, fontWeight: '600' }}>Usa questo importo</Text></Pressable>
        </>
      )}
      <Text style={s.mut}>Importi del decreto del Ministero della Salute del 10 agosto 2018. Alcune Regioni applicano regole diverse: vale l'importo sulla tua tessera o nell'app della Regione.</Text>
    </View>
  );
}

// Quanto ti costa la celiachia: buono usato + spesa di tasca tua, mese per mese
function Costo({ s }) {
  const [extra, setExtra] = useState('');
  const [mesi, setMesi] = useState([]);
  const carica = () => { getExtraMese().then((v) => setExtra(v ? String(v) : '')); getStoricoBuoni().then(setMesi); };
  useFocusEffect(useCallback(() => { carica(); }, []));
  const anno = String(new Date().getFullYear());
  const tot = mesi.filter((m) => m.mese.startsWith(anno)).reduce((a, m) => ({ buono: a.buono + m.buono, extra: a.extra + m.extra }), { buono: 0, extra: 0 });
  return (
    <View style={s.card}>
      <Text style={{ fontWeight: '600' }}>Quanto ti costa la dieta senza glutine</Text>
      <Text style={s.mut}>Oltre al buono, quanto hai speso di tasca tua questo mese in prodotti senza glutine?</Text>
      <Input value={extra} keyboardType="decimal-pad" placeholder="Es. 35" onChangeText={(v) => { setExtra(v); const n = parseFloat(v.replace(',', '.')); setExtraMese(isNaN(n) ? 0 : n).then(carica); }} />
      {mesi.length > 0 && (
        <>
          <Text style={{ fontWeight: '600', marginTop: 4 }}>{`Nel ${anno}: ${eur(tot.buono)} con il buono · ${eur(tot.extra)} di tasca tua`}</Text>
          {mesi.slice(0, 12).map((m) => (
            <View key={m.mese} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.mut}>{new Date(`${m.mese}-15`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</Text>
              <Text>{`${eur(m.buono)} + ${eur(m.extra)}`}</Text>
            </View>
          ))}
        </>
      )}
      <Text style={[s.mut, { fontSize: 12 }]}>Resta sul telefono. Lo storico parte dal primo mese in cui hai usato questa sezione.</Text>
    </View>
  );
}

// Promemoria sul telefono: fine mese e scadenza dell'esenzione
function Promemoria({ s }) {
  const { c } = useTheme();
  const [p, setP] = useState({});
  const [data, setData] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { getPromemoria().then((x) => { setP(x); setData(x.scadenza || ''); }); }, []);
  const salva = async () => {
    setMsg('');
    try {
      const x = await setScadenza(data);
      setP(x);
      setMsg(!data ? 'Promemoria tolto.' : x.scadenzaIds?.length ? 'Ti avviso 30 e 7 giorni prima.' : 'Salvata. La data è troppo vicina per gli avvisi, oppure le notifiche sono spente.');
    } catch { setMsg('Scrivi la data così: 31/12/2027'); }
  };
  return (
    <View style={s.card}>
      <Text style={{ fontWeight: '600' }}>Promemoria</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ flex: 1 }}>Avvisami il 25 di ogni mese, per usare il buono prima che si azzeri</Text>
        <Switch value={!!p.fineMese} onValueChange={async (on) => setP(await setFineMese(on))} trackColor={{ true: c.deep }} accessibilityLabel="Promemoria di fine mese" />
      </View>
      <Text>Scadenza dell'esenzione per celiachia</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={data} onChangeText={setData} placeholder="GG/MM/AAAA" keyboardType="numbers-and-punctuation" maxLength={10} />
        <Pressable style={s.small} onPress={salva}><Text style={{ color: c.onDeep, fontWeight: '600' }}>Salva</Text></Pressable>
      </View>
      <Text style={s.mut}>Ti avviso 30 e 7 giorni prima, così prenoti il rinnovo con la ASL in tempo. La data resta sul telefono.</Text>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 10, marginTop: 6 },
  ch: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg },
  chOn: { backgroundColor: c.deep, borderColor: c.deep },
  guida: { borderWidth: 1, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
  small: { minWidth: 64, minHeight: 46, borderRadius: 12, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  hero: { backgroundColor: c.deep, borderRadius: 20, padding: 18, gap: 6 },
  heroL: { color: c.onDeep, opacity: 0.9 },
  heroN: { color: c.onDeep, fontSize: 44, fontWeight: '800', letterSpacing: -0.4 },
  bar: { height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden', marginTop: 6 },
  fill: { height: 12, backgroundColor: '#ffffff', borderRadius: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
