// Registro nazionale degli alimenti senza glutine (Ministero della Salute): ricerca e variazioni.
import { useEffect, useState } from 'react';
import { View, FlatList, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { searchRegistro, getRegistroVariazioni, getDaTrovare, getRegistroPrefs, setRegistroPrefs } from '../src/api';
import { registerPush } from '../src/push';
import FontiUfficiali from '../src/components/FontiUfficiali';

const CATS = [['pane', 'Pane'], ['pasta', 'Pasta'], ['pizza', 'Pizza e focacce'], ['dolci', 'Dolci e biscotti'], ['farine', 'Farine e preparati'], ['snack', 'Snack e cracker'], ['colazione', 'Colazione'], ['pronti', 'Piatti pronti']];

export default function Registro() {
  const { c } = useTheme(); const s = makeS(c);
  const [tab, setTab] = useState('cerca');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [info, setInfo] = useState('');
  const [prefs, setPrefs] = useState([]);
  const [saved, setSaved] = useState('');
  useEffect(() => { getRegistroPrefs().then(setPrefs).catch(() => {}); }, []);
  const togglePref = async (k) => {
    const n = prefs.includes(k) ? prefs.filter((x) => x !== k) : [...prefs, k];
    setPrefs(n); setSaved('');
    try { await setRegistroPrefs(n); if (n.length) await registerPush(); setSaved(n.length ? 'Ti avviseremo ✓' : 'Avvisi disattivati'); } catch { setSaved('Non salvato: riprova'); }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      const p = tab === 'cerca' ? searchRegistro(q) : tab === 'trovare' ? getDaTrovare(q) : getRegistroVariazioni();
      p.then((r) => { setRows(r.rows); if (r.aggiornato) setInfo(r.aggiornato); }).catch(() => setRows([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, tab]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, padding: 16, gap: 10 }}>
      <Text style={s.mut}>Prodotti senza glutine notificati al Ministero della Salute ed erogabili con i buoni SSN.{info ? ` Elenco aggiornato al ${info}.` : ''}</Text>
      <View style={s.seg}>
        {[['cerca', 'Cerca'], ['trovare', 'Da trovare'], ['variazioni', 'Novità']].map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[s.segB, tab === k && s.segOn]}>
            <Text style={tab === k ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'variazioni' && (
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '600' }}>Avvisami quando entrano nuovi prodotti di:</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {CATS.map(([k, l]) => (
              <Pressable key={k} onPress={() => togglePref(k)} style={[s.chip, prefs.includes(k) && s.segOn]}>
                <Text style={prefs.includes(k) ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text>
              </Pressable>
            ))}
          </View>
          {!!saved && <Text style={s.mut}>{saved}</Text>}
        </View>
      )}
      {tab === 'trovare' && <Text style={s.mut}>Questi prodotti non hanno ancora un codice a barre nell'app. Se ne vedi uno al supermercato, scansionalo: con 2 conferme di persone diverse diventa riconoscibile per tutti.</Text>}
      {tab !== 'variazioni' && <Input value={q} onChangeText={setQ} placeholder="Cerca per prodotto o azienda (es. pane, Schär)" />}
      <FlatList keyboardDismissMode="on-drag" data={rows} keyExtractor={(r, i) => r.id ? String(r.id) : String(i)}
        ListEmptyComponent={<Text style={[s.mut, { marginTop: 20 }]}>{tab === 'variazioni' ? 'Nessuna variazione registrata finora.' : (q || tab === 'trovare' ? 'Nessun prodotto trovato.' : 'Scrivi almeno 2 lettere.')}</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            {item.tipo && <Text style={[s.tag, { backgroundColor: item.tipo === 'aggiunto' ? '#0b7a4b' : '#d7263d' }]}>{item.tipo === 'aggiunto' ? 'Aggiunto' : 'Non più nel Registro'}</Text>}
            <Text style={{ fontWeight: '600' }}>{item.nome}</Text>
            <Text style={s.mut}>{item.impresa} · cod. {item.codice}{item.aggiornato && item.tipo ? ` · ${item.aggiornato}` : ''}</Text>
            {!item.tipo && (
              <Pressable onPress={() => router.push({ pathname: '/associa', params: { id: item.id, nome: item.nome } })}>
                <Text style={{ color: c.deep, fontWeight: '600', marginTop: 4 }}>{tab === 'trovare' ? "L'ho trovato: scansiona il codice" : 'Associa il codice a barre'}</Text>
              </Pressable>
            )}
          </View>
        )} />
      <FontiUfficiali chiavi={['registro', 'legge123']} />
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  mut: { color: c.mut },
  seg: { flexDirection: 'row', gap: 6 },
  segB: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: c.line },
  segOn: { backgroundColor: c.deep, borderColor: c.deep },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  row: { paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, gap: 2 },
  tag: { alignSelf: 'flex-start', color: '#ffffff', fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
});
