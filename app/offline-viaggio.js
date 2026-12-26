// Prima di partire: scarica i prodotti del paese (dati aperti di Open Food Facts) per usare lo scanner senza rete.
// Le card per il ristorante, le parole in etichetta e il kit di emergenza sono già sul telefono e funzionano offline.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { usePremium } from '../src/purchases';
import { LINGUE as PAESI } from '../src/estero';
import { paesiDisponibili, paesiScaricati, scaricaPaese, cancellaPaese, offlineInfo } from '../src/offline';
import { locale } from '../src/i18n';

export default function OfflineViaggio() {
  const { c } = useTheme(); const s = makeS(c);
  const { paese } = useLocalSearchParams();
  const premium = usePremium();
  const [disp, setDisp] = useState(null);
  const [miei, setMiei] = useState({});
  const [ita, setIta] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const carica = () => {
    paesiDisponibili().then(setDisp).catch(() => { setDisp({ paesi: {} }); setErr('Pacchetti non raggiungibili: controlla la connessione (vanno scaricati prima di partire).'); });
    paesiScaricati().then(setMiei); offlineInfo().then(setIta);
  };
  useEffect(carica, []);

  const scarica = async (k) => {
    if (!premium) return router.push('/premium');
    setBusy(k);
    try { await scaricaPaese(k, disp.paesi[k]); setMiei(await paesiScaricati()); } catch { Alert.alert('Download non riuscito', 'Riprova con il Wi-Fi.'); }
    setBusy('');
  };
  const nome = (k) => (PAESI.find((x) => x.k === k)?.paese || k).split(',')[0];
  const ordine = disp ? Object.keys(disp.paesi).sort((a, b) => (a === paese ? -1 : b === paese ? 1 : 0)) : [];

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Scaricali con il Wi-Fi prima di partire: lo scanner trova i prodotti del paese anche senza rete, con gli ingredienti tradotti in italiano. Sono dati aperti di Open Food Facts (licenza ODbL), aggiornati ogni settimana.</Text>
      <View style={s.box}>
        <Text style={{ fontWeight: '800' }}>Già sul telefono, senza scaricare niente</Text>
        <Text>• Card per il ristorante in 11 lingue (anche con il QR)</Text>
        <Text>• Parole da cercare in etichetta e kit di emergenza</Text>
        <Text>{ita ? `• Catalogo italiano offline: ${ita.count?.toLocaleString(locale())} prodotti (${ita.date})` : '• Catalogo italiano offline: non scaricato'}</Text>
      </View>
      {!premium && <Text style={{ fontWeight: '600' }}>I prodotti offline sono inclusi in Premium.</Text>}
      {!!err && <Text style={{ color: c.deep, fontWeight: '600' }}>{err}</Text>}
      {!disp ? <ActivityIndicator color={c.deep} /> : ordine.map((k) => {
        const info = disp.paesi[k];
        const mio = miei[k];
        return (
          <View key={k} style={[s.riga, k === paese && { borderColor: c.deep }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>{nome(k)}</Text>
              <Text style={[s.mut, { fontSize: 13 }]}>{`${info.count.toLocaleString(locale())} prodotti · ${info.mb} MB${mio ? ` · scaricato il ${new Date(mio.date).toLocaleDateString(locale())}` : ''}`}</Text>
            </View>
            {busy === k ? <ActivityIndicator color={c.deep} /> : mio ? (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable onPress={() => scarica(k)} accessibilityRole="button"><Text style={s.link}>Aggiorna</Text></Pressable>
                <Pressable onPress={async () => { await cancellaPaese(k); setMiei(await paesiScaricati()); }} accessibilityRole="button"><Text style={s.link}>Elimina</Text></Pressable>
              </View>
            ) : (
              <Pressable onPress={() => scarica(k)} style={s.small} accessibilityRole="button"><Text style={{ color: c.onDeep, fontWeight: '700' }}>Scarica</Text></Pressable>
            )}
          </View>
        );
      })}
      <Text style={[s.mut, { fontSize: 12 }]}>Le traduzioni degli ingredienti sono automatiche e parola per parola: in caso di dubbio, controlla sempre l'etichetta.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  box: { backgroundColor: c.soft, borderRadius: 18, padding: 14, gap: 4 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14 },
  small: { backgroundColor: c.deep, borderRadius: 13, paddingHorizontal: 16, paddingVertical: 9 },
  link: { color: c.deep, fontWeight: '700' },
});
