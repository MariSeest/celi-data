// Scansione del menù (Premium): segnala i piatti a rischio e cosa chiedere al cameriere.
// Modalità mensa: salvi la tua mensa aziendale, fotografi il menù del giorno e ritrovi i piatti risultati adatti le altre volte.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Input } from '../src/Text';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { takePhoto, readText, parseMenu } from '../src/ocr';
import { useModes } from '../src/mode';
import { usePremium } from '../src/purchases';
import { DisclaimerBanner } from '../src/components/Disclaimer';

const COL = { no: '#0b7a4b', forse: '#d9a900', si: '#d7263d' };
const LAB = { no: 'Probabilmente adatto', forse: 'Chiedi prima', si: 'Da evitare' };
const worst = (d, modes) => {
  const v = modes.map((m) => ({ glutine: d.gluten, lattosio: d.lactose, vegano: d.vegan }[m]));
  return v.includes('si') ? 'si' : v.includes('forse') ? 'forse' : 'no';
};

export default function Menu() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const premium = usePremium();
  const [st, setSt] = useState({});
  const [mensa, setMensa] = useState(null);     // { nome, storico: [{ giorno, piatti: [{ name, w }] }] }
  const [nomeMensa, setNomeMensa] = useState('');
  useEffect(() => { AsyncStorage.getItem('mensa').then((v) => setMensa(v ? JSON.parse(v) : null)).catch(() => {}); }, []);
  const salvaMensa = async (m) => { setMensa(m); if (m) await AsyncStorage.setItem('mensa', JSON.stringify(m)); else await AsyncStorage.removeItem('mensa'); };
  // Piatti della mensa risultati adatti almeno 2 volte (stesso nome), dal più frequente
  const ricorrenti = mensa ? Object.entries(mensa.storico.flatMap((g) => g.piatti.filter((p) => p.w === 'no').map((p) => p.name.toLowerCase()))
    .reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {})).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8) : [];

  const go = async () => {
    try {
      const uri = await takePhoto(); if (!uri) return;
      setSt({ busy: true });
      const dishes = parseMenu(await readText(uri));   // letto sul telefono, gratis
      setSt({ dishes });
      if (mensa) {   // menù del giorno della mensa: lo tengo per riconoscere i piatti che tornano (ultimi 60 giorni)
        const giorno = new Date().toISOString().slice(0, 10);
        const piatti = dishes.map((d) => ({ name: String(d.name).slice(0, 80), w: worst(d, modes) }));
        await salvaMensa({ ...mensa, storico: [{ giorno, piatti }, ...mensa.storico.filter((g) => g.giorno !== giorno)].slice(0, 60) });
      }
    } catch { setSt({ err: true }); }
  };

  if (!premium) return (
    <View style={[s.wrap, { backgroundColor: c.bg, flex: 1 }]}>
      <Text style={s.h1}>Scansiona il menù</Text>
      <Text>Fotografa il menù del ristorante: Celì ti indica i piatti da evitare e le domande da fare al cameriere.</Text>
      <Pressable style={s.btn} onPress={() => router.push('/premium')}><Text style={s.btnT}>Disponibile con Premium</Text></Pressable>
    </View>
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h1}>{mensa ? `Mensa: ${mensa.nome}` : 'Scansiona il menù'}</Text>
      <DisclaimerBanner />
      <Pressable style={s.btn} onPress={go}><Text style={s.btnT}>{mensa ? 'Fotografa il menù di oggi' : 'Fotografa il menù'}</Text></Pressable>
      {mensa ? (
        <View style={s.box}>
          {ricorrenti.length ? (
            <>
              <Text style={{ fontWeight: '700' }}>Piatti della tua mensa risultati adatti più volte</Text>
              {ricorrenti.map(([n, k]) => <Text key={n}>{`• ${n} (${k} volte)`}</Text>)}
              <Text style={[s.mut, { fontSize: 13 }]}>Le ricette della mensa possono cambiare: chiedi sempre al personale.</Text>
            </>
          ) : <Text style={s.mut}>Fotografa il menù ogni giorno: qui troverai i piatti che risultano adatti più spesso.</Text>}
          <Text onPress={() => salvaMensa(null)} style={{ color: c.deep, fontWeight: '600', fontSize: 13 }} accessibilityRole="button">Non è più la mia mensa</Text>
        </View>
      ) : (
        <View style={s.box}>
          <Text style={{ fontWeight: '700' }}>Mangi in una mensa aziendale o scolastica?</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input style={{ flex: 1 }} value={nomeMensa} onChangeText={setNomeMensa} placeholder="Nome della mensa" maxLength={60} />
            <Pressable onPress={() => nomeMensa.trim() && salvaMensa({ nome: nomeMensa.trim(), storico: [] })} style={s.small} accessibilityRole="button"><Text style={{ color: c.onDeep, fontWeight: '700' }}>Salva</Text></Pressable>
          </View>
        </View>
      )}
      {st.busy && <ActivityIndicator size="large" color={c.deep} />}
      {st.err && <Text style={s.mut}>Non sono riuscito a leggere il menù. Riprova con più luce.</Text>}
      {st.dishes?.map((d, i) => {
        const w = worst(d, modes);
        return (
          <View key={i} style={s.dish}>
            <View style={[s.dot, { backgroundColor: COL[w] }]} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: '600' }}>{d.name}</Text>
              <Text style={{ color: COL[w], fontWeight: '600' }}>{LAB[w]}</Text>
              {!!d.why && <Text style={s.mut}>{d.why}</Text>}
              {!!d.ask && <Text>Chiedi: "{d.ask}"</Text>}
            </View>
          </View>
        );
      })}
      {st.dishes && <Text style={s.mut}>È una stima basata sui nomi dei piatti: conferma sempre con il personale del locale.</Text>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 20, gap: 14 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 16, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 17 },
  dish: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  dot: { width: 14, height: 14, borderRadius: 7, marginTop: 4 },
  box: { backgroundColor: c.soft, borderRadius: 18, padding: 14, gap: 6 },
  small: { backgroundColor: c.deep, borderRadius: 13, paddingHorizontal: 16, justifyContent: 'center' },
});
