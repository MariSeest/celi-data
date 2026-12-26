// Attivazione della modalità bambino (dalle Impostazioni, solo da adulto): per chi è e PIN per uscire.
// La modalità bambino è Premium: senza Premium si vede cosa fa e il tasto per scoprire Premium.
// Se Premium scade mentre è attiva, resta attiva finché l'adulto non esce col PIN: il bambino non resta mai bloccato.
// Colori fissi della modalità bambino (azzurro e indaco), anche col tema scuro.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { useBambino, KID } from '../src/bambino';
import { usePremium } from '../src/purchases';
import Peluche from '../src/components/Peluche';
import { MODES, ALLERGENS } from '../src/score';

const SCELTE = ['glutine', 'lattosio', ...Object.keys(ALLERGENS), 'vegano'];
const TASTI = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

export default function AttivaBambino() {
  const c = { deep: KID.indaco, onDeep: '#FFFFFF', ink: KID.ink, mut: KID.mut, line: KID.bordo, card: KID.card, soft: KID.indacoChiaro, bg: KID.sfondo };
  const s = makeS(c);
  const premium = usePremium();
  const { profiles } = useModes();
  const { attiva } = useBambino();
  const [chi, setChi] = useState(profiles.find((p) => p.child)?.id || 'nuovo');
  const [nome, setNome] = useState('');
  const [modes, setModes] = useState([]);
  const [passo, setPasso] = useState('chi');   // chi → pin → conferma
  const [pin, setPin] = useState('');
  const [pin1, setPin1] = useState('');

  const commuta = (m) => setModes((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));
  const premi = async (k) => {
    if (k === '⌫') return setPin((x) => x.slice(0, -1));
    if (!k) return;
    const n = (pin + k).slice(0, 4); setPin(n);
    if (n.length < 4) return;
    if (passo === 'pin') { setPin1(n); setPin(''); setPasso('conferma'); return; }
    if (n !== pin1) { setPin(''); setPin1(''); setPasso('pin'); Alert.alert('I PIN non coincidono', 'Scegli di nuovo il PIN.'); return; }
    const prof = profiles.find((p) => p.id === chi);
    await attiva({ nome: prof ? prof.name : nome.trim(), profiloId: prof ? prof.id : null, modes: prof ? [] : modes, tracce: 'attenzione' }, n);
    router.replace('/bambino');
  };

  if (passo !== 'chi') return (
    <View style={[s.wrap, { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }]}>
      <Peluche tipo="orso" size={84} />
      <Text style={s.h}>{passo === 'pin' ? 'Scegli un PIN di 4 cifre' : 'Scrivilo di nuovo'}</Text>
      <Text style={[s.mut, { textAlign: 'center' }]}>Serve all'adulto per uscire dalla modalità bambino. Non dirlo al bambino.</Text>
      <View style={{ flexDirection: 'row', gap: 16, marginVertical: 16 }}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[s.punto, i < pin.length && { backgroundColor: c.deep }]} />)}
      </View>
      <View style={s.tastiera}>
        {TASTI.map((k, i) => (
          <Pressable key={i} onPress={() => premi(k)} disabled={!k} style={({ pressed }) => [s.tasto, !k && { backgroundColor: 'transparent' }, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel={k === '⌫' ? 'Cancella' : k}>
            <Text style={{ fontSize: 26, fontWeight: '700', color: c.ink }}>{k}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const intro = (
    <View style={s.testa}>
      <View style={s.peluche}><Peluche tipo="coniglio" size={70} /><Peluche tipo="orso" size={104} /><Peluche tipo="elefante" size={76} /></View>
      <Text style={s.mut}>Tutta l'app diventa azzurra e semplice: il bambino scansiona qualsiasi cibo e vede una faccina contenta, media o triste, con i peluche a fargli compagnia. Acquisti, account, community, foto e link esterni spariscono. Per uscire serve il PIN.</Text>
    </View>
  );
  if (!premium) return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {intro}
      <View style={s.premium}>
        <Text style={s.h}>La modalità bambino è inclusa in Premium</Text>
        {['Scansione di qualsiasi cibo con le faccine', 'Le esigenze del suo profilo o della famiglia', 'Le sue scansioni da ricontrollare nella tua cronologia', 'PIN per uscire e niente funzioni da adulti'].map((x) => (
          <Text key={x} style={{ color: c.ink, fontSize: 15 }}>{`•  ${x}`}</Text>
        ))}
      </View>
      <Pressable onPress={() => router.push('/premium')} style={s.btn} accessibilityRole="button">
        <Text style={{ color: c.onDeep, fontWeight: '700', fontSize: 16 }}>Scopri Premium</Text>
      </Pressable>
    </ScrollView>
  );

  const pronto = chi !== 'nuovo' || nome.trim();
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {intro}
      <Text style={s.h}>Per chi è?</Text>
      {profiles.map((p) => (
        <Pressable key={p.id} onPress={() => setChi(p.id)} style={[s.riga, chi === p.id && s.on]} accessibilityRole="radio" accessibilityState={{ checked: chi === p.id }}>
          <Text style={{ fontWeight: '700', color: chi === p.id ? c.onDeep : c.ink }}>{p.name}</Text>
          <Text style={{ fontSize: 13, color: chi === p.id ? c.onDeep : c.mut }}>{p.modes.map((m) => MODES[m]).join(', ')}</Text>
        </Pressable>
      ))}
      <Pressable onPress={() => setChi('nuovo')} style={[s.riga, chi === 'nuovo' && s.on]} accessibilityRole="radio" accessibilityState={{ checked: chi === 'nuovo' }}>
        <Text style={{ fontWeight: '700', color: chi === 'nuovo' ? c.onDeep : c.ink }}>Un bambino non registrato</Text>
        <Text style={{ fontSize: 13, color: chi === 'nuovo' ? c.onDeep : c.mut }}>Scegli qui cosa non può mangiare</Text>
      </Pressable>
      {chi === 'nuovo' && (
        <View style={{ gap: 10 }}>
          <Input value={nome} onChangeText={(v) => setNome(v.slice(0, 30))} placeholder="Nome del bambino" maxLength={30} style={{ backgroundColor: c.card, color: c.ink, borderColor: c.line }} placeholderTextColor={c.mut} />
          <View style={s.chips}>
            {SCELTE.map((m) => (
              <Pressable key={m} onPress={() => commuta(m)} style={[s.chip, modes.includes(m) && s.on]} accessibilityRole="checkbox" accessibilityState={{ checked: modes.includes(m) }}>
                <Text style={{ fontWeight: '600', color: modes.includes(m) ? c.onDeep : c.ink }}>{MODES[m]}</Text>
              </Pressable>
            ))}
          </View>
          {!modes.length && <Text style={[s.mut, { fontSize: 13 }]}>Se non scegli niente vale la regola più prudente: tutte le esigenze della famiglia insieme.</Text>}
        </View>
      )}
      <Pressable onPress={() => pronto && setPasso('pin')} disabled={!pronto} style={[s.btn, !pronto && { opacity: 0.5 }]} accessibilityRole="button">
        <Text style={{ color: c.onDeep, fontWeight: '700', fontSize: 16 }}>Avanti: scegli il PIN</Text>
      </Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut, textAlign: 'center' },
  h: { fontSize: 20, fontWeight: '800', color: c.ink },
  testa: { alignItems: 'center', gap: 10 },
  peluche: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  premium: { backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 8, borderWidth: 2, borderColor: c.soft },
  riga: { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14, gap: 2, backgroundColor: c.card },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  punto: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: c.deep },
  tastiera: { flexDirection: 'row', flexWrap: 'wrap', width: 276, gap: 12, justifyContent: 'center' },
  tasto: { width: 80, height: 64, borderRadius: 18, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
});
