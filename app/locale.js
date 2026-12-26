// Scheda di un locale: recensioni della community (contaminazione, personale preparato) e indicazioni.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Linking, Platform, StyleSheet, Image, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getVenueReviews, addVenueReview, getVenueProblemi, getVenuePhotos, uploadVenuePhoto, getVenueFonte, getVerificheLocale, verificaLocale } from '../src/api';
import { takePhoto } from '../src/ocr';
import { locale } from '../src/i18n';
import ReportLink from '../src/components/ReportLink';
import SegnalaAltro from '../src/components/SegnalaAltro';
import CommentGate from '../src/components/CommentGate';
import { useHidden, visible } from '../src/hidden';
import { isOpenNow, hoursText, cuisineList, cuisineLabel } from '../src/hours';
import Icon from '../src/components/Icon';
import { getLocaliPreferiti, toggleLocalePreferito } from '../src/store';

// Locali del network AIC e locali da elenchi esterni: avviso, cosa controllare sul posto e verifica di chi ci va
const CONTROLLA = [
  'All\'ingresso c\'è l\'adesivo o la vetrofania AIC "Alimentazione Fuori Casa" dell\'anno in corso?',
  'In cassa o al personale: "Siete registrati AIC? Avete un menu senza glutine e una zona separata per prepararlo?"',
  'Il personale sa spiegarti come evita la contaminazione (pentole, forno, olio di frittura separati)?',
];
function AvvisoFonte({ v }) {
  const { c } = useTheme();
  const [fonte, setFonte] = useState(null);
  const [ver, setVer] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    getVenueFonte(v.key).then(setFonte).catch(() => {});
    getVerificheLocale(v.key).then(setVer).catch(() => {});
  }, [v.key]);
  const vota = async (esito) => {
    setMsg('');
    try {
      const r = await verificaLocale(v.key, esito);
      if (!r?.ok) { setMsg(r?.err === 'account' ? 'Serve l\'account per lasciare la verifica.' : 'Non riesco a salvare, riprova.'); return; }
      setVer(await getVerificheLocale(v.key)); setMsg('Grazie: la tua verifica aiuta chi ci va dopo di te.');
    } catch { setMsg('Non riesco a salvare, riprova.'); }
  };
  const aic = v.source === 'AIC';
  const colore = aic ? '#0b7a4b' : '#b26a00';
  return (
    <View style={{ borderLeftWidth: 3, borderColor: colore, backgroundColor: c.card, borderRadius: 12, padding: 12, gap: 6 }}>
      <Text style={{ fontWeight: '600', color: colore }}>{aic ? 'Network AFC – AIC' : 'Da fonti esterne · non verificato'}</Text>
      {aic ? (
        <Text style={{ color: c.mut, fontSize: 13 }}>AIC ha annunciato pubblicamente questo locale come aderente al network Alimentazione Fuori Casa. L'inserimento è temporaneo: l'adesione ad AIC va rinnovata, e se il locale non la rinnova potrebbe non farne più parte anche se qui compare ancora. Celì non è affiliata ad AIC.</Text>
      ) : (
        <Text style={{ color: c.mut, fontSize: 13 }}>{`Questo locale viene da un elenco pubblicato da altri${fonte?.fonte_nome ? ` (${fonte.fonte_nome})` : ''}, non da un elenco ufficiale. Celì non l'ha verificato.${fonte?.aic_dichiarato ? ' La fonte lo indica come aderente AIC, ma l\'adesione non risulta da AIC e potrebbe non essere più valida.' : ''}`}</Text>
      )}
      <Text style={{ fontWeight: '600', marginTop: 4 }}>Quando ci vai, controlla:</Text>
      {CONTROLLA.map((t) => <Text key={t} style={{ fontSize: 14 }}>{'•  '}{t}</Text>)}
      <Text style={{ color: c.mut, fontSize: 13 }}>Se le risposte non ti convincono, non mangiare lì: nessun elenco sostituisce quello che vedi sul posto.</Text>
      {!!fonte?.fonte_url && <Pressable onPress={() => Linking.openURL(fonte.fonte_url)} accessibilityRole="link"><Text style={{ color: c.deep, fontSize: 13, fontWeight: '600' }}>Apri la fonte</Text></Pressable>}
      <Text style={{ fontWeight: '600', marginTop: 6 }}>Ci sei stato? Com'era?</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {[['confermato', 'Adesivo AIC visto o confermato in cassa'], ['non_aic', 'Non risulta registrato AIC']].map(([k, l]) => (
          <Pressable key={k} onPress={() => vota(k)} accessibilityRole="button" accessibilityState={{ selected: ver?.mia === k }}
            style={{ borderWidth: 1.5, borderColor: ver?.mia === k ? c.deep : c.line, backgroundColor: ver?.mia === k ? c.deep : 'transparent', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
            <Text style={{ color: ver?.mia === k ? c.onDeep : c.ink, fontWeight: '600', fontSize: 13 }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {ver && (ver.confermato > 0 || ver.non_aic > 0) && (
        <Text style={{ fontSize: 13, fontWeight: '600', color: ver.non_aic > ver.confermato ? '#d7263d' : c.ink }}>
          {`Negli ultimi 18 mesi: ${ver.confermato} ${ver.confermato === 1 ? 'persona ha' : 'persone hanno'} confermato, ${ver.non_aic} ${ver.non_aic === 1 ? 'dice' : 'dicono'} che non risulta AIC.`}
        </Text>
      )}
      {!!msg && <Text style={{ fontSize: 13, color: c.mut }}>{msg}</Text>}
    </View>
  );
}

// Foto dei piatti: si vedono dopo l'approvazione della titolare
function FotoPiatti({ v }) {
  const { c } = useTheme();
  const [foto, setFoto] = useState([]);
  const [piatto, setPiatto] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { getVenuePhotos(v.key).then(setFoto).catch(() => {}); }, [v.key]);
  const invia = async () => {
    setMsg('');
    try {
      const uri = await takePhoto(); if (!uri) return;
      setBusy(true);
      await uploadVenuePhoto({ key: v.key, locale: v.name, piatto, uri });
      setPiatto(''); setMsg('Grazie! La foto compare dopo un controllo, di solito entro un giorno.');
    } catch (e) { setMsg(e?.code === 'account' ? 'Per inviare foto serve un account con email: collegalo da Altro → Il tuo account.' : 'Non riuscito, riprova.'); }
    setBusy(false);
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontWeight: '600', fontSize: 17 }}>Piatti senza glutine</Text>
      {foto.length > 0 ? (
        <ScrollView keyboardDismissMode="on-drag" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {foto.map((f) => (
            <View key={f.id} style={{ width: 150, gap: 4 }}>
              <Image source={{ uri: f.url }} style={{ width: 150, height: 150, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }} accessibilityLabel={f.piatto || 'Foto di un piatto'} />
              {!!f.piatto && <Text style={{ fontSize: 13 }} numberOfLines={2}>{f.piatto}</Text>}
              <SegnalaAltro tipo="foto_piatto" rif={f.id} />
            </View>
          ))}
        </ScrollView>
      ) : <Text style={{ color: c.mut }}>Ancora nessuna foto. Sei qui? Fotografa il tuo piatto.</Text>}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={piatto} onChangeText={setPiatto} placeholder="Che piatto è? (facoltativo)" maxLength={80} />
        <Pressable onPress={invia} disabled={busy} style={{ borderWidth: 1.5, borderColor: c.deep, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="camera" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>{busy ? 'Invio…' : 'Foto'}</Text>
        </Pressable>
      </View>
      {!!msg && <Text style={{ color: c.mut }}>{msg}</Text>}
    </View>
  );
}

export default function Locale() {
  const { c } = useTheme(); const s = makeS(c);
  const v = useLocalSearchParams();   // key, name, kind, address, lat, lng, gf
  const { hidden } = useHidden();
  const [all, setList] = useState([]);
  const list = visible(all, hidden);
  const [rating, setRating] = useState(0);
  const [staff, setStaff] = useState(null);
  const [bad, setBad] = useState(false);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [problemi, setProblemi] = useState(0);
  const [pref, setPref] = useState(false);
  useEffect(() => { getLocaliPreferiti().then((l) => setPref(l.some((x) => x.key === v.key))); }, [v.key]);

  const load = () => {
    getVenueReviews(v.key).then(setList).catch(() => {});
    getVenueProblemi(v.key).then(setProblemi).catch(() => {});
  };
  useEffect(() => { load(); }, [v.key]);

  // Indicazioni: l'utente sceglie l'app di navigazione. Si manda solo la posizione del locale (dato pubblico).
  const openMaps = () => {
    const ok = Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng)) && !(Number(v.lat) === 0 && Number(v.lng) === 0);
    const dest = ok ? `${Number(v.lat)},${Number(v.lng)}` : encodeURIComponent([v.name, v.address].filter(Boolean).join(', '));
    const apri = (url) => Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${dest}`));
    const google = { text: 'Google Maps', onPress: () => apri(`https://www.google.com/maps/dir/?api=1&destination=${dest}`) };
    const waze = { text: 'Waze', onPress: () => apri(ok ? `https://waze.com/ul?ll=${dest}&navigate=yes` : `https://waze.com/ul?q=${dest}&navigate=yes`) };
    const apple = { text: 'Mappe di Apple', onPress: () => apri(`https://maps.apple.com/?daddr=${dest}${ok ? `&q=${encodeURIComponent(v.name || '')}` : ''}`) };
    const annulla = { text: 'Annulla', style: 'cancel' };
    Alert.alert('Indicazioni', 'Con quale app vuoi arrivare al locale?', Platform.OS === 'ios' ? [apple, google, waze, annulla] : [annulla, waze, google]);
  };
  const send = async () => {
    if (!rating) { setMsg('Scegli da 1 a 5 stelle.'); return; }
    try { await addVenueReview({ key: v.key, rating, staff, bad, text }); setMsg('Grazie! La tua recensione aiuta tutti.'); setText(''); load(); }
    catch (e) { setMsg(e?.code ? e.message : `Non sono riuscita a salvarla: riprova. (${e?.message || 'errore sconosciuto'})`); }
  };

  const n = list.length;
  const avg = n ? (list.reduce((a, r) => a + r.rating, 0) / n).toFixed(1) : null;
  const aware = list.filter((r) => r.staff_aware === true).length;
  const sick = list.filter((r) => r.felt_bad).length;
  const yesNo = (val, label) => (
    <Pressable onPress={() => setStaff(staff === val ? null : val)} style={[s.chip, staff === val && s.on]}>
      <Text style={staff === val ? { color: c.onDeep, fontWeight: '600' } : null}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {problemi >= 2 && (
        <View style={s.warn} accessibilityRole="alert">
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>{`${problemi} persone segnalano di essere state male dopo aver mangiato qui`}</Text>
          <Text style={{ color: '#fff' }}>Segnalazioni degli ultimi 12 mesi, non verificate. Se decidi di andarci, chiedi con attenzione come vengono preparati i piatti senza glutine.</Text>
        </View>
      )}
      <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.4 }}>{v.name}</Text>
      <Text style={s.mut}>{[v.kind, v.address].filter(Boolean).join(' · ')}</Text>
      {v.source === 'AIC' || v.source === 'esterno' ? <AvvisoFonte v={v} /> : (
        <Text style={s.mut}>{v.source === 'utente' ? (v.gf === 'only' ? '100% senza glutine, segnalato dalla community' : 'Opzioni senza glutine, segnalato dalla community') : (v.gf === 'only' ? '100% senza glutine secondo OpenStreetMap' : 'Opzioni senza glutine secondo OpenStreetMap')} · non certificato</Text>
      )}
      {/* Azioni (37): chiama, sito, indicazioni */}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {!!v.phone && <Pressable style={[s.btnO, { flex: 1 }]} onPress={() => Linking.openURL(`tel:${String(v.phone).split(';')[0].replace(/[^+\d]/g, '')}`)}><Icon name="phone" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>Chiama</Text></Pressable>}
        {!!v.website && /^https?:\/\//.test(v.website) && <Pressable style={[s.btnO, { flex: 1 }]} onPress={() => Linking.openURL(v.website)}><Icon name="globe" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>Sito</Text></Pressable>}
        <Pressable style={[s.btnO, { flex: 1 }]} onPress={async () => { const l = await toggleLocalePreferito({ ...v }); setPref(l.some((x) => x.key === v.key)); }} accessibilityRole="button" accessibilityState={{ selected: pref }}><Icon name="heart" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>{pref ? 'Nei preferiti' : 'Salva'}</Text></Pressable>
        <Pressable style={[s.btnO, { flex: 1 }]} onPress={openMaps} accessibilityRole="button" accessibilityHint="Apre Google Maps, Waze o Mappe"><Icon name="compass" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>Indicazioni</Text></Pressable>
      </View>
      {(!!v.hours || !!v.cuisine || !!v.delivery || !!v.takeaway) && (
        <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 12, gap: 4 }}>
          {!!v.hours && (() => { const o = isOpenNow(v.hours); return (<>
            <Text style={{ fontWeight: '600', color: o === true ? '#0b7a4b' : o === false ? '#d7263d' : c.ink }}>{o === true ? 'Aperto ora' : o === false ? 'Chiuso ora' : '🕒 Orari'}</Text>
            <Text style={{ color: c.mut, fontSize: 13 }}>{hoursText(v.hours)}</Text></>); })()}
          {!!v.cuisine && <Text>{`Cucina: ${cuisineList(v.cuisine).map(cuisineLabel).join(', ')}`}</Text>}
          {(!!v.delivery || !!v.takeaway) && <Text>{[v.delivery && 'Consegna a domicilio', v.takeaway && 'Da asporto'].filter(Boolean).join(' · ')}</Text>}
          <Text style={{ color: c.mut, fontSize: 12 }}>Orari e informazioni da OpenStreetMap: possono non essere aggiornati.</Text>
        </View>
      )}

      <View style={s.card}>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>{n ? `★ ${avg} · ${n} ${n === 1 ? 'recensione' : 'recensioni'}` : 'Ancora nessuna recensione'}</Text>
        {n > 0 && <Text>{aware} su {n} dicono che il personale conosceva la contaminazione.</Text>}
        {sick > 0 && <Text style={{ color: '#d7263d', fontWeight: '600' }}>{sick} {sick === 1 ? 'persona è stata male' : 'persone sono state male'} dopo aver mangiato qui.</Text>}
      </View>

      {list.filter((r) => r.text || r.felt_bad).map((r) => (
        <View key={r.id} style={s.rev}>
          <Text style={{ fontWeight: '600' }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}{r.felt_bad ? '  · stata/o male' : ''}</Text>
          {!!r.text && <Text>{r.text}</Text>}
          <Text style={[s.mut, { fontSize: 12 }]}>{new Date(r.created_at).toLocaleDateString(locale())}</Text>
          <ReportLink kind="venue_review" id={r.id} author={r.user_id} mine={r.mine} />
        </View>
      ))}

      <Text style={{ fontWeight: '600', fontSize: 16, marginTop: 8 }}>Ci hai mangiato?</Text>
      <FotoPiatti v={v} />
      <CommentGate>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable key={i} onPress={() => setRating(i)} accessibilityLabel={`${i} stelle`} hitSlop={6}>
            <Text style={{ fontSize: 34, color: i <= rating ? '#d9a900' : c.line }}>★</Text>
          </Pressable>
        ))}
      </View>
      <Text>Il personale sapeva cos'è la contaminazione?</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>{yesNo(true, 'Sì')}{yesNo(false, 'No')}</View>
      <Pressable style={s.check} onPress={() => setBad(!bad)} accessibilityRole="checkbox" accessibilityState={{ checked: bad }}>
        <View style={[s.box, bad && { backgroundColor: c.deep }]}>{bad && <Text style={{ color: c.onDeep, fontWeight: '600' }}>✓</Text>}</View>
        <View style={{ flex: 1 }}>
          <Text>Sono stata/o male dopo aver mangiato qui</Text>
          <Text style={[s.mut, { fontSize: 12 }]}>Facoltativo. È un dato sulla salute: spuntando acconsenti a mostrarlo agli altri utenti, senza il tuo nome.</Text>
        </View>
      </Pressable>
      <Input value={text} onChangeText={setText} placeholder="Cosa hai mangiato? Com'è andata? (facoltativo)" multiline maxLength={400} style={{ minHeight: 90 }} />
      <Pressable style={s.btn} onPress={send}><Text style={s.btnT}>Pubblica la recensione</Text></Pressable>
      </CommentGate>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      <Text style={[s.mut, { fontSize: 12 }]}>Le recensioni sono opinioni degli utenti. Scrivi solo la tua esperienza, senza dati personali di altre persone. Se segnali di essere stata/o male, fallo solo se è successo davvero dopo aver mangiato qui.</Text>
      <Text style={[s.mut, { fontSize: 12 }]}>Gestisci questo locale e una recensione non è corretta? Scrivi a supporto@celiapp.it</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 4 },
  warn: { backgroundColor: '#d7263d', borderRadius: 14, padding: 14, gap: 4 },
  rev: { borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8, gap: 2 },
  chip: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
