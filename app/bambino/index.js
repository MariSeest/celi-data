// Modalità bambino: schermata principale. Un grande tasto per scansionare qualsiasi cibo, le cose già controllate e l'uscita per l'adulto.
// Sfondo azzurro, tasti indaco e peluche in giro.
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Pressable, StyleSheet, BackHandler, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../../src/Text';
import { normalizeCode } from '../../src/api';
import { useBambino, KID } from '../../src/bambino';
import Peluche, { Nuvola } from '../../src/components/Peluche';
import Icon from '../../src/components/Icon';
import { ensurePermission } from '../../src/permissions';

const TYPES = ['ean13', 'ean8', 'upc_a'];

export default function Bambino() {
  const { cfg } = useBambino();
  const { top, bottom } = useSafeAreaInsets();
  const [perm, ask] = useCameraPermissions();
  const [scan, setScan] = useState(false);
  const lock = useRef(false);

  // Il tasto "indietro" di Android non esce dalla modalità bambino
  useFocusEffect(useCallback(() => {
    lock.current = false;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (scan) setScan(false); return true; });
    return () => sub.remove();
  }, [scan]));
  useEffect(() => () => setScan(false), []);

  const apri = async () => {
    if (!perm?.granted) { if (!(await ensurePermission('camera'))) return; const r = await ask(); if (!r.granted) return; }
    lock.current = false; setScan(true);
  };
  const letto = (raw) => {
    const ean = normalizeCode(raw);
    if (!ean || lock.current) return;
    lock.current = true; setScan(false);
    router.push(`/bambino/prodotto?ean=${ean}`);
  };

  if (scan) return (
    <View style={{ flex: 1, backgroundColor: '#0D0D10' }}>
      <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: TYPES }} onBarcodeScanned={({ data }) => letto(data)} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={s.mirino} />
        <Text style={s.camT}>Inquadra le righe nere della confezione</Text>
      </View>
      <Peluche tipo="orso" size={96} style={[s.sbircia, { bottom: bottom - 8 }]} />
      <Pressable onPress={() => setScan(false)} style={[s.chiudi, { top: top + 12 }]} accessibilityRole="button" accessibilityLabel="Chiudi la fotocamera">
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>✕</Text>
      </Pressable>
    </View>
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: KID.sfondo }} contentContainerStyle={[s.wrap, { paddingTop: top + 16, paddingBottom: bottom + 16 }]}>
      <Nuvola size={96} style={[s.nuvola, { top: top + 18, left: -18 }]} />
      <Nuvola size={70} style={[s.nuvola, { top: top + 70, right: -10 }]} opacita={0.85} />
      <Peluche tipo="orso" size={136} />
      <Text style={s.ciao}>{cfg?.nome ? `Ciao ${cfg.nome}!` : 'Ciao!'}</Text>
      <Text style={s.sub}>Vuoi sapere se puoi mangiare qualcosa? Scansiona la confezione: merende, pasta, biscotti, succhi, gelati… qualsiasi cibo.</Text>
      <Pressable onPress={apri} style={({ pressed }) => [s.scan, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button" accessibilityLabel="Scansiona una confezione">
        <Icon name="scan" size={56} color="#FFFFFF" strokeWidth={1.8} />
        <Text style={s.scanT}>Scansiona</Text>
      </Pressable>
      <Pressable onPress={() => router.push('/bambino/merende')} style={({ pressed }) => [s.sicuri, pressed && { opacity: 0.85 }]} accessibilityRole="button">
        <Peluche tipo="coniglio" size={44} />
        <Text style={s.sicuriT}>Le cose che posso mangiare</Text>
      </Pressable>
      <Text style={s.nota}>Se non sei sicuro, chiedi sempre a un adulto.</Text>
      <View style={s.amici}>
        <Peluche tipo="elefante" size={64} />
        <Peluche tipo="coniglio" size={56} />
      </View>
      <Pressable onPress={() => router.push('/bambino/esci')} style={s.adulto} accessibilityRole="button" accessibilityLabel="Esci dalla modalità bambino: serve un adulto">
        <Icon name="lock" size={16} color={KID.mut} />
        <Text style={{ color: KID.mut, fontWeight: '600' }}>Sono un adulto</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 16, paddingHorizontal: 24, flexGrow: 1 },
  nuvola: { position: 'absolute' },
  ciao: { fontSize: 34, fontWeight: '800', color: KID.ink, letterSpacing: -0.8, textAlign: 'center' },
  sub: { fontSize: 18, color: KID.mut, textAlign: 'center', lineHeight: 25 },
  scan: { width: 220, height: 220, borderRadius: 48, backgroundColor: KID.indaco, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 4, elevation: 6, shadowColor: KID.indacoScuro, shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  scanT: { color: '#FFFFFF', fontSize: 26, fontWeight: '800' },
  sicuri: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: KID.card, borderRadius: 22, paddingVertical: 10, paddingHorizontal: 18, borderWidth: 2, borderColor: KID.indacoChiaro, alignSelf: 'stretch', justifyContent: 'center' },
  sicuriT: { fontSize: 19, fontWeight: '800', color: KID.indacoScuro, flexShrink: 1 },
  nota: { color: KID.mut, fontSize: 15, textAlign: 'center' },
  amici: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 'auto' },
  adulto: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12 },
  mirino: { width: 260, height: 150, borderRadius: 22, borderWidth: 5, borderColor: '#818CF8' },
  camT: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 18, textAlign: 'center', backgroundColor: 'rgba(55,48,163,0.75)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, overflow: 'hidden' },
  sbircia: { position: 'absolute', alignSelf: 'center' },
  chiudi: { position: 'absolute', left: 16, width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(13,13,16,0.6)', alignItems: 'center', justifyContent: 'center' },
});
