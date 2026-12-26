import { useEffect, useRef, useState } from 'react';
import { View, FlatList, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { router } from 'expo-router';
import { searchProducts, searchable } from '../../src/api';
import { levelInfo, LEVEL_KEYS, MODES } from '../../src/score';
import { useModes } from '../../src/mode';
import VoiceButton from '../../src/components/VoiceButton';
import AllergenIcon from '../../src/components/AllergenIcon';

export default function Products() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes: allModes } = useModes();
  const modes = allModes.filter(searchable);
  const [mode, setMode] = useState(modes[0] || 'glutine');
  const [q, setQ] = useState('');
  const [level, setLevel] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [ordine, setOrdine] = useState('adatti');   // 'adatti' (più adatti in cima) | 'evita' | 'nome'

  useEffect(() => { if (mode !== 'tutti' && !modes.includes(mode)) setMode(modes[0] || 'glutine'); }, [modes.join()]);
  // Ogni ricerca ha un numero: le risposte arrivate tardi da una ricerca vecchia vengono scartate.
  // "Carica altri" parte una volta sola alla volta, e un prodotto già in elenco non viene aggiunto di nuovo.
  const ricerca = useRef(0);
  const inCorso = useRef(false);
  const unici = (lista) => { const visti = new Set(); return lista.filter((r) => r?.ean && !visti.has(r.ean) && visti.add(r.ean)); };
  useEffect(() => {
    const n = ++ricerca.current;
    const t = setTimeout(() => {
      setPage(0);
      searchProducts({ q, level, mode, page: 0, modes })
        .then((r) => { if (n === ricerca.current) setRows(unici(r)); })
        .catch(() => { if (n === ricerca.current) setRows([]); });
    }, 250);
    return () => clearTimeout(t);
  }, [q, level, mode, modes.join()]);

  const more = () => {
    if (inCorso.current) return;
    inCorso.current = true;
    const n = ricerca.current, pagina = page + 1;
    searchProducts({ q, level, mode, page: pagina, modes })
      .then((r) => { if (n === ricerca.current && r.length) { setRows((x) => unici([...x, ...r])); setPage(pagina); } })
      .catch(() => {})
      .finally(() => { inCorso.current = false; });
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {modes.length > 1 && (
        <View style={s.seg}>
          <Pressable onPress={() => { setMode('tutti'); setLevel(null); }} style={[s.segB, mode === 'tutti' && s.segOn]}>
            <Text style={mode === 'tutti' ? { color: '#fff', fontWeight: '600' } : null}>Tutti i profili</Text>
          </Pressable>
          {modes.map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={[s.segB, mode === m && s.segOn]}>
              <AllergenIcon name={m} size={16} color={mode === m ? '#fff' : c.mut} />
              <Text style={mode === m ? { color: '#fff', fontWeight: '600' } : null}>{MODES[m]}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Input style={[s.search, { flex: 1 }]} value={q} onChangeText={setQ} placeholder="Cerca per nome, marca o EAN" />
        <VoiceButton onText={setQ} />
      </View>
      {mode === 'tutti' ? <Text style={{ color: c.mut, marginVertical: 10 }}>Solo prodotti adatti a tutti i profili scelti</Text> : <View style={s.chips}>
        {[null, ...LEVEL_KEYS].map((k) => (
          <Pressable key={k ?? 'all'} onPress={() => setLevel(k)} style={[s.chip, level === k && s.chipOn]}>
            <Text style={level === k ? { color: '#fff' } : null}>{k ? levelInfo(mode, k).label : 'Tutti'}</Text>
          </Pressable>
        ))}
      </View>}
      <View style={[s.chips, { marginTop: 0 }]}>
        {[['adatti', 'Più adatti in cima'], ['evita', 'Meno adatti in cima'], ['nome', 'Per nome']].map(([k, l]) => (
          <Pressable key={k} onPress={() => setOrdine(k)} style={[s.chip, ordine === k && s.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: ordine === k }}>
            <Text style={ordine === k ? { color: '#fff' } : null}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList keyboardDismissMode="on-drag" data={ordine === 'adatti' ? rows : [...rows].sort(ordine === 'nome' ? (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'it') : (a, b) => (a.all ? 1 : 0) - (b.all ? 1 : 0) || (a.score ?? 101) - (b.score ?? 101))} keyExtractor={(r) => r.ean} onEndReached={more} onEndReachedThreshold={0.5}
        ListEmptyComponent={<Text style={{ color: c.mut, marginTop: 20 }}>Nessun prodotto trovato.</Text>}
        renderItem={({ item }) => {
          const L = levelInfo(mode === 'tutti' ? 'glutine' : mode, item.level || 'X');
          return (
            <Pressable style={s.row} onPress={() => router.push(`/prodotto/${item.ean}`)}>
              <View style={[s.dot, { backgroundColor: L.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600' }}>{item.name}</Text>
                <Text style={{ color: c.mut, fontSize: 13 }}>{item.brand} · {item.all ? 'Adatto a tutti' : L.label}</Text>
              </View>
              <Text style={{ fontWeight: '600' }}>{item.all ? '✓' : item.score == null ? '?' : `${item.score}%`}</Text>
            </Pressable>
          );
        }} />
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  seg: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  segB: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  segOn: { backgroundColor: c.deep, borderColor: c.deep },
  search: { minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  chipOn: { backgroundColor: c.deep, borderColor: c.deep },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  dot: { width: 14, height: 14, borderRadius: 7 },
});
