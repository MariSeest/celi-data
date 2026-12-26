// Tutorial al primo avvio (11) + scelta del profilo (28). Si vede una volta sola; si può saltare.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { ModePicker } from '../src/components/ScoreRing';
import { registerPush } from '../src/push';
import Icon from '../src/components/Icon';

const ONBOARD_KEY = 'celi_onboarded';
const STEPS = [
  { e: 'scan', t: 'Scansiona il codice a barre', d: 'Inquadra il codice del prodotto: in un secondo vedi se è adatto a te, con il perché. Funziona anche con il QR, da una foto o scrivendo il codice.' },
  { e: 'traffic', t: 'Verde, giallo, rosso', d: 'Verde: adatto. Giallo: da verificare. Rosso: da evitare. Tocca il punteggio per vedere ingredienti, tracce e fonti. Leggi sempre l\'etichetta: le ricette cambiano.' },
  { e: 'user', t: 'Cosa devo controllare per te?', d: 'Scegli uno o più profili. Potrai cambiarli quando vuoi da "Il mio profilo".', picker: true },
  { e: 'bell', t: 'Avvisi utili', d: 'Aggiornamenti dell\'app, richiami dei prodotti che salvi e "Ora c\'è!" quando un prodotto che cercavi viene aggiunto. Niente pubblicità.', push: true },
];

export default function Benvenuto() {
  const { c } = useTheme(); const s = makeS(c);
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const finish = async () => {
    await AsyncStorage.setItem(ONBOARD_KEY, '1');
    if (step.push) await AsyncStorage.setItem('push_chiesto_v1', '1');   // già proposto qui: non lo richiediamo al prossimo avvio
    router.replace('/');
  };
  const next = async () => {
    if (step.push) await registerPush().catch(() => null);
    if (i < STEPS.length - 1) setI(i + 1); else finish();
  };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.dots}>{STEPS.map((_, k) => <View key={k} style={[s.dot, k === i && { backgroundColor: c.deep, width: 22 }]} />)}</View>
      <View style={{ alignItems: 'center' }}><Icon name={step.e} size={56} color={c.deep} strokeWidth={1.25} /></View>
      <Text style={s.h} accessibilityRole="header">{step.t}</Text>
      <Text style={s.p}>{step.d}</Text>
      {step.picker && <ModePicker />}
      <Pressable style={s.btn} onPress={next} accessibilityRole="button"><Text style={s.btnT}>{step.push ? 'Attiva le notifiche' : i === STEPS.length - 1 ? 'Inizia' : 'Avanti'}</Text></Pressable>
      {step.push && <Pressable onPress={finish} style={{ alignItems: 'center', padding: 8 }}><Text style={{ color: c.mut }}>Non ora</Text></Pressable>}
      {!step.push && <Pressable onPress={finish} style={{ alignItems: 'center', padding: 8 }}><Text style={{ color: c.mut }}>Salta il tutorial</Text></Pressable>}
      <FontiUfficiali titolo="Fonti ufficiali usate da Celì" chiavi={['registro', 'richiami']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.line },
  h: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' },
  p: { fontSize: 16, textAlign: 'center', color: c.ink },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 16, alignItems: 'center', marginTop: 8 },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 17 },
});
