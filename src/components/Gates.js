// Schermate che bloccano l'app: manutenzione (decisa dal pannello), aggiornamento obbligatorio, sospensione dell'account.
// Se il server non risponde l'app continua a funzionare normalmente (catalogo offline compreso).
import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Pressable, Animated, Easing, Linking, ScrollView, AppState, Platform, StyleSheet, Modal, BackHandler } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { useTheme } from '../theme';
import Text from '../Text';
import { getAppConfig, getReleaseNotes } from '../api';
import { useAccount } from '../account';
import { useA11y } from '../a11y';
import { locale, t } from '../i18n';

const TELEGRAM = 'https://t.me/celiapp_it';
const SUPPORT = 'supporto@celiapp.it';
const newer = (a, b) => {   // true se la versione a è più vecchia di b
  const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); }
  return false;
};

export default function Gates({ children }) {
  const { status } = useAccount();
  const [cfg, setCfg] = useState(null);
  const [offline, setOffline] = useState(false);   // "Usa lo scanner offline" durante la manutenzione
  const load = useCallback(() => getAppConfig().then(setCfg).catch(() => setCfg(null)), []);
  useEffect(() => {
    load();
    const app = AppState.addEventListener('change', (st) => { if (st === 'active') load(); });
    const timer = setInterval(load, 5 * 60 * 1000);
    return () => { app.remove(); clearInterval(timer); };
  }, [load]);

  const v = Constants.expoConfig?.version;
  // Aggiornamento (92): sotto la minima sempre obbligatorio; sotto l'ultima obbligatorio salvo "solo consigliato" dal pannello
  const hard = cfg && (newer(v, cfg.min_version) || (newer(v, cfg.latest_version) && !cfg.update_soft));
  if (hard) return <UpdateScreen message={cfg.update_message} />;
  if (cfg?.maintenance && !offline) return <MaintenanceScreen cfg={cfg} onRetry={load} onOffline={cfg.allow_offline ? () => setOffline(true) : null} />;
  if (status?.suspended_until && new Date(status.suspended_until) > new Date()) return <SuspendedScreen status={status} />;
  return (
    <>
      {children}
      {cfg && newer(v, cfg.latest_version) && cfg.update_soft && <SoftUpdate message={cfg.update_message} />}
      <ReleaseNotes />
    </>
  );
}

// Apre lo store giusto. Su iPhone installato con Sideloadly non c'è uno store: lo diciamo chiaramente.
const sideloaded = () => Platform.OS === 'ios' && !Constants.expoConfig?.extra?.appStoreUrl;
function openStore() {
  const pkg = Constants.expoConfig?.android?.package;
  if (Platform.OS === 'android' && pkg) Linking.openURL(`market://details?id=${pkg}`).catch(() => Linking.openURL(`https://play.google.com/store/apps/details?id=${pkg}`));
  else Linking.openURL(Constants.expoConfig?.extra?.appStoreUrl || Constants.expoConfig?.extra?.siteUrl || 'https://celiapp.it');
}

function SoftUpdate({ message }) {
  const { c } = useTheme(); const s = makeS(c);
  const [open, setOpen] = useState(true);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: c.bg, borderRadius: 20, padding: 20, gap: 12 }}>
          <Text style={[s.h, { fontSize: 20 }]}>⬆️ È disponibile una nuova versione</Text>
          <Text style={s.p}>{message || 'Aggiorna Celì per avere le ultime correzioni e novità.'}</Text>
          {sideloaded() ? <Text style={s.small}>Chiedi a Lù il nuovo file e reinstallalo con Sideloadly.</Text>
            : <Pressable style={s.btn} onPress={openStore} accessibilityRole="button"><Text style={s.btnT}>Aggiorna ora</Text></Pressable>}
          <Pressable style={s.btnO} onPress={() => setOpen(false)} accessibilityRole="button"><Text style={s.btnOT}>Più tardi</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

// Novità della versione (95): una volta sola, alla prima apertura dopo l'aggiornamento
function ReleaseNotes() {
  const { c } = useTheme(); const s = makeS(c);
  const [items, setItems] = useState(null);
  const v = Constants.expoConfig?.version;
  useEffect(() => {
    (async () => {
      if (!v) return;
      const seen = await AsyncStorage.getItem('celi_seen_version');
      if (seen === v) return;
      if (!seen) { await AsyncStorage.setItem('celi_seen_version', v); return; }   // prima installazione: niente "novità"
      const list = await getReleaseNotes(v).catch(() => null);
      if (list === null) return;   // senza rete riproviamo alla prossima apertura
      await AsyncStorage.setItem('celi_seen_version', v);
      if (list.length) setItems(list);
    })();
  }, [v]);
  if (!items) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => setItems(null)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: c.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 10, maxHeight: '80%' }}>
          <Text style={[s.h, { fontSize: 22 }]}>{`Novità di Celì ${v}`}</Text>
          <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={{ gap: 8 }}>
            {items.map((x, i) => <Text key={i} style={{ fontSize: 16 }}>{`• ${x}`}</Text>)}
          </ScrollView>
          <Pressable style={s.btn} onPress={() => setItems(null)} accessibilityRole="button"><Text style={s.btnT}>Inizia</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Shell({ children }) {
  const { c } = useTheme();
  return <ScrollView keyboardDismissMode="on-drag" style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 }}>{children}</ScrollView>;
}

