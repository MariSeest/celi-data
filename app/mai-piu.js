// Lista "mai più": i prodotti che ti hanno fatto stare male, solo su questo telefono.
import { useCallback, useState } from 'react';
import { FlatList, View, Pressable, StyleSheet, Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { getMaiPiu, togliMaiPiu } from '../src/maiPiu';
import { locale } from '../src/i18n';

export default function MaiPiu() {
  const { c } = useTheme(); const s = makeS(c);
  const [lista, setLista] = useState([]);
  useFocusEffect(useCallback(() => { getMaiPiu().then(setLista); }, []));
  const togli = (x) => Alert.alert('Togliere dalla lista?', x.name || x.ean, [{ text: 'Annulla', style: 'cancel' }, { text: 'Togli', style: 'destructive', onPress: async () => setLista(await togliMaiPiu(x.ean)) }]);
  return (
    <FlatList keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} data={lista} keyExtractor={(x) => x.ean}
      ListHeaderComponent={<Text style={s.mut}>Quando scansioni uno di questi prodotti compare un avviso rosso, anche se il punteggio è buono. Per aggiungerne uno, apri la sua scheda e tocca "Mi ha fatto stare male".</Text>}
      ListEmptyComponent={<Text style={[s.mut, { textAlign: 'center', marginTop: 30 }]}>Nessun prodotto nella lista.</Text>}
      renderItem={({ item }) => (
        <View style={s.riga}>
          <Pressable style={{ flex: 1 }} onPress={() => router.push(`/prodotto/${item.ean}`)} accessibilityRole="button">
            <Text style={{ fontWeight: '700' }} numberOfLines={1}>{item.name || `Codice ${item.ean}`}</Text>
            <Text style={s.mut} numberOfLines={2}>{`${item.brand ? `${item.brand} · ` : ''}dal ${new Date(item.at).toLocaleDateString(locale())}${item.nota ? ` · ${item.nota}` : ''}`}</Text>
          </Pressable>
          <Pressable onPress={() => togli(item)} accessibilityRole="button" accessibilityLabel={`Togli ${item.name}`}><Text style={{ color: c.deep, fontWeight: '700' }}>Togli</Text></Pressable>
        </View>
      )} />
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  mut: { color: c.mut, fontSize: 13 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14 },
});
