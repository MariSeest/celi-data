// Le tue statistiche (16): calcolate dalla cronologia sul telefono e dai tuoi contributi.
import { useCallback, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { getHistory } from '../src/history';
import { myStats } from '../src/api';
import { getBuoni, getStoricoBuoni } from '../src/store';
import { getMaiPiu } from '../src/maiPiu';
import { MODES } from '../src/score';
import Icon from '../src/components/Icon';

export default function Statistiche() {
  const { c } = useTheme(); const s = makeS(c);
  const [h, setH] = useState([]);
  const [me, setMe] = useState(null);
  const [buoni, setBuoni] = useState(null);
  const [storico, setStorico] = useState([]);
  const [mp, setMp] = useState([]);
  const [mese, setMese] = useState(0);   // 0 = questo mese, 1 = il mese scorso
  useFocusEffect(useCallback(() => {
    getHistory().then(setH); myStats().then(setMe).catch(() => {});
    getBuoni().then(setBuoni).catch(() => {}); getStoricoBuoni().then(setStorico).catch(() => {}); getMaiPiu().then(setMp).catch(() => {});
  }, []));

  const week = Date.now() - 7 * 864e5, month = Date.now() - 30 * 864e5;
  const lv = h.map((x) => Object.values(x.levels || {}));
  const ok = lv.filter((l) => l.length && l.every((v) => ['A', 'B'].includes(v))).length;
  const bad = lv.filter((l) => l.some((v) => ['D', 'E'].includes(v))).length;
  const brands = {}; h.forEach((x) => { const b = (x.brand || '').split(',')[0].trim(); if (b) brands[b] = (brands[b] || 0) + 1; });
  const top = Object.entries(brands).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const days = new Set(h.map((x) => new Date(x.at).toDateString()));
  let streak = 0; for (let d = new Date(); days.has(d.toDateString()); d.setDate(d.getDate() - 1)) streak++;
  const modes = {}; h.forEach((x) => Object.keys(x.levels || {}).forEach((m) => { modes[m] = (modes[m] || 0) + 1; }));
  // Riepilogo mensile: tutto calcolato sul telefono (un prodotto conta una volta, all'ultima scansione del mese)
  const oggi = new Date();
  const inizio = new Date(oggi.getFullYear(), oggi.getMonth() - mese, 1).getTime();
  const fine = new Date(oggi.getFullYear(), oggi.getMonth() - mese + 1, 1).getTime();
  const delMese = h.filter((x) => x.at >= inizio && x.at < fine);
  const lvM = delMese.map((x) => Object.values(x.levels || {}));
  const okM = lvM.filter((l) => l.length && l.every((v) => ['A', 'B'].includes(v))).length;
  const evitaM = lvM.filter((l) => l.some((v) => ['D', 'E'].includes(v))).length;
  const bimboM = delMese.filter((x) => x.bambino).length;
  const mpM = mp.filter((x) => x.at >= inizio && x.at < fine).length;
  const idMese = `${new Date(inizio).getFullYear()}-${String(new Date(inizio).getMonth() + 1).padStart(2, '0')}`;
  const bM = storico.find((x) => x.mese === idMese);
  const nomeMese = new Date(inizio).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  const box = (n, t, e) => <View style={s.box}><Icon name={e} size={20} /><Text style={s.n}>{n}</Text><Text style={s.mut}>{t}</Text></View>;

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={[s.card, { gap: 8 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[s.h, { flex: 1, fontSize: 18 }]}>{`Il tuo mese: ${nomeMese}`}</Text>
          <Text onPress={() => setMese(mese ? 0 : 1)} style={{ color: c.deep, fontWeight: '700' }} accessibilityRole="button">{mese ? 'Questo mese' : 'Mese scorso'}</Text>
        </View>
        <View style={s.row}><Text style={{ flex: 1 }}>Prodotti controllati</Text><Text style={{ fontWeight: '700' }}>{delMese.length}</Text></View>
        <View style={s.row}><Text style={{ flex: 1 }}>Adatti a tutta la famiglia</Text><Text style={{ fontWeight: '700', color: '#0b7a4b' }}>{okM}</Text></View>
        <View style={s.row}><Text style={{ flex: 1 }}>Da evitare, scoperti prima di comprarli</Text><Text style={{ fontWeight: '700', color: '#d7263d' }}>{evitaM}</Text></View>
        {bimboM > 0 && <View style={s.row}><Text style={{ flex: 1 }}>Scansionati in modalità bambino</Text><Text style={{ fontWeight: '700' }}>{bimboM}</Text></View>}
        {mpM > 0 && <View style={s.row}><Text style={{ flex: 1 }}>Aggiunti alla lista "mai più"</Text><Text style={{ fontWeight: '700' }}>{mpM}</Text></View>}
        {bM ? (
          <View style={s.row}><Text style={{ flex: 1 }}>{`Buono SSN usato${!mese && buoni?.cap ? ` su ${buoni.cap} €` : ''}`}</Text><Text style={{ fontWeight: '700' }}>{`${bM.buono.toFixed(2).replace('.', ',')} €${!mese && buoni?.cap ? ` (${Math.round((bM.buono / buoni.cap) * 100)}%)` : ''}`}</Text></View>
        ) : null}
        {bM?.extra ? <View style={s.row}><Text style={{ flex: 1 }}>Spesi di tasca tua oltre il buono</Text><Text style={{ fontWeight: '700' }}>{`${bM.extra.toFixed(2).replace('.', ',')} €`}</Text></View> : null}
        <Text style={[s.mut, { fontSize: 12 }]}>Calcolato sul telefono dalla cronologia e dai buoni che hai segnato: nessun dato inviato.</Text>
      </View>
      <View style={s.grid}>
        {box(h.length, 'Prodotti scansionati', 'scan')}
        {box(h.filter((x) => x.at > week).length, 'Negli ultimi 7 giorni', 'calendar')}
        {box(h.filter((x) => x.at > month).length, 'Negli ultimi 30 giorni', 'calendar')}
        {box(streak, 'Giorni di fila', 'flame')}
      </View>
      {h.length > 0 && (
        <View style={s.card}>
          <Text style={s.h}>Com'erano i prodotti</Text>
          <View style={s.bar}>
            <View style={{ flex: ok, backgroundColor: '#0b7a4b' }} />
            <View style={{ flex: Math.max(0, h.length - ok - bad), backgroundColor: '#d9a900' }} />
            <View style={{ flex: bad, backgroundColor: '#d7263d' }} />
          </View>
          <Text style={s.mut}>{`${ok} adatti · ${h.length - ok - bad} da verificare · ${bad} da evitare`}</Text>
        </View>
      )}
      {!!top.length && (
        <View style={s.card}>
          <Text style={s.h}>Le marche che scansioni di più</Text>
          {top.map(([b, n]) => <View key={b} style={s.row}><Text style={{ flex: 1 }}>{b}</Text><Text style={{ fontWeight: '600' }}>{n}</Text></View>)}
        </View>
      )}
      {!!Object.keys(modes).length && (
        <View style={s.card}>
          <Text style={s.h}>Profili controllati</Text>
          {Object.entries(modes).map(([m, n]) => <View key={m} style={s.row}><Text style={{ flex: 1 }}>{MODES[m] || m}</Text><Text style={{ fontWeight: '600' }}>{n}</Text></View>)}
        </View>
      )}
      {me && (
        <View style={s.card}>
          <Text style={s.h}>Il tuo aiuto alla community</Text>
          <View style={s.row}><Text style={{ flex: 1 }}>Prodotti aggiunti</Text><Text style={{ fontWeight: '600' }}>{me.added}</Text></View>
          <View style={s.row}><Text style={{ flex: 1 }}>Prodotti verificati</Text><Text style={{ fontWeight: '600' }}>{me.verified}</Text></View>
          <View style={s.row}><Text style={{ flex: 1 }}>Negozi segnalati</Text><Text style={{ fontWeight: '600' }}>{me.sightings}</Text></View>
          <View style={s.row}><Text style={{ flex: 1 }}>Recensioni</Text><Text style={{ fontWeight: '600' }}>{me.reviews}</Text></View>
        </View>
      )}
      <Text style={s.mut}>Le statistiche delle scansioni sono calcolate sul telefono dalla tua cronologia.</Text>
      <FontiUfficiali chiavi={['legge123', 'registro', 'dm2018']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  box: { flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 2 },
  n: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 6 },
  h: { fontWeight: '600', fontSize: 16 },
  row: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderColor: c.line },
  bar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: c.line },
  mut: { color: c.mut },
});
