// Modalità bambino: le cose con la faccina contenta (qualsiasi cibo, non solo merende), prese dalla cronologia del telefono.
import { useCallback, useState } from 'react';
import { FlatList, View, Pressable, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Text from '../../src/Text';
import { getHistory } from '../../src/history';
import { KID } from '../../src/bambino';
import Faccina from '../../src/components/Faccina';
import Peluche from '../../src/components/Peluche';

export default function PossoMangiarli() {
  const [lista, setLista] = useState([]);
  useFocusEffect(useCallback(() => {
    getHistory().then((h) => setLista(h.filter((x) => x.bambino?.faccia === 'contenta'))).catch(() => {});
  }, []));
  return (
    <FlatList keyboardDismissMode="on-drag" style={{ backgroundColor: KID.sfondo }} contentContainerStyle={s.wrap} data={lista} keyExtractor={(x) => x.ean}
      ListHeaderComponent={lista.length ? <View style={s.testa}><Peluche tipo="orso" size={64} /><Text style={s.testaT}>Questi li hai già controllati: hanno la faccina contenta.</Text></View> : null}
      ListEmptyComponent={(
        <View style={{ alignItems: 'center', gap: 12, marginTop: 40 }}>
          <Peluche tipo="coniglio" umore="pensa" size={120} />
          <Text style={s.vuoto}>Qui compariranno le cose con la faccina contenta. Scansiona una confezione per iniziare.</Text>
        </View>
      )}
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(`/bambino/prodotto?ean=${item.ean}`)} style={({ pressed }) => [s.riga, pressed && { opacity: 0.85 }]} accessibilityRole="button">
          <Faccina faccia="contenta" size={48} />
          <View style={{ flex: 1 }}>
            <Text style={s.nome} numberOfLines={2}>{item.name}</Text>
            {!!item.brand && <Text style={s.marca} numberOfLines={1}>{item.brand}</Text>}
          </View>
        </Pressable>
      )} />
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40, flexGrow: 1 },
  testa: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  testaT: { flex: 1, fontSize: 16, fontWeight: '700', color: KID.indacoScuro },
  vuoto: { fontSize: 18, color: KID.mut, textAlign: 'center', paddingHorizontal: 12 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: KID.card, borderRadius: 20, padding: 14, borderWidth: 2, borderColor: KID.bordo },
  nome: { fontSize: 18, fontWeight: '800', color: KID.ink },
  marca: { fontSize: 14, color: KID.mut },
});
