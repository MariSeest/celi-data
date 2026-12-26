// "Completa i prodotti": i prodotti senza ingredienti, prima i tuoi (dispensa, salvati, cronologia) e poi i più cercati
// dalla community, con la precedenza a senza glutine, senza lattosio e Registro. Un tocco apre la scheda del prodotto,
// dove si fotografa l'etichetta e il testo viene letto sul telefono.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet, Linking } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme, ombra } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import Icon from '../src/components/Icon';
import { getMissioni } from '../src/api';
import { mieiProdottiDaCompletare } from '../src/completa';

export default function Completa() {
  const { c } = useTheme(); const s = makeS(c);
  const [miei, setMiei] = useState(null);
  const [tutti, setTutti] = useState(null);
  const [errore, setErrore] = useState(false);

  useFocusEffect(useCallback(() => {
    setErrore(false);
    mieiProdottiDaCompletare().then(setMiei).catch(() => setMiei([]));
    getMissioni(40).then(setTutti).catch(() => { setTutti([]); setErrore(true); });
  }, []));

  const mieiEan = new Set((miei || []).map((p) => p.ean));
  const altri = (tutti || []).filter((p) => !mieiEan.has(p.ean));
  const riga = (p, i) => (
    <Pressable key={p.ean} onPress={() => router.push(`/prodotto/${p.ean}`)} style={({ pressed }) => [s.voce, i > 0 && s.sep, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontWeight: '600' }} numberOfLines={2}>{p.name || p.ean}</Text>
        <Text style={s.mut} numberOfLines={1}>
          {[p.brand, p.registro ? 'Registro' : null, p.ricerche ? `${p.ricerche} ricerche` : null].filter(Boolean).join(' · ')}
        </Text>
        {p.proposta && <Text style={{ color: c.deep, fontSize: 13, fontWeight: '600' }}>C'è un testo da confermare: basta confrontarlo con la confezione</Text>}
      </View>
      <Icon name="camera" size={18} color={c.deep} />
    </Pressable>
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={s.wrap}>
      <Text style={s.lead}>Molti prodotti non hanno ancora la lista degli ingredienti, quindi Celì non può dire con sicurezza se vanno bene. Se ne hai uno davanti, apri la scheda e fotografa l'etichetta: il testo viene letto sul telefono e lo controlli tu prima di inviarlo.</Text>

      <Text style={s.sez}>I tuoi prodotti</Text>
      {miei == null ? <ActivityIndicator color={c.deep} /> : miei.length ? (
        <View style={s.gruppo}>{miei.map(riga)}</View>
      ) : <Text style={s.mut}>Nella tua dispensa, tra i salvati e in cronologia non ci sono prodotti senza ingredienti.</Text>}

      <Text style={s.sez}>I più cercati da completare</Text>
      <Text style={s.mut}>Prima quelli senza glutine, senza lattosio e del Registro nazionale. Se li trovi al supermercato, bastano pochi secondi.</Text>
      {tutti == null ? <ActivityIndicator color={c.deep} /> : altri.length ? (
        <View style={s.gruppo}>{altri.map(riga)}</View>
      ) : <Text style={s.mut}>{errore ? 'Non riesco a caricare l\'elenco: controlla la connessione e riprova.' : 'Per ora non ci sono prodotti da completare. Grazie!'}</Text>}

      <Pressable onPress={() => Linking.openURL('https://it.openfoodfacts.org/contribuire')} style={s.off} accessibilityRole="link">
        <Text style={{ fontWeight: '600' }}>Vuoi aiutare ancora di più?</Text>
        <Text style={s.mut}>Carica le foto delle etichette anche su Open Food Facts, il database aperto da cui Celì legge i prodotti: le leggiamo da soli ogni settimana e servono anche ad altre app.</Text>
        <Text style={{ color: c.deep, fontWeight: '600', fontSize: 13 }}>Come contribuire a Open Food Facts</Text>
      </Pressable>

      <Text style={[s.mut, { marginTop: 16 }]}>Gli ingredienti inviati diventano ufficiali quando un'altra persona con la stessa confezione li conferma. I codici dei tuoi prodotti servono solo a fare questo elenco e non vengono conservati.</Text>
      <FontiUfficiali chiavi={['registro']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  lead: { fontSize: 15, lineHeight: 22 },
  sez: { fontSize: 13, fontWeight: '600', color: c.mut, marginTop: 18, marginLeft: 6 },
  gruppo: { backgroundColor: c.card, borderRadius: 18, paddingHorizontal: 14, ...ombra(c) },
  voce: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 12 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  mut: { color: c.mut, fontSize: 13 },
  off: { marginTop: 18, gap: 4, backgroundColor: c.card, borderRadius: 18, padding: 16, ...ombra(c) },
});
