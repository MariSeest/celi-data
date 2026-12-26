// Modalità viaggio: scegli il paese e trovi insieme la card nella lingua giusta, le parole da cercare in etichetta,
// il kit di emergenza e, prima di partire, i dati da scaricare per usare l'app senza rete.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import { fontiPaese } from '../src/fonti';
import Text from '../src/Text';
import { LINGUE as PAESI } from '../src/estero';
import Icon from '../src/components/Icon';

// Paese → lingua della card per il ristorante
const LINGUA_CARD = { en: 'en', us: 'en', fr: 'fr', de: 'de', es: 'es', pt: 'pt', nl: 'nl', el: 'el', hr: 'hr', pl: 'pl', ja: 'ja' };
const RIGHE = [['glutine', 'Glutine'], ['grano', 'Frumento'], ['orzo', 'Orzo'], ['segale', 'Segale'], ['avena', 'Avena'], ['latte', 'Latte'], ['senza', 'Senza glutine'], ['tracce', 'Può contenere']];

export default function ViaggioPaese() {
  const { c } = useTheme(); const s = makeS(c);
  const [k, setK] = useState(null);
  useEffect(() => { AsyncStorage.getItem('viaggio_paese').then((v) => setK(v || 'fr')).catch(() => setK('fr')); }, []);
  const scegli = (x) => { setK(x); AsyncStorage.setItem('viaggio_paese', x).catch(() => {}); };
  if (!k) return null;
  const P = PAESI.find((x) => x.k === k) || PAESI[0];
  const vai = (titolo, testo, icona, dove) => (
    <Pressable onPress={() => router.push(dove)} style={({ pressed }) => [s.riga, pressed && { opacity: 0.7 }]} accessibilityRole="button">
      <View style={s.ico}><Icon name={icona} size={22} color={c.deep} strokeWidth={1.7} /></View>
      <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', fontSize: 16 }}>{titolo}</Text><Text style={[s.mut, { fontSize: 13 }]}>{testo}</Text></View>
      <Icon name="chevron" size={16} color={c.mut} />
    </Pressable>
  );
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Scegli dove vai: card, etichette e consigli si adattano al paese.</Text>
      <View style={s.chips}>
        {PAESI.map((x) => (
          <Pressable key={x.k} onPress={() => scegli(x.k)} style={[s.chip, k === x.k && s.on]} accessibilityRole="radio" accessibilityState={{ checked: k === x.k }}>
            <Text style={{ fontWeight: '700', color: k === x.k ? c.onDeep : c.ink }}>{x.paese.split(',')[0]}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.h}>{P.paese}</Text>
      {vai('Card per il ristorante', 'Già nella lingua del paese, con QR per il cameriere', 'idcard', `/card?lingua=${LINGUA_CARD[k] || 'en'}`)}
      {vai('Prima di partire: scarica i dati', 'Prodotti e card sul telefono, per usare l\'app senza rete', 'cloud', `/offline-viaggio?paese=${k}`)}
      {vai('Kit di emergenza', 'Cosa mangiare in aeroporto, stazione o autogrill', 'bag', '/emergenza')}
      <Text style={s.h}>Parole da cercare in etichetta</Text>
      <View style={s.card}>
        {RIGHE.map(([f, it]) => (
          <View key={f} style={s.parola}>
            <Text style={[s.mut, { width: 110 }]}>{it}</Text>
            <Text style={{ flex: 1, fontWeight: '700', fontSize: 16 }}>{P[f]}</Text>
          </View>
        ))}
      </View>
      {!!P.nota && <Text style={s.mut}>{P.nota}</Text>}
      <FontiUfficiali chiavi={fontiPaese(P.k)} />
      <Pressable onPress={() => router.push('/etichetta?estera=1')} style={s.btn} accessibilityRole="button">
        <Text style={s.btnT}>Fotografa un'etichetta straniera</Text>
      </Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  h: { fontSize: 20, fontWeight: '800', marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: c.soft },
  on: { backgroundColor: c.deep },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14 },
  ico: { width: 44, height: 44, borderRadius: 13, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 14 },
  parola: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '700', fontSize: 16 },
});