function MaintenanceScreen({ cfg, onRetry, onOffline }) {
  const { c } = useTheme(); const s = makeS(c);
  const until = cfg.until ? new Date(cfg.until) : null;
  return (
    <Shell>
      <View style={{ alignItems: 'center' }}><Worker /></View>
      <Text style={s.h} accessibilityRole="header">Celì è in manutenzione</Text>
      <Text style={s.p}>{cfg.message || 'Stiamo sistemando alcune cose per te. Torniamo prestissimo!'}</Text>
      {until && until > new Date() && <Text style={[s.p, { fontWeight: '600' }]}>{`Torniamo entro le ${until.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })} del ${until.toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}`}</Text>}
      <Pressable style={s.btn} onPress={onRetry} accessibilityRole="button"><Text style={s.btnT}>Riprova</Text></Pressable>
      {onOffline && <Pressable style={s.btnO} onPress={onOffline} accessibilityRole="button"><Text style={s.btnOT}>Usa lo scanner offline</Text></Pressable>}
      <Pressable onPress={() => Linking.openURL(TELEGRAM)}><Text style={s.link}>Aggiornamenti sul gruppo Telegram</Text></Pressable>
      <Text style={s.small}>Nel frattempo controlla gli ingredienti sull'etichetta e cerca la dicitura "senza glutine".</Text>
    </Shell>
  );
}

function UpdateScreen({ message }) {
  const { c } = useTheme(); const s = makeS(c);
  // Il tasto "indietro" di Android non chiude questa schermata: l'aggiornamento è obbligatorio
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => true); return () => b.remove(); }, []);
  return (
    <Shell>
      <Text style={[s.h, { fontSize: 56 }]}>⬆️</Text>
      <Text style={s.h} accessibilityRole="header">Aggiorna Celì</Text>
      <Text style={s.p}>{message || 'Questa versione non è più supportata. Aggiorna l\'app per continuare: ci vuole un minuto e non perdi nessun dato.'}</Text>
      {sideloaded() ? <Text style={s.p}>Chiedi a Lù il nuovo file e reinstallalo con Sideloadly: i tuoi dati restano.</Text>
        : <Pressable style={s.btn} onPress={openStore} accessibilityRole="button"><Text style={s.btnT}>Aggiorna ora</Text></Pressable>}
    </Shell>
  );
}

