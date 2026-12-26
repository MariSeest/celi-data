// Confronta due prodotti (Premium): punteggi per i tuoi profili, zuccheri e carboidrati, uno accanto all'altro.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getProduct, searchProducts } from '../src/api';
import { scoreProduct, levelInfo, MODES, LEVEL_ICON, isColorblind } from '../src/score';
import { useModes } from '../src/mode';
import { usePremium } from '../src/purchases';
import { dec1 } from '../src/format';

const fmt = (n) => (n == null ? '—' : `${dec1(n)} g`);

export default function Confronta() {
  const { c } = useTheme(); const s = makeS(c);
  const { a, b: b0 } = useLocalSearchParams();
  const { modes } = useModes();
  const premium = usePremium();
  const [pa, setPa] = useState(null);
  const [pb, setPb] = useState(null);
  const [b, setB] = useState(b0 || null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState([]);
  const [prezzo, setPrezzo] = useState({ a: '', ag: '', b: '', bg: '' });
  useEffect(() => { if (a) getProduct(a).then(setPa).catch(() => {}); }, [a]);
  useEffect(() => { if (b) getProduct(b).then(setPb).catch(() => {}); }, [b]);
  useEffect(() => {
    if (q.trim().length < 2) { setFound([]); return undefined; }
    const t = setTimeout(() => searchProducts({ q, mode: modes[0] }).then((r) => setFound(r.filter((x) => x.ean !== a).slice(0, 12))).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [q]);

  if (!premium) return (
    <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
      <Text style={{ fontWeight: '600', fontSize: 18 }}>Confronta prodotti è una funzione Premium</Text>
      <Pressable style={s.btn} onPress={() => router.replace('/premium')}><Text style={s.btnT}>Scopri Premium</Text></Pressable>
    </View>
  );
  if (!pa) return <ActivityIndicator style={{ marginTop: 40 }} color={c.deep} />;

  const Cell = ({ p, m }) => {
    const k = scoreProduct(p, m); const L = levelInfo(m, k.level);
    return (
      <View style={[s.cell, { borderColor: L.color }]}>
        <Text style={{ fontWeight: '600', fontSize: 18, color: L.color }}>{isColorblind() ? `${LEVEL_ICON[k.level]} ` : ''}{k.score == null ? '?' : `${String(k.score).replace('.', ',')}%`}</Text>
        <Text style={{ fontSize: 12, textAlign: 'center' }}>{L.label}</Text>
      </View>
    );
  };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      {!pb && (
        <View style={{ gap: 6 }}>
          <Text style={{ fontWeight: '600' }}>Con quale prodotto vuoi confrontarlo?</Text>
          <Input value={q} onChangeText={setQ} placeholder="Cerca per nome o marca" autoFocus />
          {found.map((f) => (
            <Pressable key={f.ean} style={s.found} onPress={() => setB(f.ean)}>
              <Text style={{ flex: 1 }} numberOfLines={1}>{f.name}</Text><Text style={s.mut}>{f.brand}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.head}>
        <Text style={s.name} numberOfLines={3}>{pa.name}</Text>
        <Text style={s.name} numberOfLines={3}>{pb ? pb.name : '…'}</Text>
      </View>
      {modes.map((m) => (
        <View key={m} style={{ gap: 4 }}>
          <Text style={s.mode}>{MODES[m]}</Text>
          <View style={s.pair}><Cell p={pa} m={m} />{pb ? <Cell p={pb} m={m} /> : <View style={[s.cell, { borderColor: c.line }]} />}</View>
        </View>
      ))}
      <Text style={s.mode}>Per 100 g</Text>
      {[['Zuccheri', 'sugars'], ['Carboidrati', 'carbs'], ['Fibre', 'fiber']].map(([l, k]) => (
        <View key={k} style={s.line}>
          <Text style={{ flex: 1 }}>{l}</Text><Text style={s.v}>{fmt(pa[k])}</Text><Text style={s.v}>{pb ? fmt(pb[k]) : '…'}</Text>
        </View>
      ))}
      <Text style={s.mode}>Prezzo al chilo</Text>
      <View style={s.line}>
        <Text style={{ flex: 1 }}>Prezzo (€)</Text>
        <Input style={s.in} value={prezzo.a} onChangeText={(v) => setPrezzo({ ...prezzo, a: v })} keyboardType="decimal-pad" placeholder="3,49" />
        <Input style={s.in} value={prezzo.b} onChangeText={(v) => setPrezzo({ ...prezzo, b: v })} keyboardType="decimal-pad" placeholder="2,99" />
      </View>
      <View style={s.line}>
        <Text style={{ flex: 1 }}>Peso (g)</Text>
        <Input style={s.in} value={prezzo.ag} onChangeText={(v) => setPrezzo({ ...prezzo, ag: v })} keyboardType="number-pad" placeholder="500" />
        <Input style={s.in} value={prezzo.bg} onChangeText={(v) => setPrezzo({ ...prezzo, bg: v })} keyboardType="number-pad" placeholder="400" />
      </View>
      {(() => {
        const kg = (e, g) => { const P = parseFloat(String(e).replace(',', '.')); const G = parseFloat(g); return P > 0 && G > 0 ? (P / G) * 1000 : null; };
        const ka = kg(prezzo.a, prezzo.ag); const kb = kg(prezzo.b, prezzo.bg);
        const f = (v, meno) => <Text style={[s.v, meno && { color: '#0b7a4b' }]}>{v == null ? '—' : `${v.toFixed(2).replace('.', ',')} €/kg`}</Text>;
        return <View style={s.line}><Text style={{ flex: 1, fontWeight: '600' }}>Al chilo</Text>{f(ka, ka != null && kb != null && ka < kb)}{f(kb, ka != null && kb != null && kb < ka)}</View>;
      })()}
      <View style={s.line}><Text style={{ flex: 1 }}>Ingredienti</Text><Text style={s.v}>{pa.ingredients?.length || '—'}</Text><Text style={s.v}>{pb ? pb.ingredients?.length || '—' : '…'}</Text></View>
      {pb && <Pressable onPress={() => { setPb(null); setB(null); }}><Text style={{ color: c.deep, textAlign: 'center' }}>Scegli un altro prodotto</Text></Pressable>}
      <Text style={[s.mut, { fontSize: 12 }]}>Il confronto si basa sui dati dell'etichetta: leggi sempre la confezione.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  head: { flexDirection: 'row', gap: 10 },
  name: { flex: 1, fontWeight: '600', fontSize: 15 },
  mode: { fontWeight: '600', color: c.deep, marginTop: 6 },
  pair: { flexDirection: 'row', gap: 10 },
  cell: { flex: 1, borderWidth: 2, borderRadius: 14, padding: 10, alignItems: 'center', minHeight: 66 },
  line: { flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line },
  v: { width: 80, textAlign: 'center', fontWeight: '600' },
  in: { width: 80, minHeight: 40, paddingVertical: 6, textAlign: 'center' },
  found: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
