// Menu "Altro": tutte le funzioni secondarie e il tema.
import { ScrollView, View, Pressable, Switch, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../../src/theme';
import Text from '../../src/Text';
import { usePremium } from '../../src/purchases';
import { useEffect, useState } from 'react';
import { getVoice, setVoice } from '../../src/speech';

const ITEMS = [
  ['Profili famiglia', 'Chi è celiaco, chi intollerante al lattosio', '/famiglia', true],
  ['Lista della spesa', 'Controllata in automatico, condivisibile', '/spesa', false],
  ['Scansiona il menù', 'Al ristorante: piatti a rischio e cosa chiedere', '/menu', true],
  ['Card per il viaggio', '"Sono celiaco" in 11 lingue, anche offline', '/viaggio', false],
  ['Vieni a cena da me', 'Una guida da mandare a chi ti ospita', '/cena', false],
  ['Registro nazionale senza glutine', 'I prodotti erogabili del Ministero, con novità e rimossi', '/registro', false],
  ['Cosa cucino?', 'Dallo scontrino a ricette senza glutine o lattosio', '/cucina', false],
  ['Ricettario', 'Ricette della community, controllate per te', '/ricette', false],
  ['Diario alimentare', 'Cosa hai mangiato e come stai, per il medico', '/diario', true],
  ['I tuoi badge', 'Prodotti aggiunti, verificati, negozi segnalati', '/badge', false],
  ['Richiami', 'Avvisi sui prodotti che hai salvato', '/richiami', false],
  ['Proponi idee e segnala bug', 'Vota le funzioni e scrivici', '/feedback', false],
  ['Celì Premium', 'Offline, famiglia, menù, lista condivisa', '/premium', false],
  ['Privacy e dati', 'Cosa resta sul telefono, elimina i tuoi dati', '/privacy', false],
];

export default function Altro() {
  const { c, dark, toggle } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const [voice, setVoiceState] = useState(false);
  useEffect(() => { getVoice().then(setVoiceState); }, []);
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {ITEMS.map(([t, d, href, pro]) => (
        <Pressable key={href} style={s.row} onPress={() => router.push(href)}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', fontSize: 16 }}>{t}{pro && !premium ? '  · Premium' : ''}</Text>
            <Text style={s.mut}>{d}</Text>
          </View>
          <Text style={s.mut}>›</Text>
        </Pressable>
      ))}
      <View style={s.row}>
        <Text style={{ flex: 1, fontWeight: '700', fontSize: 16 }}>Tema scuro</Text>
        <Switch value={dark} onValueChange={toggle} trackColor={{ true: c.deep }} />
      </View>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', fontSize: 16 }}>Lettura vocale</Text>
          <Text style={s.mut}>Dopo la scansione l'app legge il risultato ad alta voce</Text>
        </View>
        <Switch value={voice} onValueChange={(v) => { setVoiceState(v); setVoice(v); }} trackColor={{ true: c.deep }} />
      </View>
      <Text style={[s.mut, { marginTop: 18, fontSize: 13 }]}>Celì non è affiliata né certificata dall'Associazione Italiana Celiachia (AIC). Spiga Barrata e Prontuario AIC sono indicati solo come informazioni presenti sull'etichetta o nelle fonti pubbliche. Le informazioni si basano sulle etichette e non sostituiscono il parere del medico.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line, minHeight: 64 },
  mut: { color: c.mut },
});
