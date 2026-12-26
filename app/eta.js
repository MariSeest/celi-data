// Data di nascita al primo accesso (vale per email, Google e Apple). Conserviamo solo l'anno.
// Sotto i 14 anni serve il consenso di un genitore: riceve una mail e conferma su celiapp.it/consenso.
import { useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { setBirthdate } from '../src/api';
import { useAccount } from '../src/account';

const ERR = {
  data: 'Controlla la data: giorno, mese e anno.',
  email_genitore: "Scrivi un'email valida del tuo genitore o tutore.",
  stessa_email: "Serve l'email di un adulto, diversa dalla tua.",
  login: 'Prima accedi con la tua email, Google o Apple.',
};

export default function Eta() {
  const { c } = useTheme(); const s = makeS(c);
  const { refresh } = useAccount();
  const [d, setD] = useState(''); const [m, setM] = useState(''); const [y, setY] = useState('');
  const [minor, setMinor] = useState(false);
  const [parent, setParent] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(null);

  const iso = () => {
    const dd = Number(d), mm = Number(m), yy = Number(y);
    const dt = new Date(Date.UTC(yy, mm - 1, dd));
    if (!yy || yy < 1900 || dt.getUTCDate() !== dd || dt.getUTCMonth() !== mm - 1 || dt > new Date()) return null;
    return `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  };
  const age = (date) => { const b = new Date(date), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };

  const send = async () => {
    const date = iso();
    if (!date) { setMsg(ERR.data); return; }
    if (age(date) < 14 && !minor) { setMinor(true); setMsg(''); return; }
    setBusy(true); setMsg('');
    try {
      const r = await setBirthdate(date, minor ? parent.trim() : null);
      if (!r.ok) setMsg(ERR[r.err] || 'Non riuscito, riprova.');
      else { await refresh(); setDone(r.adult ? 'adult' : 'pending'); }
    } catch { setMsg('Controlla la connessione e riprova.'); }
    setBusy(false);
  };

  if (done) return (
    <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
      <Text style={s.h}>{done === 'adult' ? 'Fatto ✓' : 'Mail inviata al tuo genitore'}</Text>
      <Text style={s.mut}>{done === 'adult' ? 'Ora puoi pubblicare recensioni, ricette e il tuo nickname.' : 'Quando conferma potrai pubblicare. Se non conferma entro 15 giorni la richiesta viene cancellata. Intanto lo scanner e le altre funzioni sono tutte disponibili.'}</Text>
      <Pressable style={s.btn} onPress={() => router.back()}><Text style={s.btnT}>Continua</Text></Pressable>
    </View>
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>La tua data di nascita</Text>
      <Text style={s.mut}>Serve una volta sola. Conserviamo solo l'anno e se hai almeno 14 anni: in Italia sotto i 14 anni per pubblicare contenuti serve il consenso di un genitore.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={d} onChangeText={(v) => setD(v.replace(/\D/g, ''))} placeholder="Giorno" keyboardType="number-pad" maxLength={2} accessibilityLabel="Giorno di nascita" />
        <Input style={{ flex: 1 }} value={m} onChangeText={(v) => setM(v.replace(/\D/g, ''))} placeholder="Mese" keyboardType="number-pad" maxLength={2} accessibilityLabel="Mese di nascita" />
        <Input style={{ flex: 1.4 }} value={y} onChangeText={(v) => { setY(v.replace(/\D/g, '')); setMinor(false); }} placeholder="Anno" keyboardType="number-pad" maxLength={4} accessibilityLabel="Anno di nascita" />
      </View>
      {minor && (
        <View style={s.card}>
          <Text style={{ fontWeight: '600' }}>Hai meno di 14 anni</Text>
          <Text>Scrivi l'email di un tuo genitore o tutore: gli mandiamo una mail per chiedere il consenso. Lo scanner e le altre funzioni puoi usarli subito.</Text>
          <Input value={parent} onChangeText={setParent} placeholder="Email del genitore o tutore" keyboardType="email-address" autoCapitalize="none" autoComplete="off" />
        </View>
      )}
      {!!msg && <Text style={{ color: c.deep, fontWeight: '600' }}>{msg}</Text>}
      {busy ? <ActivityIndicator /> : <Pressable style={s.btn} onPress={send}><Text style={s.btnT}>{minor ? 'Invia la richiesta al genitore' : 'Conferma'}</Text></Pressable>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  h: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 8 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
