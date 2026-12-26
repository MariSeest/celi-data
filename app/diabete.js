// Sezione diabete: informazioni per tipo e prodotti con pochi zuccheri. Il tipo di diabete resta solo sul telefono.
import { useEffect, useState } from 'react';
import { View, FlatList, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { searchProducts } from '../src/api';
import { levelInfo } from '../src/score';
import { useModes } from '../src/mode';
import HealthNote from '../src/components/HealthNote';
import { dec1x } from '../src/format';

const TYPES = {
  t1: {
    label: 'Tipo 1',
    tips: [
      "Con il diabete di tipo 1 l'insulina si regola in base ai carboidrati del pasto: per ogni prodotto ti mostriamo i carboidrati per 100 g, utili per il conteggio.",
      'Moltiplica per la quantità che mangi (per esempio 50 g = metà del valore per 100 g).',
      'Gli zuccheri non sono "vietati": in caso di ipoglicemia servono proprio zuccheri semplici, secondo le indicazioni del tuo diabetologo.',
    ],
    sort: 'carbs',
  },
  t2: {
    label: 'Tipo 2',
    tips: [
      'Con il diabete di tipo 2 conta la quantità totale di carboidrati e conviene limitare gli zuccheri aggiunti.',
      'Preferisci i prodotti con più fibre e meno zuccheri: ti aiutiamo a confrontarli.',
      'Le quantità adatte a te le decide il tuo medico o dietista.',
    ],
  },
  gest: {
    label: 'Gestazionale',
    tips: [
      'Nel diabete gestazionale si segue il piano alimentare indicato dal ginecologo o dal diabetologo.',
      'Ti mostriamo zuccheri e carboidrati per scegliere i prodotti più adatti al tuo piano.',
    ],
  },
  pre: {
    label: 'Prediabete',
    tips: [
      'Nel prediabete ridurre gli zuccheri aggiunti e scegliere prodotti con più fibre è un buon punto di partenza.',
      'Parlane con il tuo medico per un piano su misura.',
    ],
  },
};
const KEY = 'diabete_tipo';
const fmt = dec1x;

export default function Diabete() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes, setModes } = useModes();
  const [type, setType] = useState(null);
  const [level, setLevel] = useState('A');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);

  useEffect(() => { AsyncStorage.getItem(KEY).then(setType).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => searchProducts({ q, level, mode: 'zuccheri' }).then(setRows).catch(() => setRows([])), 250);
    return () => clearTimeout(t);
  }, [q, level]);

  const pick = (k) => { setType(k); AsyncStorage.setItem(KEY, k).catch(() => {}); };
  const T = type && TYPES[type];
  const sugarOn = modes.includes('zuccheri');

  return (
    <FlatList keyboardDismissMode="on-drag"
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={s.wrap}
      data={rows}
      keyExtractor={(r, i) => `${r.ean}-${i}`}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <HealthNote />
          <Text style={s.mut}>Che tipo di diabete hai? Serve solo a mostrarti le informazioni giuste e resta sul tuo telefono.</Text>
          <View style={s.chips}>
            {Object.entries(TYPES).map(([k, t]) => (
              <Pressable key={k} onPress={() => pick(k)} style={[s.chip, type === k && s.on]}>
                <Text style={type === k ? { color: c.onDeep, fontWeight: '600' } : null}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
          {T && (
            <View style={s.card}>
              {T.tips.map((tip, i) => <Text key={i}>• {tip}</Text>)}
            </View>
          )}
          <Pressable style={s.btn} onPress={() => router.push('/carboidrati')}>
            <Text style={s.btnT}>Conta carboidrati del pasto</Text>
          </Pressable>
          {!sugarOn && (
            <Pressable style={s.btn} onPress={() => setModes([...modes, 'zuccheri'])}>
              <Text style={s.btnT}>Mostra gli zuccheri quando scansiono</Text>
            </Pressable>
          )}
          <Text style={{ fontWeight: '600', fontSize: 16, marginTop: 4 }}>Prodotti per contenuto di zuccheri</Text>
          <View style={s.chips}>
            {[['A', 'Senza zuccheri'], ['B', 'Pochi zuccheri'], ['C', 'Moderati'], [null, 'Tutti']].map(([k, l]) => (
              <Pressable key={l} onPress={() => setLevel(k)} style={[s.chip, level === k && s.on]}>
                <Text style={level === k ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text>
              </Pressable>
            ))}
          </View>
          <Input value={q} onChangeText={setQ} placeholder="Cerca un prodotto o una marca" />
          <Text style={[s.mut, { fontSize: 13 }]}>Valori per 100 g (100 ml per le bevande), dalla tabella nutrizionale. Ordinati dal meno zuccherato.</Text>
        </View>
      }
      ListEmptyComponent={<Text style={[s.mut, { marginTop: 16 }]}>Nessun prodotto con i valori nutrizionali per questa ricerca.</Text>}
      renderItem={({ item }) => {
        const L = levelInfo('zuccheri', item.level);
        return (
          <Pressable style={s.row} onPress={() => router.push(`/prodotto/${item.ean}`)}>
            <View style={[s.dot, { backgroundColor: L.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>{item.name}</Text>
              <Text style={[s.mut, { fontSize: 13 }]}>{item.brand ? `${item.brand} · ` : ''}{L.label}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontWeight: '600' }}>{fmt(item.sugars)} g zuccheri</Text>
              <Text style={[s.mut, { fontSize: 12, fontWeight: T?.sort === 'carbs' ? '700' : '400' }]}>{fmt(item.carbs)} g carboidrati</Text>
            </View>
          </Pressable>
        );
      }}
      ListFooterComponent={<Text style={[s.mut, { fontSize: 12, marginTop: 16 }]}>Informazioni generali basate sulle etichette: non sostituiscono le indicazioni del tuo medico, diabetologo o dietista. Controlla sempre la tabella nutrizionale sulla confezione.</Text>}
    />
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 4 },
  mut: { color: c.mut },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 14, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
