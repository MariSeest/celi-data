// Condividi nelle storie (Instagram, WhatsApp, Facebook…): un'immagine verticale 9:16 con il risultato del prodotto.
import { useEffect, useRef, useState } from 'react';
import { View, Pressable, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { getProduct } from '../src/api';
import { scoreProduct, levelInfo, MODES, LEVEL_ICON, isColorblind } from '../src/score';
import { useModes } from '../src/mode';

export default function Storia() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean } = useLocalSearchParams();
  const { modes } = useModes();
  const [p, setP] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const card = useRef(null);
  useEffect(() => { getProduct(ean).then(setP).catch(() => setMsg('Prodotto non trovato.')); }, [ean]);

  const share = async () => {
    setBusy(true); setMsg('');
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1920 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('no');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Condividi nelle storie' });
    } catch { setMsg('Non sono riuscita a creare l\'immagine, riprova.'); }
    setBusy(false);
  };
  if (!p) return msg ? <Text style={{ padding: 24 }}>{msg}</Text> : <ActivityIndicator style={{ marginTop: 40 }} color={c.deep} />;

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 14, alignItems: 'center' }}>
      <View ref={card} collapsable={false} style={s.card}>
        <Text style={s.brand}>Celì</Text>
        <Text style={s.title} numberOfLines={4}>{p.name}</Text>
        {!!p.brand && <Text style={s.sub} numberOfLines={1}>{p.brand}</Text>}
        <View style={{ gap: 10, width: '100%', marginTop: 18 }}>
          {modes.slice(0, 5).map((m) => {
            const k = scoreProduct(p, m); const L = levelInfo(m, k.level);
            return (
              <View key={m} style={[s.row, { backgroundColor: L.color }]}>
                <Text style={[s.rowT, k.level === 'C' && { color: '#1a1a1a' }]} numberOfLines={1}>{MODES[m]}</Text>
                <Text style={[s.rowV, k.level === 'C' && { color: '#1a1a1a' }]}>{isColorblind() ? `${LEVEL_ICON[k.level]} ` : ''}{L.label}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ flex: 1 }} />
        <Text style={s.foot}>Indicativo: controlla sempre l'etichetta</Text>
        <Text style={s.url}>celiapp.it</Text>
      </View>
      {busy ? <ActivityIndicator color={c.deep} /> : (
        <Pressable style={s.btn} onPress={share} accessibilityRole="button"><Text style={s.btnT}>Condividi l'immagine</Text></Pressable>
      )}
      {!!msg && <Text style={{ color: c.deep }}>{msg}</Text>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  card: { width: 300, height: 533, backgroundColor: '#C6283D', borderRadius: 20, padding: 22, alignItems: 'center', overflow: 'hidden' },
  brand: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: -0.4, marginTop: 6 },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center', marginTop: 26 },
  sub: { color: '#ffd9df', fontSize: 14, marginTop: 4 },
  row: { borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderWidth: 2, borderColor: '#ffffff' },
  rowT: { color: '#fff', fontWeight: '600', flexShrink: 1 },
  rowV: { color: '#fff', fontWeight: '600' },
  foot: { color: '#ffe5e9', fontSize: 12, textAlign: 'center' },
  url: { color: '#fff', fontWeight: '600', fontSize: 16, marginTop: 4 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center', alignSelf: 'stretch' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
