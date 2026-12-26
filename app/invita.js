// Invita: il tuo codice da condividere e il campo per usare il codice di chi ti ha invitato.
// Chi usa un codice riceve 7 giorni di Premium, chi ha invitato altri 7 (massimo 10 premi l'anno).
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, Share, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getReferral, redeemReferral } from '../src/api';
import { t } from '../src/i18n';

const ERR = {
  email: 'Prima collega la tua email in "Il tuo account": serve a evitare inviti falsi.',
  tardi: 'Il codice si può usare entro 30 giorni dalla creazione dell\'account.',
  usato: 'Hai già usato un codice invito, oppure questa email è già stata invitata.',
  codice: 'Codice non trovato: controlla di averlo scritto bene.',
  tuo: 'Questo è il tuo codice: condividilo con chi vuoi invitare.',
};

export default function Invita() {
  const { c } = useTheme(); const s = makeS(c);
  const [info, setInfo] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [needEmail, setNeedEmail] = useState(false);

  const load = () => getReferral().then(setInfo).catch(() => setMsg('Non riesco a caricare il tuo codice. Controlla la connessione.'));
  useEffect(() => { load(); }, []);

  const share = () => Share.share({
    message: t('Uso Celì per fare la spesa senza glutine: scansiona il codice a barre e ti dice se un prodotto è sicuro. Scaricala da https://celiapp.it e inserisci il mio codice {0} in Altro → Invita e ricevi Premium: avremo 7 giorni di Premium a testa.').replace('{0}', info.code),
  });

  const redeem = async () => {
    const v = code.trim().toUpperCase();
    if (v.length !== 6) { setMsg('Il codice ha 6 caratteri.'); return; }
    setBusy(true); setMsg(''); setNeedEmail(false);
    try {
      const r = await redeemReferral(v);
      if (r.ok) { setMsg('Fatto! Hai 7 giorni di Premium. Grazie di essere qui.'); setCode(''); load(); }
      else { setMsg(ERR[r.err] || 'Qualcosa non ha funzionato, riprova.'); setNeedEmail(r.err === 'email'); }
    } catch { setMsg('Qualcosa non ha funzionato, riprova.'); }
    setBusy(false);
  };

  if (!info && !msg) return <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}><ActivityIndicator /></View>;

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h1}>Invita e ricevi Premium</Text>
      <Text style={s.mut}>Per ogni persona che si iscrive con il tuo codice ricevete 7 giorni di Premium a testa. Fino a 10 inviti premiati all'anno.</Text>

      {info && (
        <View style={s.card}>
          <Text style={s.mut}>Il tuo codice</Text>
          <Text style={s.code} selectable accessibilityLabel={info.code.split('').join(' ')}>{info.code}</Text>
          <Pressable style={s.btn} onPress={share}><Text style={s.btnT}>Condividi il codice</Text></Pressable>
          <Text style={s.mut}>{`Persone invitate: ${info.invitati} · premi di quest'anno: ${info.premiati_anno}/10`}</Text>
        </View>
      )}

      {info && !info.usato && (
        <View style={s.card}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>Hai ricevuto un codice?</Text>
          <Text style={s.mut}>Serve un account con email collegata, creato da meno di 30 giorni.</Text>
          <Input value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Codice di 6 caratteri" autoCapitalize="characters" autoCorrect={false} maxLength={6} />
          {busy ? <ActivityIndicator /> : <Pressable style={s.btnO} onPress={redeem}><Text style={{ color: c.deep, fontWeight: '600' }}>Usa il codice</Text></Pressable>}
        </View>
      )}

      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      {needEmail && <Pressable onPress={() => router.push('/account')}><Text style={s.link}>Vai a "Il tuo account"</Text></Pressable>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 8 },
  code: { fontSize: 34, fontWeight: '800', letterSpacing: 6, color: c.deep, textAlign: 'center', paddingVertical: 4 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
  link: { color: c.deep, textAlign: 'center' },
});
