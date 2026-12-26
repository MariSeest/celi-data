// Segnala un locale mancante: l'utente propone un locale con opzioni senza glutine,
// la titolare lo controlla via email e, se va bene, compare sulla mappa per tutti.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, Linking, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { suggestVenue, getMySuggestions } from '../src/api';
import CommentGate from '../src/components/CommentGate';
import { locale } from '../src/i18n';
import { ensurePermission } from '../src/permissions';

const KINDS = [['ristorante', 'Ristorante'], ['pizzeria', 'Pizzeria'], ['bar', 'Bar'], ['gelateria', 'Gelateria'], ['pasticceria', 'Pasticceria'],
  ['panificio', 'Panificio'], ['hotel', 'Hotel'], ['negozio', 'Negozio'], ['altro', 'Altro']];
const STATO = { in_attesa: 'In verifica', approvato: 'Sulla mappa ✓', rifiutato: 'Non aggiunto' };
const inItalia = (p) => p && p.lat >= 35 && p.lat <= 48 && p.lng >= 6 && p.lng <= 19;

export default function SegnalaLocale() {
  const { c } = useTheme(); const s = makeS(c);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('');
  const [address, setAddress] = useState('');
  const [gf, setGf] = useState('');
  const [note, setNote] = useState('');
  const [pos, setPos] = useState(null);       // { lat, lng, how }
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [mine, setMine] = useState([]);

  const loadMine = () => getMySuggestions().then(setMine).catch(() => {});
  useEffect(() => { loadMine(); }, []);

  const qui = async () => {
    setBusy('pos'); setMsg('');
    try {
      const status = (await ensurePermission('location')) ? 'granted' : 'denied';
      if (status !== 'granted') { setMsg('Serve il permesso della posizione. Puoi anche scrivere l\'indirizzo e premere "Trova dall\'indirizzo".'); return; }
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const np = { lat: p.coords.latitude, lng: p.coords.longitude, how: 'qui' };
      if (!inItalia(np)) { setMsg('Per ora Celì raccoglie solo locali in Italia.'); return; }
      setPos(np);
    } catch { setMsg('Non riesco a trovare la tua posizione. Riprova o usa l\'indirizzo.'); }
    finally { setBusy(''); }
  };

  const daIndirizzo = async () => {
    if (address.trim().length < 5) { setMsg('Scrivi via, numero civico e città.'); return; }
    setBusy('pos'); setMsg('');
    try {
      const r = await Location.geocodeAsync(`${address.trim()}, Italia`);
      const np = r?.[0] ? { lat: r[0].latitude, lng: r[0].longitude, how: 'indirizzo' } : null;
      if (!inItalia(np)) { setMsg('Indirizzo non trovato in Italia: controlla e riprova, oppure usa la tua posizione se sei nel locale.'); return; }
      setPos(np);
    } catch { setMsg('Non riesco a trovare l\'indirizzo. Se sei nel locale, usa la tua posizione.'); }
    finally { setBusy(''); }
  };

  const invia = async () => {
    if (name.trim().length < 2) { setMsg('Scrivi il nome del locale.'); return; }
    if (!gf) { setMsg('Indica se è 100% senza glutine o se ha opzioni senza glutine.'); return; }
    if (!pos) { setMsg('Manca la posizione: usa la tua posizione o trova il locale dall\'indirizzo.'); return; }
    setBusy('send'); setMsg('');
    try {
      const st = await suggestVenue({ name, kind, address, gf, note, lat: pos.lat, lng: pos.lng });
      setName(''); setKind(''); setAddress(''); setGf(''); setNote(''); setPos(null);
      setMsg(st === 'approvato' ? 'Locale aggiunto alla mappa.' : 'Grazie! Controllo la segnalazione e, se è tutto a posto, il locale comparirà sulla mappa. Ti arriverà una notifica.');
      loadMine();
    } catch (e) {
      const m = String(e?.message || '');
      setMsg(m.includes('Troppe') ? 'Hai già segnalato 5 locali oggi: riprova domani.' : m.includes('contenuto_non_consentito') ? 'Il testo contiene parole non consentite dalle regole della community.' : m.includes('row-level') ? 'Per commentare devi essere loggato' : 'Non sono riuscita a inviarla: riprova.');
    } finally { setBusy(''); }
  };

  const chip = (val, label, cur, set) => (
    <Pressable key={val} onPress={() => set(cur === val ? '' : val)} style={[s.chip, cur === val && s.on]} accessibilityState={{ selected: cur === val }}>
      <Text style={cur === val ? { color: c.onDeep, fontWeight: '600' } : null}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Segnala un locale</Text>
      <Text style={s.mut}>Conosci un locale con opzioni senza glutine che non è nella lista? Segnalalo: lo controllo e lo aggiungo alla mappa per tutti.</Text>

      <Text style={s.label}>Nome del locale *</Text>
      <Input value={name} onChangeText={setName} placeholder="Es. Pizzeria Da Mario" maxLength={80} />

      <Text style={s.label}>Tipo</Text>
      <View style={s.chips}>{KINDS.map(([v, l]) => chip(v, l, kind, setKind))}</View>

      <Text style={s.label}>Senza glutine *</Text>
      <View style={s.chips}>
        {chip('only', '100% senza glutine', gf, setGf)}
        {chip('yes', 'Ha opzioni senza glutine', gf, setGf)}
      </View>

      <Text style={s.label}>Indirizzo</Text>
      <Input value={address} onChangeText={(v) => { setAddress(v); if (pos?.how === 'indirizzo') setPos(null); }} placeholder="Via, numero civico, città" maxLength={160} />

      <Text style={s.label}>Posizione *</Text>
      {busy === 'pos' ? <ActivityIndicator /> : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[s.btnO, { flex: 1 }]} onPress={qui}><Text style={s.btnOT}>Sono nel locale</Text></Pressable>
          <Pressable style={[s.btnO, { flex: 1 }]} onPress={daIndirizzo}><Text style={s.btnOT}>Trova dall'indirizzo</Text></Pressable>
        </View>
      )}
      {pos && (
        <View style={s.card}>
          <Text style={{ fontWeight: '600' }}>{pos.how === 'qui' ? 'Posizione presa dal tuo telefono ✓' : 'Posizione trovata dall\'indirizzo ✓'}</Text>
          <Pressable onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${pos.lat},${pos.lng}`)}>
            <Text style={s.link}>Controlla sulla mappa</Text>
          </Pressable>
        </View>
      )}

      <Text style={s.label}>Note</Text>
      <Input value={note} onChangeText={setNote} placeholder="Es. menù senza glutine separato, cucina dedicata (facoltativo)" multiline maxLength={300} style={{ minHeight: 70 }} />

      <CommentGate>{busy === 'send' ? <ActivityIndicator /> : <Pressable style={s.btn} onPress={invia}><Text style={s.btnT}>Invia la segnalazione</Text></Pressable>}</CommentGate>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      <Text style={[s.mut, { fontSize: 12 }]}>Segnala solo locali che esistono davvero. Il locale apparirà come "segnalato dalla community", non certificato.</Text>

      {mine.length > 0 && (
        <View style={{ gap: 6, marginTop: 8 }}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>Le tue segnalazioni</Text>
          {mine.map((m) => (
            <View key={m.id} style={s.row}>
              <Text style={{ flex: 1 }}>{m.name}</Text>
              <Text style={[s.mut, m.status === 'approvato' && { color: '#0b7a4b', fontWeight: '600' }]}>{STATO[m.status]}</Text>
              <Text style={[s.mut, { fontSize: 12 }]}>{new Date(m.created_at).toLocaleDateString(locale())}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  label: { fontWeight: '600', marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center', marginTop: 6 },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 12, alignItems: 'center' },
  btnOT: { color: c.deep, fontWeight: '600' },
  link: { color: c.deep, fontWeight: '600' },
});