function SuspendedScreen({ status }) {
  const { c } = useTheme(); const s = makeS(c);
  const { refresh } = useAccount();
  const until = new Date(status.suspended_until);
  const mail = `mailto:${SUPPORT}?subject=${encodeURIComponent(t('Richiesta di riesame della sospensione'))}&body=${encodeURIComponent(`${t('Email dell\'account')}: ${status.email || ''}\n\n`)}`;
  return (
    <Shell>
      <Text style={[s.h, { fontSize: 52 }]}>⏸️</Text>
      <Text style={s.h} accessibilityRole="header">Account sospeso</Text>
      <Text style={s.p}>Il tuo account è sospeso perché alcuni tuoi contenuti non rispettavano le regole della community. Durante la sospensione l'app non è utilizzabile, anche con Premium.</Text>
      <View style={s.card}>
        <Text><Text style={{ fontWeight: '600' }}>Motivo: </Text>{status.suspension_reason || 'Contenuti contrari alle regole della community'}</Text>
        <Text><Text style={{ fontWeight: '600' }}>Fino al: </Text>{until.toLocaleString(locale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
      </View>
      <Text style={s.p}>Pensi che sia un errore? Scrivi a {SUPPORT}: riesaminiamo la decisione e ti rispondiamo.</Text>
      <Pressable style={s.btn} onPress={() => Linking.openURL(mail)} accessibilityRole="button"><Text style={s.btnT}>Chiedi un riesame</Text></Pressable>
      <Pressable style={s.btnO} onPress={refresh} accessibilityRole="button"><Text style={s.btnOT}>Aggiorna lo stato</Text></Pressable>
      <Pressable onPress={() => Linking.openURL(`${Constants.expoConfig?.extra?.termsUrl || 'https://celiapp.it/termini.html'}#sospensioni`)}><Text style={s.link}>Regole della community e sospensioni</Text></Pressable>
      <Text style={s.small}>Durante la sospensione controlla gli ingredienti sull'etichetta e cerca la dicitura 'senza glutine'.</Text>
    </Shell>
  );
}

// Omino che lavora: elmetto rosso, tuta blu, chiave inglese che oscilla, ingranaggi che girano (disegno originale)
const GEAR = 'M50 18 l5 0 2 9 a24 24 0 0 1 7 3 l8 -5 4 4 -5 8 a24 24 0 0 1 3 7 l9 2 0 6 -9 2 a24 24 0 0 1 -3 7 l5 8 -4 4 -8 -5 a24 24 0 0 1 -7 3 l-2 9 -6 0 -2 -9 a24 24 0 0 1 -7 -3 l-8 5 -4 -4 5 -8 a24 24 0 0 1 -3 -7 l-9 -2 0 -6 9 -2 a24 24 0 0 1 3 -7 l-5 -8 4 -4 8 5 a24 24 0 0 1 7 -3 z';
function Gear({ size, color, dur, reverse, still }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true }));
    a.start(); return () => a.stop();
  }, [still]);
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: reverse ? ['360deg', '0deg'] : ['0deg', '360deg'] });
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 100 100"><Path d={GEAR} fill={color} /><Circle cx="50" cy="50" r="9" fill="#ffffff" /></Svg>
    </Animated.View>
  );
}
function Worker() {
  const { reduceMotion } = useA11y();
  const swing = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const a = Animated.loop(Animated.sequence([
      Animated.timing(swing, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(swing, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    a.start(); return () => a.stop();
  }, [reduceMotion]);
  const rotate = swing.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '20deg'] });
  return (
    <View style={{ width: 220, height: 210 }} accessible accessibilityLabel={t('Un omino con elmetto e chiave inglese sta lavorando agli ingranaggi')}>
      <View style={{ position: 'absolute', left: 6, top: 4 }}><Gear size={86} color="#8a8f98" dur={7000} still={reduceMotion} /></View>
      <View style={{ position: 'absolute', left: 74, top: 54 }}><Gear size={52} color="#b0b5bd" dur={4300} reverse still={reduceMotion} /></View>
      <Svg width={220} height={210} viewBox="0 0 220 210" style={{ position: 'absolute' }}>
        {/* gambe e scarpe */}
        <Rect x="133" y="160" width="14" height="36" rx="5" fill="#1f4f9e" /><Rect x="153" y="160" width="14" height="36" rx="5" fill="#1f4f9e" />
        <Rect x="128" y="192" width="22" height="10" rx="5" fill="#333" /><Rect x="150" y="192" width="22" height="10" rx="5" fill="#333" />
        {/* tuta */}
        <Rect x="128" y="104" width="44" height="62" rx="12" fill="#2b6cd4" />
        <Rect x="140" y="112" width="20" height="16" rx="3" fill="#1f4f9e" />
        <Rect x="133" y="100" width="6" height="18" rx="3" fill="#1f4f9e" /><Rect x="161" y="100" width="6" height="18" rx="3" fill="#1f4f9e" />
        {/* braccio sinistro a riposo */}
        <Rect x="168" y="110" width="12" height="38" rx="6" fill="#2b6cd4" /><Circle cx="174" cy="150" r="7" fill="#f2c7a5" />
        {/* testa */}
        <Circle cx="150" cy="84" r="20" fill="#f2c7a5" />
        <Circle cx="143" cy="86" r="2.2" fill="#222" /><Circle cx="157" cy="86" r="2.2" fill="#222" />
        <Path d="M143 94 q7 6 14 0" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* elmetto rosso */}
        <Path d="M128 78 a22 20 0 0 1 44 0 z" fill="#c8102e" /><Rect x="124" y="75" width="52" height="7" rx="3.5" fill="#a50d26" />
        <Rect x="147" y="58" width="6" height="18" rx="3" fill="#e2384d" />
      </Svg>
      {/* braccio destro con la chiave inglese: ruota attorno alla spalla */}
      <Animated.View style={{ position: 'absolute', left: 82, top: 104, width: 52, height: 16, transformOrigin: '100% 50%', transform: [{ rotate }] }}>
        <Svg width={52} height={16} viewBox="0 0 52 16">
          <Rect x="22" y="2" width="30" height="12" rx="6" fill="#2b6cd4" />
          <Circle cx="22" cy="8" r="6" fill="#f2c7a5" />
          <G><Rect x="2" y="6" width="18" height="4" rx="2" fill="#6b7280" /><Path d="M0 2 h7 v3 h-3 v6 h3 v3 h-7 z" fill="#6b7280" /></G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  h: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' },
  p: { fontSize: 16, textAlign: 'center', color: c.ink },
  small: { fontSize: 13, textAlign: 'center', color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
  btnOT: { color: c.deep, fontWeight: '600', fontSize: 16 },
  link: { color: c.deep, textAlign: 'center', fontWeight: '600' },
});
