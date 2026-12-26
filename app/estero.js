// All'estero: come leggere un'etichetta straniera. Parole chiave per paese, offline.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import { fontiPaese } from '../src/fonti';
import Text from '../src/Text';
import { LINGUE } from '../src/estero';
import { contaEvento } from '../src/api';

const RIGHE = [['glutine', 'Glutine'], ['grano', 'Frumento'], ['orzo', 'Orzo'], ['segale', 'Segale'], ['avena', 'Avena'], ['latte', 'Latte'], ['senza', 'Senza glutine'], ['tracce', 'Può contenere']];

export default function Estero() {
  const { c } = useTheme(); const s = makeS(c);
  const [k, setK] = useState('en');
  useEffect(() => { contaEvento('estero'); }, []);
  const L = LINGUE.find((x) => x.k === k);
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Nell'Unione europea le regole sono le stesse dell'Italia: gli allergeni sono evidenziati nella lista ingredienti e "senza glutine" vuol dire al massimo 20 mg/kg. Cambia solo la lingua.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {LINGUE.map((x) => (
          <Pressable key={x.k} onPress={() => setK(x.k)} style={[s.chip, k === x.k && s.on]}><Text style={k === x.k ? { color: c.onDeep, fontWeight: '600' } : null}>{x.paese.split(',')[0]}</Text></Pressable>
        ))}
      </View>
      <Text style={{ fontWeight: '600', fontSize: 17 }}>{L.paese}</Text>
      <View style={s.card}>
        {RIGHE.map(([f, it]) => (
          <View key={f} style={s.riga}>
            <Text style={[s.mut, { width: 120 }]}>{it}</Text>
            <Text style={{ flex: 1, fontWeight: '600', fontSize: 17 }}>{L[f]}</Text>
          </View>
        ))}
      </View>
      {!!L.nota && <View style={[s.card, { backgroundColor: c.infoBg }]}><Text style={{ color: c.info }}>{L.nota}</Text></View>}
      <FontiUfficiali chiavi={fontiPaese(L.k)} />
      <Pressable style={s.btn} onPress={() => router.push('/viaggio')}><Text style={s.btnT}>Card "Sono celiaco" da mostrare al ristorante</Text></Pressable>
      <Pressable style={s.btnO} onPress={() => router.push('/emergenza')}><Text style={{ color: c.deep, fontWeight: '600' }}>Kit di emergenza: cosa mangiare se non trovi niente</Text></Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 2 },
  riga: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 1.5, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
});
