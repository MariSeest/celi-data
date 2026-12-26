// Menu della settimana: pranzo e cena per 7 giorni, dal ricettario o scritti a mano.
// "Alla lista della spesa" aggiunge gli ingredienti delle ricette scelte. Tutto sul telefono.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { addToList } from '../src/lists';
import { contaEvento } from '../src/api';

const K = 'menu_settimana';
export const GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
const PASTI = ['Pranzo', 'Cena'];
const leggi = async () => { try { return JSON.parse(await AsyncStorage.getItem(K)) || {}; } catch { return {}; } };
const scrivi = (m) => AsyncStorage.setItem(K, JSON.stringify(m));

// Mette la ricetta nel primo pasto libero da oggi in poi; restituisce "Giovedì, cena" o null se pieno
export async function aggiungiAlMenu(r) {
  const m = await leggi();
  const oggi = (new Date().getDay() + 6) % 7;
  for (let i = 0; i < 7; i++) {
    const g = GIORNI[(oggi + i) % 7];
    for (const p of PASTI) {
      const k = `${g}|${p}`;
      if (!m[k]) { m[k] = { titolo: r.title, ingredienti: r.ingredients || [] }; await scrivi(m); contaEvento('menu_settimana'); return `${g}, ${p.toLowerCase()}`; }
    }
  }
  return null;
}

export default function Settimana() {
  const { c } = useTheme(); const s = makeS(c);
  const [m, setM] = useState({});
  const [edit, setEdit] = useState(null);
  const [testo, setTesto] = useState('');
  const [msg, setMsg] = useState('');
  useFocusEffect(useCallback(() => { leggi().then(setM); }, []));
  const salva = async (nuovo) => { setM(nuovo); await scrivi(nuovo); };
  const conferma = async () => {
    const n = { ...m };
    if (testo.trim()) n[edit] = { titolo: testo.trim().slice(0, 80), ingredienti: [] }; else delete n[edit];
    await salva(n); setEdit(null); setTesto('');
  };
  const spesa = async () => {
    const tutti = [...new Set(Object.values(m).flatMap((x) => x.ingredienti || []))];
    for (const i of tutti) await addToList({ name: i });
    setMsg(tutti.length ? `${tutti.length} ingredienti aggiunti alla lista della spesa.` : 'Nessuna ricetta del ricettario nel menu: gli ingredienti dei piatti scritti a mano aggiungili tu.');
  };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.mut}>Tocca un pasto per scriverlo. Dalle ricette del ricettario usa "Al menu della settimana".</Text>
      {GIORNI.map((g) => (
        <View key={g} style={s.card}>
          <Text style={{ fontWeight: '600' }}>{g}</Text>
          {PASTI.map((p) => {
            const k = `${g}|${p}`;
            return edit === k ? (
              <View key={p} style={{ flexDirection: 'row', gap: 8 }}>
                <Input style={{ flex: 1 }} value={testo} onChangeText={setTesto} placeholder={`${p}: es. risotto ai funghi`} autoFocus onSubmitEditing={conferma} />
                <Pressable style={s.ok} onPress={conferma}><Text style={{ color: c.onDeep, fontWeight: '600' }}>OK</Text></Pressable>
              </View>
            ) : (
              <Pressable key={p} style={s.riga} onPress={() => { setEdit(k); setTesto(m[k]?.titolo || ''); }}>
                <Text style={[s.mut, { width: 64 }]}>{p}</Text>
                <Text style={{ flex: 1, color: m[k] ? c.ink : c.mut }}>{m[k]?.titolo || 'Aggiungi'}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Pressable style={s.btn} onPress={spesa}><Text style={s.btnT}>Ingredienti alla lista della spesa</Text></Pressable>
      <Pressable onPress={() => salva({})}><Text style={{ color: c.deep, textAlign: 'center' }}>Svuota il menu</Text></Pressable>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 4 },
  riga: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  ok: { minWidth: 52, borderRadius: 12, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
