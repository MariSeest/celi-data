// Buoni celiachia SSN: tetto mensile e spesa del mese con i prodotti erogabili.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { useTheme } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { getBuoni, setCap, removeBuono } from '../../src/store';

const eur = (v) => `${v.toFixed(2).replace('.', ',')} €`;

export default function Buoni() {
  const { c } = useTheme(); const s = makeS(c);
  const [cap, setCapState] = useState('');
  const [items, setItems] = useState([]);
  useFocusEffect(useCallback(() => { getBuoni().then((b) => { setItems(b.items); setCapState(b.cap != null ? String(b.cap) : ''); }); }, []));

  const capN = parseFloat(cap.replace(',', '.')) || 0;
  const spent = items.reduce((a, i) => a + (i.eur || 0), 0);
  const left = Math.max(0, capN - spent);
  const month = new Date().toLocaleDateString('it-IT', { month: 'long' });

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.hero}>
        <Text style={s.heroL}>Ti restano a {month}</Text>
        <Text style={s.heroN}>{capN ? eur(left) : '—'}</Text>
        <View style={s.bar}><View style={[s.fill, { width: `${capN ? Math.min(100, (spent / capN) * 100) : 0}%` }]} /></View>
        <Text style={s.heroL}>Spesi {eur(spent)}{capN ? ` su ${eur(capN)}` : ''}</Text>
      </View>
      <Pressable style={s.btn} onPress={() => router.push('/scontrino')}><Text style={s.btnT}>Fotografa lo scontrino</Text></Pressable>
      <Pressable onPress={() => router.push('/registro')}><Text style={{ color: c.deep, textDecorationLine: 'underline', textAlign: 'center' }}>Cerca nel Registro nazionale dei prodotti erogabili</Text></Pressable>
      <Text style={{ fontWeight: '600' }}>Il tuo tetto mensile (€)</Text>
      <Input value={cap} keyboardType="decimal-pad" placeholder="Lo trovi sulla tua tessera o nell'app della Regione"
        onChangeText={(v) => { setCapState(v); const n = parseFloat(v.replace(',', '.')); if (!isNaN(n)) setCap(n); }} />
      <Text style={s.mut}>Aggiungi i prodotti dalla scheda prodotto, con "Aggiungi ai buoni del mese". La lista si azzera a inizio mese.</Text>
      {items.map((i) => (
        <View key={i.at} style={s.row}>
          <Text style={{ flex: 1 }}>{i.name}</Text>
          <Text style={{ fontWeight: '700' }}>{eur(i.eur || 0)}</Text>
          <Pressable onPress={async () => setItems(await removeBuono(i.at))} accessibilityLabel="Rimuovi"><Text style={s.mut}>✕</Text></Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  hero: { backgroundColor: c.deep, borderRadius: 20, padding: 18, gap: 6 },
  heroL: { color: c.onDeep, opacity: 0.9 },
  heroN: { color: c.onDeep, fontSize: 44, fontWeight: '800' },
  bar: { height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden', marginTop: 6 },
  fill: { height: 12, backgroundColor: '#ffffff', borderRadius: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 14, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
