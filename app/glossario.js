// Glossario degli ingredienti a rischio: consultabile anche senza rete.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { GLOSSARIO, CATEGORIE } from '../src/glossario';
import { contaEvento } from '../src/api';

export default function Glossario() {
  const { c } = useTheme(); const s = makeS(c);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(null);
  useEffect(() => { contaEvento('glossario'); }, []);
  const n = q.trim().toLowerCase();
  const voci = GLOSSARIO.filter(([k, t, d]) => (!cat || k === cat) && (!n || t.toLowerCase().includes(n) || d.toLowerCase().includes(n)));
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.mut}>Funziona anche senza rete. Sono informazioni generali: in caso di dubbio vale l'etichetta e il parere del medico o del dietista.</Text>
      <Input value={q} onChangeText={setQ} placeholder="Cerca (es. malto, caseina)" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {[[null, 'Tutti'], ...Object.entries(CATEGORIE)].map(([k, l]) => (
          <Pressable key={l} onPress={() => setCat(k)} style={[s.chip, cat === k && s.on]}><Text style={cat === k ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text></Pressable>
        ))}
      </View>
      {voci.map(([k, t, d]) => (
        <View key={t} style={s.card}>
          <Text style={{ fontWeight: '600' }}>{t}</Text>
          <Text style={s.mut}>{d}</Text>
          <Text style={{ fontSize: 12, color: c.deep }}>{CATEGORIE[k]}</Text>
        </View>
      ))}
      {!voci.length && <Text style={s.mut}>Nessuna voce trovata.</Text>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 4 },
});
