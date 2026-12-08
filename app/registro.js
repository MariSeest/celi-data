// Registro nazionale degli alimenti senza glutine (Ministero della Salute): ricerca e variazioni.
import { useEffect, useState } from 'react';
import { View, FlatList, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { searchRegistro, getRegistroVariazioni } from '../src/api';

export default function Registro() {
  const { c } = useTheme(); const s = makeS(c);
  const [tab, setTab] = useState('cerca');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [info, setInfo] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      const p = tab === 'cerca' ? searchRegistro(q) : getRegistroVariazioni();
      p.then((r) => { setRows(r.rows); setInfo(r.aggiornato); }).catch(() => setRows([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, tab]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, padding: 16, gap: 10 }}>
      <Text style={s.mut}>Prodotti senza glutine notificati al Ministero della Salute ed erogabili con i buoni SSN.{info ? ` Elenco aggiornato al ${info}.` : ''}</Text>
      <View style={s.seg}>
        {[['cerca', 'Cerca'], ['variazioni', 'Novità e rimossi']].map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[s.segB, tab === k && s.segOn]}>
            <Text style={tab === k ? { color: c.onDeep, fontWeight: '700' } : null}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'cerca' && <Input value={q} onChangeText={setQ} placeholder="Cerca per prodotto o azienda (es. pane, Schär)" />}
      <FlatList data={rows} keyExtractor={(r, i) => r.id ? String(r.id) : String(i)}
        ListEmptyComponent={<Text style={[s.mut, { marginTop: 20 }]}>{tab === 'cerca' ? (q ? 'Nessun prodotto trovato.' : 'Scrivi almeno 2 lettere.') : 'Nessuna variazione registrata finora.'}</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            {item.tipo && <Text style={[s.tag, { backgroundColor: item.tipo === 'aggiunto' ? '#0b7a4b' : '#d7263d' }]}>{item.tipo === 'aggiunto' ? 'Aggiunto' : 'Non più nel Registro'}</Text>}
            <Text style={{ fontWeight: '600' }}>{item.nome}</Text>
            <Text style={s.mut}>{item.impresa} · cod. {item.codice}{item.aggiornato && item.tipo ? ` · ${item.aggiornato}` : ''}</Text>
          </View>
        )} />
      <Text style={[s.mut, { fontSize: 12 }]}>Fonte: Registro nazionale degli alimenti senza glutine, Ministero della Salute. Controlla sempre l'etichetta.</Text>
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  mut: { color: c.mut },
  seg: { flexDirection: 'row', gap: 6 },
  segB: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: c.line },
  segOn: { backgroundColor: c.deep, borderColor: c.deep },
  row: { paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, gap: 2 },
  tag: { alignSelf: 'flex-start', color: '#ffffff', fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
});
