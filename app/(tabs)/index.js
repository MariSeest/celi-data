import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Pressable, StyleSheet, ScrollView, useWindowDimensions, Platform, Animated, Easing, AccessibilityInfo, AppState } from 'react-native';
import { useTheme, ombra } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { CameraView, useCameraPermissions, scanFromURLAsync } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LightSensor } from 'expo-sensors';
import { router, useFocusEffect } from 'expo-router';
import { normalizeCode, validGtin, supabase } from '../../src/api';
import { controllaSettimanale } from '../../src/completa';
import ProfileLine from '../../src/components/ProfileLine';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DisclaimerBanner } from '../../src/components/Disclaimer';
import Announcements from '../../src/components/Announcements';
import { ensurePermission } from '../../src/permissions';
import { logEvent } from '../../src/telemetry';
import Icon from '../../src/components/Icon';

const TYPES = ['ean13', 'ean8', 'upc_a', 'qr', 'datamatrix'];

export default function Scan() {
  const { c } = useTheme(); const s = makeS(c);
  const [perm, ask] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const [msg, setMsg] = useState('');
  const [active, setActive] = useState(true);
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [slow, setSlow] = useState(false);       // dopo 3 secondi senza lettura suggeriamo torcia e zoom
  const lock = useRef(false);
  const lastTap = useRef(0);
  const autoTorch = useRef(false);
  const focused = useRef(false);
  const { height } = useWindowDimensions();
  const camH = Math.round(Math.max(240, Math.min(height * 0.48, 460)));

  // Primo avvio: tutorial e scelta del profilo (11, 28)
  // Primo avvio: pagina "Accedi / continua come ospite", poi il tutorial. Chi ha già un account collegato non la vede mai.
  useEffect(() => {
    (async () => {
      const [[, visto], [, accesso]] = await AsyncStorage.multiGet(['celi_onboarded', 'celi_accesso_visto']);
      const { data } = await supabase.auth.getUser().catch(() => ({ data: {} }));
      const conAccount = !!(data?.user && !data.user.is_anonymous && data.user.email);
      if (!conAccount && !accesso) router.push('/accedi');
      else if (!visto) router.push('/benvenuto');
      else controllaSettimanale();   // al massimo un avviso a settimana sui tuoi prodotti senza ingredienti
    })().catch(() => {});
  }, []);

  useFocusEffect(useCallback(() => {
    lock.current = false; focused.current = true; setActive(true); setSlow(false); autoTorch.current = false;
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => { clearTimeout(timer); focused.current = false; setActive(false); setTorch(false); };
  }, []));

  // Tornando all'app da un'altra (o dopo il blocco schermo) su alcuni telefoni la fotocamera resta nera o ferma: la si riaccende
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active' || !focused.current) return;
      setActive(false);
      setTimeout(() => { if (focused.current) setActive(true); }, 250);
    });
    return () => sub.remove();
  }, []);

  // Scansione al buio (81): su Android il sensore di luce accende la torcia da solo (iPhone non dà accesso al sensore)
  useEffect(() => {
    if (Platform.OS !== 'android' || !active || !perm?.granted) return;
    let dark = 0, sub = null;
    LightSensor.isAvailableAsync().then((ok) => {
      if (!ok) return;
      LightSensor.setUpdateInterval(500);
      sub = LightSensor.addListener(({ illuminance }) => {
        dark = illuminance < 8 ? dark + 1 : 0;
        if (dark >= 4 && !autoTorch.current) { autoTorch.current = true; setTorch(true); }
      });
    }).catch(() => {});
    return () => sub?.remove();
  }, [active, perm?.granted]);

  const open = (raw) => {
    const ean = normalizeCode(raw);
    if (!ean || lock.current) return;
    lock.current = true;
    setTorch(false);
    router.push(`/prodotto/${ean}`);
  };

  const openManual = () => {
    const code = manual.replace(/\D/g, '');
    if (!code) return;
    if ([8, 12, 13, 14].includes(code.length) && !validGtin(code)) {
      setMsg('L\'ultima cifra non torna: controlla di aver scritto bene il codice (è sotto le barre).');
      return;
    }
    if (![8, 12, 13, 14].includes(code.length)) { setMsg('Il codice a barre ha di solito 13 cifre (a volte 8): controlla di averle scritte tutte.'); return; }
    setMsg(''); open(code);
  };

  // Codice dalla galleria o da uno screenshot (86)
  const fromGallery = async () => {
    setMsg('');
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (r.canceled) return;
      const found = await scanFromURLAsync(r.assets[0].uri, TYPES);
      if (found?.length) open(found[0].data);
      else setMsg('Non trovo un codice a barre in questa immagine: prova con una foto più vicina e nitida.');
    } catch (e) {
      logEvent('warn', 'scanner', `Lettura dalla galleria non riuscita: ${e?.message || e}`, 'gallery');
      setMsg('Non sono riuscita a leggere l\'immagine.');
    }
  };

  // Doppio tocco sulla fotocamera: zoom per codici piccoli o curvi (lattine, vasetti)
  const onTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) setZoom((z) => (z > 0 ? 0 : 0.35));
    lastTap.current = now;
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Announcements />
      <DisclaimerBanner />
      <ProfileLine />
      {perm?.granted ? (
        active && (
          <View onTouchEnd={onTap} style={s.camBox}>
            <CameraView style={[s.cam, { height: camH }]} facing="back" enableTorch={torch} zoom={zoom}
              barcodeScannerSettings={{ barcodeTypes: TYPES }}
              onBarcodeScanned={({ data }) => open(data)} />
            <Mirino altezza={camH} colore={c.scanRed} />
            <View pointerEvents="none" style={s.camTop}><Text style={s.camTopT}>Inquadra il codice a barre</Text></View>
            <View style={s.camBar}>
              <Pressable style={[s.camBtn, torch && s.camBtnOn]} onPress={() => setTorch((v) => !v)} accessibilityRole="button" accessibilityLabel={torch ? 'Spegni la torcia' : 'Accendi la torcia'}>
                <Icon name="flashlight" size={20} color={torch ? '#15161A' : '#FFFFFF'} />
              </Pressable>
              <Pressable style={[s.camBtn, zoom > 0 && s.camBtnOn]} onPress={() => setZoom((z) => (z > 0 ? 0 : 0.35))} accessibilityRole="button" accessibilityLabel={zoom > 0 ? 'Togli lo zoom' : 'Ingrandisci'}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: zoom > 0 ? '#15161A' : '#FFFFFF' }}>{zoom > 0 ? '1×' : '2×'}</Text>
              </Pressable>
            </View>
          </View>
        )
      ) : (
        <View style={[s.vuoto, { height: Math.round(camH * 0.8) }]}>
          <View style={s.vuotoIco}><Icon name="scan" size={34} color={c.scanRed} /></View>
          <Text style={{ fontSize: 18, fontWeight: '800', textAlign: 'center', color: '#FFFFFF' }}>Scansiona il codice a barre</Text>
          <Text style={[s.hint, { maxWidth: 280, color: 'rgba(255,255,255,0.7)' }]}>Serve la fotocamera: le immagini restano sul telefono.</Text>
          <Pressable style={s.btn} onPress={async () => { if (await ensurePermission('camera')) await ask(); }}><Text style={s.btnT}>Attiva la fotocamera</Text></Pressable>
        </View>
      )}
      <Text style={s.hint}>{slow && perm?.granted ? 'Non legge? Accendi la torcia, tocca due volte per ingrandire o avvicina il telefono.' : 'Inquadra il codice a barre o il QR della confezione'}</Text>
      <View style={s.row}>
        <Input style={s.input} value={manual} onChangeText={(v) => { setManual(v); setMsg(''); }} keyboardType="number-pad" maxLength={14}
          placeholder="Oppure scrivi il codice EAN" onSubmitEditing={openManual} />
        <Pressable style={s.small} onPress={openManual} accessibilityRole="button"><Text style={{ fontWeight: '600', color: c.onDeep }}>Cerca</Text></Pressable>
      </View>
      {!!msg && <Text style={{ color: c.deep, fontWeight: '600' }}>{msg}</Text>}
      <View style={s.gruppo}>
        {[
          ['history', 'Cronologia delle scansioni', () => router.push('/cronologia')],
          ['image', 'Da una foto o screenshot', fromGallery],
          ['package', 'Codice rovinato? Cerca dalla confezione', () => router.push('/cerca-foto')],
          ['cart', 'Modalità supermercato: scansiona tutta la spesa', () => router.push('/carrello')],
          ['camera', "Niente codice? Analizza l'etichetta", () => router.push('/etichetta')],
        ].map(([ico, testo, vai], i) => (
          <Pressable key={ico} onPress={vai} style={({ pressed }) => [s.voce, i > 0 && s.sep, pressed && { opacity: 0.6 }]} accessibilityRole="button">
            <View style={s.tile}><Icon name={ico} size={18} color={c.deep} /></View>
            <Text style={s.voceT}>{testo}</Text>
            <Icon name="chevron" size={16} color={c.mut} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

// Mirino sopra la fotocamera: quattro angoli e una linea che scorre piano (ferma con "riduci movimento")
function Mirino({ altezza, colore }) {
  const y = useRef(new Animated.Value(0)).current;
  const r = useRef(new Animated.Value(0)).current;   // gli angoli "respirano" piano
  const lato = Math.min(260, altezza * 0.62);
  useEffect(() => {
    let anim, chiuso = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((ridotto) => {
      if (ridotto || chiuso) return;
      anim = Animated.loop(Animated.sequence([
        Animated.timing(y, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      ]));
      anim.start();
      Animated.loop(Animated.sequence([
        Animated.timing(r, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(r, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])).start();
    });
    return () => { chiuso = true; anim?.stop(); r.stopAnimation(); };
  }, []);
  const ang = { position: 'absolute', width: 36, height: 36, borderColor: colore };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={{ width: lato * 1.35, height: lato * 0.7, transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>
        <View style={[ang, { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 }]} />
        <View style={[ang, { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 }]} />
        <View style={[ang, { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 }]} />
        <View style={[ang, { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 }]} />
        <Animated.View style={{ position: 'absolute', left: 18, right: 18, top: 10, height: 2, borderRadius: 2, backgroundColor: colore, opacity: 0.95,
          transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, lato * 0.7 - 22] }) }] }} />
      </Animated.View>
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 14, paddingBottom: 32 },
  camBox: { backgroundColor: c.scan, borderRadius: 18, overflow: 'hidden' },
  cam: { width: '100%' },
  camTop: { position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center' },
  camTopT: { color: '#FFFFFF', fontWeight: '700', fontSize: 14, backgroundColor: 'rgba(13,13,16,0.55)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  camBar: { position: 'absolute', right: 12, bottom: 12, gap: 10 },
  camBtn: { width: 46, height: 46, borderRadius: 14, backgroundColor: 'rgba(13,13,16,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  camBtnOn: { backgroundColor: '#FFFFFF' },
  vuoto: { backgroundColor: c.scan, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, ...ombra(c) },
  vuotoIco: { width: 68, height: 68, borderRadius: 20, backgroundColor: 'rgba(224,53,76,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  hint: { textAlign: 'center', color: c.mut },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minHeight: 50, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, borderRadius: 13, paddingHorizontal: 18, fontSize: 16 },
  small: { minHeight: 50, paddingHorizontal: 22, borderRadius: 13, backgroundColor: c.deep, justifyContent: 'center' },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 15, paddingHorizontal: 28, alignItems: 'center', marginTop: 8 },
  btnT: { color: '#fff', fontWeight: '600', fontSize: 17 },
  gruppo: { backgroundColor: c.card, borderRadius: 18, paddingHorizontal: 14, ...ombra(c) },
  voce: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  tile: { width: 36, height: 36, borderRadius: 12, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' },
  voceT: { flex: 1, fontSize: 15, fontWeight: '500' },
});
