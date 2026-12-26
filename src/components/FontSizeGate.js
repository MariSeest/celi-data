// Prima apertura dell'app: si sceglie la grandezza del testo, prima dell'avvertenza (che va letta bene).
// Compare una volta sola. Chi ha già usato l'app non la vede: si cambia sempre da Altro → Accessibilità.
// La scelta si applica subito, così il testo della schermata cresce mentre scegli.
import { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Modal, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme';
import Text from '../Text';
import { DISCLAIMER_KEY } from './Disclaimer';

const KEY = 'dimensione_testo_scelta';
const OPZIONI = [[0, 'Normale', 'Il testo com\'è di solito'], [1, 'Grande', 'Più facile da leggere'], [2, 'Molto grande', 'Il più grande, per chi vede poco']];

export default function FontSizeGate({ children }) {
  const { c, big, xl, setTextSize } = useTheme(); const s = makeS(c);
  const [stato, setStato] = useState('carico');   // carico | scegli | guida | fatto
  useEffect(() => {
    (async () => {
      try {
        const [fatto, accettato] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(DISCLAIMER_KEY)]);
        if (fatto) return setStato('fatto');
        if (accettato) { await AsyncStorage.setItem(KEY, '1').catch(() => {}); return setStato('fatto'); }   // chi usa già l'app non lo vede
        setStato('scegli');
      } catch { setStato('fatto'); }
    })();
  }, []);
  const livello = xl ? 2 : big ? 1 : 0;
  const continua = () => setStato('guida');
  const capito = async () => { await AsyncStorage.setItem(KEY, '1').catch(() => {}); setStato('fatto'); };
  if (stato === 'carico') return null;
  if (stato === 'fatto') return children;
  if (stato === 'guida') {
    // Seconda schermata: dove cambiare la scelta in seguito
    const passi = [['Apri "Altro"', 'L\'ultima voce del menù in basso, a destra'], ['Tocca "Tu e la famiglia"', 'poi scegli "Accessibilità"'], ['Cambia la grandezza', '"Caratteri grandi" o "Caratteri molto grandi". Qui trovi anche alto contrasto e carattere ad alta leggibilità']];
    return (
      <Modal visible animationType="fade" onRequestClose={() => {}}>
        <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
          <Text style={s.h1} accessibilityRole="header">Puoi cambiarlo quando vuoi</Text>
          <Text style={s.lead}>Se il testo non va bene, ecco dove cambiarlo:</Text>
          {passi.map(([t, d], i) => (
            <View key={i} style={s.passo}>
              <View style={s.num}><Text style={s.numT}>{i + 1}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.nome}>{t}</Text>
                <Text style={s.desc}>{d}</Text>
              </View>
            </View>
          ))}
          <Pressable style={s.btn} onPress={capito} accessibilityRole="button"><Text style={s.btnT}>Ho capito</Text></Pressable>
        </ScrollView>
      </Modal>
    );
  }
  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
        <Text style={s.h1} accessibilityRole="header">Quanto grande vuoi il testo?</Text>
        <Text style={s.lead}>Scegli la grandezza che leggi meglio. Il testo cambia subito.</Text>
        {OPZIONI.map(([n, nome, desc]) => (
          <Pressable key={n} onPress={() => setTextSize(n)} style={[s.card, livello === n && s.cardOn]} accessibilityRole="radio" accessibilityState={{ checked: livello === n }} accessibilityLabel={`${nome}. ${desc}`}>
            <View style={[s.dot, livello === n && s.dotOn]}>{livello === n && <View style={s.dotIn} />}</View>
            <View style={{ flex: 1 }}>
              <Text style={s.nome}>{nome}</Text>
              <Text style={s.desc}>{desc}</Text>
            </View>
          </Pressable>
        ))}
        {/* Esempio: cambia insieme alla scelta, perché il testo dell'app si ingrandisce subito */}
        <View style={s.esempio} accessibilityLabel={`Esempio con testo ${OPZIONI[livello][1].toLowerCase()}`}>
          <Text style={s.esTit}>Esempio · {OPZIONI[livello][1]}</Text>
          <Text style={s.esNome}>Riso Carnaroli</Text>
          <View style={s.esBadge}><Text style={s.esBadgeT}>Puoi mangiarlo</Text></View>
          <Text style={s.esTesto}>Ingredienti: riso. Nessun glutine negli ingredienti. Controlla sempre l'etichetta.</Text>
        </View>
        <Pressable style={s.btn} onPress={continua} accessibilityRole="button"><Text style={s.btnT}>Continua</Text></Pressable>
      </ScrollView>
    </Modal>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 24, paddingTop: 64, paddingBottom: 40, gap: 14 },
  h1: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  lead: { fontSize: 16, color: c.mut },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.card },
  cardOn: { borderColor: c.deep },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  dotOn: { borderColor: c.deep },
  dotIn: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.deep },
  esempio: { backgroundColor: c.soft, borderRadius: 16, padding: 16, gap: 8 },
  esTit: { fontSize: 12, fontWeight: '700', color: c.mut },
  esNome: { fontSize: 20, fontWeight: '800' },
  esBadge: { alignSelf: 'flex-start', backgroundColor: '#1f9d55', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  esBadgeT: { color: '#fff', fontWeight: '700', fontSize: 14 },
  esTesto: { fontSize: 15, lineHeight: 22 },
  nome: { fontSize: 18, fontWeight: '700' },
  desc: { fontSize: 14, color: c.mut, marginTop: 2 },
  passo: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  num: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  numT: { color: c.onDeep, fontWeight: '800', fontSize: 15 },
  btn: { backgroundColor: c.deep, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 6 },
  btnT: { color: c.onDeep, fontWeight: '700', fontSize: 17 },
});
