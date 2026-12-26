// "Ho mangiato glutine per sbaglio": cosa fare nelle ore dopo un'esposizione accidentale.
// Informazioni generali e prudenti: niente dosi né terapie, rimandano sempre al medico.
import { ScrollView, View, Pressable, Linking, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import Icon from '../src/components/Icon';

const PASSI = [
  ['Respira: succede', "Capita anche a chi sta attento da anni. Un errore isolato di solito dà disturbi passeggeri, ma ognuno reagisce in modo diverso."],
  ['Non esiste un rimedio che "annulla" il glutine', "Diffida di integratori o enzimi presentati come antidoto: non sostituiscono la dieta. Per i sintomi segui le indicazioni del tuo medico."],
  ['Ascolta il corpo', "Riposo, acqua a piccoli sorsi e pasti semplici aiutano molte persone nelle ore successive. Se di solito prendi un farmaco per questi sintomi, usa solo quello che ti ha indicato il medico."],
  ['Annota cosa è successo', "Cosa hai mangiato, dove, quando e quali disturbi hai avuto. Serve a te e allo specialista per capire se c'è una fonte che si ripete."],
  ['Risali alla causa', "Se è stato un prodotto, ricontrolla l'etichetta e segnalalo dalla sua scheda. Se è stato un locale, lascia una recensione: aiuti chi verrà dopo di te."],
];

export default function Sbaglio() {
  const { c } = useTheme(); const s = makeS(c);
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h1} accessibilityRole="header">Ho mangiato glutine per sbaglio</Text>
      <View style={s.urg} accessibilityRole="alert">
        <Text style={{ fontWeight: '600', color: '#fff' }}>Chiama subito il 112 se hai difficoltà a respirare, gonfiore di labbra, lingua o gola, svenimento o un malessere che peggiora in fretta.</Text>
        <Text style={{ color: '#fff' }}>Se hai anche un'allergia alimentare e un piano d'emergenza del medico, segui quello.</Text>
        <Pressable style={s.call} onPress={() => Linking.openURL('tel:112')} accessibilityRole="button"><Icon name="phone" color="#d7263d" /><Text style={{ color: '#d7263d', fontWeight: '600' }}>Chiama il 112</Text></Pressable>
      </View>
      {PASSI.map(([t, d], i) => (
        <View key={t} style={s.passo}>
          <Text style={s.n}>{i + 1}</Text>
          <View style={{ flex: 1, gap: 4 }}><Text style={{ fontWeight: '600' }}>{t}</Text><Text style={s.mut}>{d}</Text></View>
        </View>
      ))}
      <Pressable style={s.btn} onPress={() => router.push('/diario')}><Icon name="note" color={c.onDeep} /><Text style={s.btnT}>Annota nel diario</Text></Pressable>
      <Pressable style={s.btnO} onPress={() => router.push('/cronologia')}><Icon name="history" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>Rivedi gli ultimi prodotti scansionati</Text></Pressable>
      <Text style={s.mut}>Se i disturbi durano più di qualche giorno, sono più forti del solito o gli errori si ripetono, parlane con il tuo medico o con il centro che ti segue. Queste informazioni non sostituiscono il parere medico.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 20, gap: 14 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  urg: { backgroundColor: '#d7263d', borderRadius: 16, padding: 14, gap: 8 },
  call: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  passo: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  n: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, textAlign: 'center', lineHeight: 28, fontWeight: '600', color: c.deep },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.deep, borderRadius: 13, padding: 15 },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 13 },
});
