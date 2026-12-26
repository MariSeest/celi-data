// Cronologia delle scansioni (8): gratis le ultime 50, con Premium illimitata (fino a 1000).
import { useCallback, useState } from 'react';
import { FlatList, View, Pressable, StyleSheet, Alert } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getHistory, removeHistory, clearHistory, segnaControllato, daRicontrollare, FREE } from '../src/history';
import { usePremium } from '../src/purchases';
import { levelInfo, MODES } from '../src/score';
import { locale } from '../src/i18n';

export default function Cronologia() {
  const { c } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const [all, setAll] = useState([]);
  const [q, setQ] = useState('');
  const par = useLocalSearchParams();
  const [filtro, setFiltro] = useState(par.filtro === 'bambino' ? 'bambino' : 'tutti');   // F067: filtri per tipo di esito
  const FILTRI = { tutti: 'Tutti', ok: 'Adatti', evitare: 'Da evitare', mancanti: 'Dati mancanti', cambiati: 'Esito cambiato', bambino: 'Scansionati da bambino' };
  const tipo = (x) => { const lv = Object.values(x.levels || {}); return lv.some((l) => ['D', 'E'].includes(l)) ? 'evitare' : lv.some((l) => l === 'X') ? 'mancanti' : 'ok'; };
  useFocusEffect(useCallback(() => { getHistory().then(setAll); }, []));
  const visible = (premium ? all : all.slice(0, FREE)).filter((x) => !q || `${x.name} ${x.brand}`.toLowerCase().includes(q.toLowerCase()))
    .filter((x) => filtro === 'tutti' || (filtro === 'cambiati' ? !!x.prima : filtro === 'bambino' ? !!x.bambino && !x.bambino.controllato : tipo(x) === filtro));
  return (
    <FlatList keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} data={visible} keyExtractor={(x, i) => `${x.ean}-${i}`}
      ListHeaderComponent={(
        <View style={{ gap: 8 }}>
          <Input value={q} onChangeText={setQ} placeholder="Cerca nella cronologia" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {Object.entries(FILTRI).map(([k, l]) => (
              <Pressable key={k} onPress={() => setFiltro(k)} accessibilityRole="button" accessibilityState={{ selected: filtro === k }}
                style={{ borderWidth: 1, borderColor: filtro === k ? c.deep : c.line, backgroundColor: filtro === k ? c.deep : 'transparent', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 }}>
                <Text style={{ color: filtro === k ? c.onDeep : c.ink, fontSize: 13 }}>{l}</Text>
              </Pressable>
            ))}
          </View>
          {filtro === 'bambino' && daRicontrollare(all).length > 0 && (
            <Pressable style={s.pro} onPress={async () => setAll(await segnaControllato())} accessibilityRole="button"><Text style={{ color: c.onDeep, fontWeight: '600' }}>Ho controllato tutto</Text></Pressable>
          )}
          {!premium && all.length > FREE && (
            <Pressable style={s.pro} onPress={() => router.push('/premium')}><Text style={{ color: c.onDeep, fontWeight: '600' }}>{`Vedi tutte le ${all.length} scansioni con Premium ›`}</Text></Pressable>
          )}
        </View>
      )}
      ListEmptyComponent={<Text style={[s.mut, { textAlign: 'center', marginTop: 30 }]}>Qui trovi i prodotti che hai scansionato.</Text>}
      ListFooterComponent={all.length ? (
        <Pressable onPress={() => Alert.alert('Cancellare la cronologia?', '', [{ text: 'Annulla', style: 'cancel' }, { text: 'Cancella', style: 'destructive', onPress: async () => { await clearHistory(); setAll([]); } }])} style={{ padding: 16, alignItems: 'center' }}>
          <Text style={{ color: c.deep }}>Cancella la cronologia</Text>
        </Pressable>
      ) : null}
      renderItem={({ item }) => (
        <Pressable style={s.row} onPress={() => router.push(`/prodotto/${item.ean}`)} onLongPress={async () => setAll(await removeHistory(item.ean))}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Object.entries(item.levels || {}).slice(0, 3).map(([m, lv]) => <View key={m} style={[s.dot, { backgroundColor: levelInfo(m, lv).color }]} accessibilityLabel={`${MODES[m]}: ${levelInfo(m, lv).label}`} />)}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600' }} numberOfLines={1}>{item.name}</Text>
            <Text style={s.mut} numberOfLines={1}>{item.brand ? `${item.brand} · ` : ''}{new Date(item.at).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}{item.prima ? ' · esito cambiato' : ''}</Text>
            {item.bambino && !item.bambino.controllato && <Text style={s.bimbo}>{`Scansionato da bambino${item.bambino.nome ? ` (${item.bambino.nome})` : ''}: da ricontrollare`}</Text>}
          </View>
          <Text style={s.mut}>›</Text>
        </Pressable>
      )} />
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 2, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  dot: { width: 12, height: 12, borderRadius: 6 },
  mut: { color: c.mut, fontSize: 13 },
  pro: { backgroundColor: c.deep, borderRadius: 13, padding: 12, alignItems: 'center' },
  bimbo: { alignSelf: 'flex-start', marginTop: 4, backgroundColor: '#FFF6DA', color: '#7A5900', fontWeight: '700', fontSize: 12, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
});
