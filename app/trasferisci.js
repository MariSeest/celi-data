// Passa profili famiglia e ingredienti da evitare a un altro telefono, senza account: un link o un codice
// che contiene i dati (non passano dal server). Chi lo riceve lo apre o lo incolla qui.
import { useEffect, useState } from 'react';
import { ScrollView, Pressable, Share, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { contaEvento } from '../src/api';

const PREF = 'CELI1:';
export const codifica = (o) => PREF + encodeURIComponent(JSON.stringify(o));
// Accetta il codice "CELI1:…", il link intero o il JSON già decodificato del link
export function decodifica(s) {
  const t = String(s || '').trim();
  let json = null;
  if (t.startsWith('{')) json = t;
  else {
    const i = t.indexOf(PREF);
    const raw = i >= 0 ? t.slice(i + PREF.length).split(/\s/)[0] : (t.match(/[?&]d=([^&\s]+)/) || [])[1];
    if (!raw) return null;
    try { json = decodeURIComponent(raw); } catch { return null; }
  }
  try {
    const o = JSON.parse(json);
    if (!Array.isArray(o.profiles) || !o.profiles.length || !o.profiles.every((p) => p && typeof p.name === 'string' && Array.isArray(p.modes))) return null;
    return {
      profiles: o.profiles.slice(0, 12).map((p, n) => ({ id: String(p.id || `${Date.now()}${n}`), name: p.name.slice(0, 40), modes: p.modes.filter((m) => typeof m === 'string').slice(0, 30), child: !!p.child })),
      avoid: Array.isArray(o.avoid) ? o.avoid.filter((x) => typeof x === 'string').slice(0, 200) : [],
    };
  } catch { return null; }
}

export default function Trasferisci() {
  const { c } = useTheme(); const s = makeS(c);
  const { d } = useLocalSearchParams();
  const { profiles, setProfiles } = useModes();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');

  const importa = (testo) => {
    const o = decodifica(testo);
    if (!o) return setMsg('Codice non valido: copialo per intero.');
    Alert.alert('Importare i profili?', `${o.profiles.map((p) => p.name).join(', ')}. Sostituiscono i profili di questo telefono.`, [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Importa', onPress: async () => { setProfiles(o.profiles); if (o.avoid.length) await AsyncStorage.setItem('avoid', JSON.stringify(o.avoid)); setMsg('Fatto: profili importati.'); } },
    ]);
  };
  useEffect(() => { if (d) importa(String(d)); }, [d]);

  const esporta = async () => {
    const avoid = JSON.parse((await AsyncStorage.getItem('avoid')) || '[]');
    const payload = { profiles: profiles.map(({ id, name, modes, child }) => ({ id, name, modes, child: !!child })), avoid };
    const link = Linking.createURL('trasferisci', { queryParams: { d: JSON.stringify(payload) } });
    contaEvento('trasferisci');
    Share.share({ message: `Profili Celì per il nuovo telefono. Apri questo link con Celì installata:\n${link}\n\nOppure incolla questo codice in Celì → Profili famiglia → Passa i profili:\n${codifica(payload)}` });
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Dal telefono vecchio</Text>
      <Text style={s.mut}>Manda a te stessa/o (per esempio su WhatsApp o per email) un link con i profili famiglia e gli ingredienti da evitare. I dati sono dentro il link: non passano dai nostri server.</Text>
      <Pressable style={s.btn} onPress={esporta}><Text style={s.btnT}>Manda i profili</Text></Pressable>
      <Text style={[s.mut, { fontSize: 12 }]}>Il link contiene anche i profili dei bambini: mandalo solo a te o a un familiare.</Text>

      <Text style={[s.h, { marginTop: 16 }]}>Sul telefono nuovo</Text>
      <Text style={s.mut}>Apri il link ricevuto, oppure incolla qui il codice che inizia con CELI1.</Text>
      <Input value={code} onChangeText={setCode} placeholder="CELI1:…" multiline style={{ minHeight: 90 }} autoCapitalize="none" />
      <Pressable style={s.btnO} onPress={() => importa(code)}><Text style={s.btnOT}>Importa</Text></Pressable>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      <Pressable onPress={() => router.push('/backup')}><Text style={s.link}>Preferisci un backup cifrato nel tuo account?</Text></Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  h: { fontSize: 18, fontWeight: '600' },
  mut: { color: c.mut },
  link: { color: c.deep, textDecorationLine: 'underline', textAlign: 'center' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 1.5, borderColor: c.deep, borderRadius: 14, padding: 14, alignItems: 'center' },
  btnOT: { color: c.deep, fontWeight: '600', fontSize: 16 },
});
