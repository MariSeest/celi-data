// Account: collega email, Google o Apple all'account anonimo (non si perde niente cambiando telefono) o entra in un account esistente.
// Serve anche per pubblicare recensioni, ricette e nickname.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useAccount } from '../src/account';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { supabase, assicuraSessione, segnaUscitaVoluta } from '../src/api';
import { switchPurchasesUser } from '../src/purchases';

const okEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
const REDIRECT = Linking.createURL('auth-callback');
// Legge token o codice dall'indirizzo di ritorno (dopo ? oppure #)
const params = (url) => Object.fromEntries(url.split(/[?#]/).slice(1).flatMap((q) => [...new URLSearchParams(q)]));

// Accesso con Google o Apple nel browser del telefono. Con link=true collega il fornitore all'account attuale (i dati restano).
async function oauth(provider, link) {
  const opts = { redirectTo: REDIRECT, skipBrowserRedirect: true };
  const { data, error } = link ? await supabase.auth.linkIdentity({ provider, options: opts }) : await supabase.auth.signInWithOAuth({ provider, options: opts });
  if (error) throw error;
  const res = await WebBrowser.openAuthSessionAsync(data.url, REDIRECT);
  if (res.type !== 'success') return { cancelled: true };
  const q = params(res.url);
  if (q.error_code || q.error) return { error: q.error_code || q.error };
  if (q.code) { const r = await supabase.auth.exchangeCodeForSession(q.code); if (r.error) throw r.error; }
  else if (q.access_token) { const r = await supabase.auth.setSession({ access_token: q.access_token, refresh_token: q.refresh_token }); if (r.error) throw r.error; }
  return { ok: true };
}

export default function Account() {
  const { c } = useTheme(); const s = makeS(c);
  const { refresh } = useAccount();
  const [user, setUser] = useState(null);
  // dalla prima pagina si arriva già nella scelta giusta: ?modo=entra (ho già un account) o ?modo=salva (crea account)
  const { modo, email: emailPre } = useLocalSearchParams();   // emailPre: dal codice tester, l'email è già quella giusta
  const [mode, setMode] = useState(modo === 'entra' || modo === 'salva' ? modo : null);     // 'salva' | 'entra'
  const [email, setEmail] = useState(emailPre ? String(emailPre).toLowerCase() : '');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // false = nessun account raggiungibile: invece della rotella infinita si mostra cosa fare
  const load = () => assicuraSessione().then((u) => setUser(u || false)).catch(() => setUser(false));
  // Dopo l'accesso: se manca la data di nascita la chiediamo subito
  const afterLogin = async (prevId) => {
    const { data } = await supabase.auth.getUser();
    if (data.user && data.user.id !== prevId) await switchPurchasesUser(data.user.id);
    await refresh(); load();
    const { data: st } = await supabase.rpc('my_status');
    if (st && !st.birth_year) router.push('/eta');
  };

  const social = async (provider) => {
    setBusy(true); setMsg('');
    const prev = user?.id;
    try {
      let r = await oauth(provider, anon);
      if (r.error === 'identity_already_exists') {
        // Questo account Google/Apple è già collegato a un altro account Celì: entriamo in quello
        r = await oauth(provider, false);
      }
      if (r.ok) { setMsg(anon ? 'Fatto! I tuoi dati ora sono legati al tuo account.' : 'Accesso effettuato.'); await afterLogin(prev); }
      else if (r.error) setMsg('Accesso non riuscito. Riprova o usa la tua email.');
    } catch { setMsg('Accesso non riuscito. Controlla la connessione e riprova.'); }
    setBusy(false);
  };
  useEffect(() => { load(); }, []);
  const reset = () => { setMode(null); setSent(false); setCode(''); setMsg(''); };

  const sendCode = async () => {
    if (!okEmail(email)) { setMsg('Scrivi un indirizzo email valido.'); return; }
    setBusy(true); setMsg('');
    const e = email.trim().toLowerCase();
    const { error } = mode === 'salva'
      ? await supabase.auth.updateUser({ email: e })                                // stesso account, ora con email
      : await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: false } });
    // Email del codice tester già usata da un account: si entra con quello invece di crearne uno nuovo
    if (error && emailPre && mode === 'salva') {
      const r = await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: false } });
      if (!r.error) { setBusy(false); setMode('entra'); setSent(true); return; }
    }
    setBusy(false);
    if (error) setMsg(mode === 'entra' ? 'Nessun account con questa email, o troppi tentativi: riprova tra qualche minuto.' : 'Non riesco a inviare il codice: forse l\'email è già usata da un altro account. Prova "Ho già un account".');
    else setSent(true);
  };

  const verify = async () => {
    setBusy(true); setMsg('');
    const e = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.verifyOtp({ email: e, token: code.trim(), type: mode === 'salva' ? 'email_change' : 'email' });
    setBusy(false);
    if (error) { setMsg('Codice sbagliato o scaduto. Controlla la mail o richiedine uno nuovo.'); return; }
    setMsg(mode === 'salva' ? 'Fatto! I tuoi dati ora sono legati a questa email.' : 'Bentornata/o! Abbiamo recuperato i tuoi dati.');
    setSent(false); setMode(null);
    await afterLogin(mode === 'entra' ? null : data.user?.id);
    if (emailPre) setTimeout(() => router.back(), 600);   // dal primo avvio con codice tester: si torna alla pagina di benvenuto, che porta a Premium
  };

  const logout = async () => {
    setBusy(true);
    segnaUscitaVoluta();
    await supabase.auth.signOut();
    const { data } = await supabase.auth.signInAnonymously();
    if (data?.user) await switchPurchasesUser(data.user.id);
    setBusy(false); setMsg('Sei uscita/o. Puoi rientrare quando vuoi con la tua email.'); load();
  };

  if (user === null) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (user === false && !mode) return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.card}>
        <Text style={{ fontWeight: '600', fontSize: 17 }}>Non riesco a collegarmi al tuo account</Text>
        <Text style={s.mut}>Controlla la connessione e riprova. Se hai già un account, puoi entrare con la tua email.</Text>
      </View>
      <Pressable style={s.btn} onPress={() => { setUser(null); load(); }}><Text style={s.btnT}>Riprova</Text></Pressable>
      <Pressable style={s.btnO} onPress={() => { reset(); setMode('entra'); }}><Text style={{ color: c.deep, fontWeight: '600' }}>Ho già un account</Text></Pressable>
    </ScrollView>
  );
  const anon = user.is_anonymous || !user.email;

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {anon ? (
        <View style={s.card}>
          <Text style={{ fontWeight: '600', fontSize: 17 }}>Il tuo account è solo su questo telefono</Text>
          <Text style={s.mut}>Se cambi o perdi il telefono perdi prodotti salvati, badge, premi e Premium. Collega un'email: ti mandiamo un codice, niente password.</Text>
        </View>
      ) : (
        <View style={s.card}>
          <Text style={{ fontWeight: '600', fontSize: 17 }}>Account collegato ✓</Text>
          <Text>{user.email}</Text>
          <Text style={s.mut}>Su un nuovo telefono scegli "Ho già un account" e usa questa email.</Text>
          <Pressable onPress={() => router.push('/eta')}><Text style={{ color: c.deep }}>Data di nascita e consenso</Text></Pressable>
        </View>
      )}

      {!mode && anon && (
        <>
          <Pressable style={s.btn} onPress={() => { reset(); setMode('salva'); }}><Text style={s.btnT}>Collega la mia email</Text></Pressable>
          <Pressable style={s.btnO} onPress={() => { reset(); setMode('entra'); }}><Text style={{ color: c.deep, fontWeight: '600' }}>Ho già un account</Text></Pressable>
          <Text style={[s.mut, { textAlign: 'center' }]}>oppure</Text>
          <Pressable style={s.social} onPress={() => social('google')} accessibilityRole="button"><Text style={{ fontWeight: '600' }}>G  Continua con Google</Text></Pressable>
          {Platform.OS === 'ios' && (
            <Pressable style={[s.social, { backgroundColor: '#000', borderColor: '#000' }]} onPress={() => social('apple')} accessibilityRole="button"><Text style={{ color: '#fff', fontWeight: '600' }}>  Continua con Apple</Text></Pressable>
          )}
          <Text style={[s.mut, { fontSize: 12, textAlign: 'center' }]}>Da Google e Apple riceviamo solo email e identificativo dell'account. Facebook non è supportato.</Text>
        </>
      )}
      {!mode && !anon && (
        <Pressable style={s.btnO} onPress={logout}><Text style={{ color: c.deep, fontWeight: '600' }}>Esci da questo account</Text></Pressable>
      )}

      {mode && (
        <View style={{ gap: 10 }}>
          <Text style={{ fontWeight: '600' }}>{mode === 'salva' ? 'Collega la tua email' : 'Entra con la tua email'}</Text>
          {mode === 'entra' && <Text style={s.mut}>I dati di questo telefono non collegati a un'email verranno sostituiti da quelli del tuo account.</Text>}
          <Input value={email} onChangeText={setEmail} placeholder="La tua email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" editable={!sent && !emailPre} />
          {!!emailPre && !sent && <Text style={s.mut}>È l'email a cui è associato il tuo codice tester. Ti mandiamo un codice di conferma.</Text>}
          {sent && <Input value={code} onChangeText={setCode} placeholder="Codice di 6 cifre ricevuto via email" keyboardType="number-pad" maxLength={8} />}
          {busy ? <ActivityIndicator /> : (
            <Pressable style={s.btn} onPress={sent ? verify : sendCode}><Text style={s.btnT}>{sent ? 'Conferma il codice' : 'Inviami il codice'}</Text></Pressable>
          )}
          {sent && <Pressable onPress={sendCode}><Text style={s.link}>Non è arrivato? Invia di nuovo</Text></Pressable>}
          <Pressable onPress={reset}><Text style={s.link}>Annulla</Text></Pressable>
        </View>
      )}
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      <View style={{ gap: 6, marginTop: 8 }}>
        <Text style={{ fontWeight: '600' }}>Abbonamento Premium</Text>
        <Text style={s.mut}>Pagamenti, rinnovi e disdette sono gestiti dallo store. Eliminare l'account non disdice l'abbonamento.</Text>
        <Pressable onPress={() => Linking.openURL(Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions?package=it.celiapp.app')} accessibilityRole="link">
          <Text style={s.link}>Gestisci o disdici l'abbonamento</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
  social: { borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, borderRadius: 14, padding: 14, alignItems: 'center' },
  link: { color: c.deep, textAlign: 'center' },
});
