// Prodotto non trovato: foto degli ingredienti -> lettura sul telefono (gratis) -> controllo dell'utente
// -> punteggio -> prodotto aggiunto per tutti, segnato "da verificare".
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { takePhoto, pickPhoto, readText, parseLabel, ingredientiDaTesto, unisciIngredienti } from '../src/ocr';
import Icon from '../src/components/Icon';
import { myContributions, contributeProduct, uploadLabelPhoto } from '../src/api';

export default function Contribuisci() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean } = useLocalSearchParams();
  const [st, setSt] = useState('idle');
  const [count, setCount] = useState(null);
  const [photo, setPhoto] = useState(null);        // ultima foto dell'etichetta
  const [sendPhoto, setSendPhoto] = useState(true); // invio facoltativo per il controllo
  const [errInvio, setErrInvio] = useState('');
  const [form, setForm] = useState(null); // { name, brand, ingredients (testo), traces, claimSG, claimLF, naturallyLF }
  useEffect(() => { myContributions().then(setCount).catch(() => {}); }, []);

  const shoot = async (da = 'camera') => {
    try {
      const uri = da === 'galleria' ? await pickPhoto() : await takePhoto(); if (!uri) return;
      setPhoto(uri);
      setSt('busy');
      const p = parseLabel(await readText(uri));
      if (!p.ingredients.length) return setSt('err');
      setForm({ name: '', brand: '', ...p, ingredients: p.ingredients.join(', ') });
      setSt('check');
    } catch (e) { setSt(e.message === 'permesso' ? 'perm' : 'err'); }
  };
  // Seconda foto: la parte della lista che non entrava nella prima
  const [resto, setResto] = useState('');
  const altraFoto = async () => {
    setResto('');
    try {
      const uri = await takePhoto(); if (!uri) return;
      setResto('Lettura in corso…');
      const p = ingredientiDaTesto(await readText(uri), true);
      if (!p.ingredients.length) return setResto('Non riesco a leggere questa foto, riprova.');
      setForm((f) => ({ ...f, ingredients: unisciIngredienti(f.ingredients, p.ingredients), traces: f.traces || p.traces, dubbi: p.dubbi, corretti: [...(f.corretti || []), ...(p.corretti || [])] }));
      setResto('Aggiunto. Controlla la lista qui sopra.');
    } catch { setResto('Non riesco a leggere questa foto, riprova.'); }
  };
  const aMano = () => { setForm({ name: '', brand: '', ingredients: '', traces: '', claimSG: false, claimLF: false, naturallyLF: false, claimVegan: false, dubbi: [] }); setSt('check'); };

  const send = async () => {
    setSt('busy');
    try {
      await contributeProduct({ ean, ...form, ingredients: form.ingredients.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) });
      if (sendPhoto && photo) await uploadLabelPhoto(ean, photo).catch(() => {});   // se fallisce (anche foto senza testo) il prodotto resta comunque
      router.replace(`/prodotto/${ean}`);
    } catch (e) { setErrInvio(e?.code ? e.message : 'Invio non riuscito: controlla la connessione e riprova.'); setSt('check'); }
  };

  const toggle = (k) => setForm({ ...form, [k]: !form[k] });

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h1}>Aggiungi questo prodotto</Text>
      <Text style={s.mut}>EAN {ean}</Text>

      {st !== 'check' && (
        <>
          <Text>Fotografa la lista ingredienti, con le avvertenze ("può contenere…") e diciture come "senza glutine". Il testo viene letto sul tuo telefono: niente viene inviato finché non confermi. Prima di inviare potrai scegliere se allegare la foto per il controllo.</Text>
          {st === 'busy' ? <ActivityIndicator size="large" color={c.deep} /> : (
            <>
              <Pressable style={s.btn} onPress={() => shoot('camera')}><Icon name="camera" color={c.onDeep} /><Text style={s.btnT}>Fotografa gli ingredienti</Text></Pressable>
              <Pressable style={s.btnO} onPress={() => shoot('galleria')}><Icon name="image" color={c.deep} /><Text style={s.btnOT}>Scegli dalla galleria</Text></Pressable>
              <Pressable onPress={aMano}><Text style={s.link}>Preferisci scriverli a mano?</Text></Pressable>
            </>
          )}
          {st === 'perm' && <Text style={s.mut}>Serve il permesso per la fotocamera: attivalo nelle impostazioni.</Text>}
          {st === 'err' && <Text style={s.mut}>Non trovo la lista ingredienti. Riprova con più luce e il testo dritto.</Text>}
        </>
      )}

      {st === 'check' && form && (
        <View style={{ gap: 10 }}>
          <Text style={{ fontWeight: '600' }}>Controlla e correggi quello che ho letto</Text>
          {!!errInvio && <Text style={{ color: '#d7263d', fontWeight: '600' }}>{errInvio}</Text>}
{!!form.corretti?.length && <Text style={{ color: c.mut, fontSize: 13 }}>{`Corrette in automatico: ${form.corretti.slice(0, 8).map((x) => `${x.da} → ${x.a}`).join(', ')}${form.corretti.length > 8 ? ` e altre ${form.corretti.length - 8}` : ''}`}</Text>}
          {!!form.dubbi?.length && (
            <View style={{ borderWidth: 2, borderColor: '#ef7d22', borderRadius: 12, padding: 10, gap: 4 }}>
              <Text style={{ fontWeight: '600' }}>La foto potrebbe essere incompleta</Text>
              {form.dubbi.map((d, i) => <Text key={i}>• {d}</Text>)}
              <Text>Completa a mano la parte che manca prima di inviare, oppure rifai la foto.</Text>
            </View>
          )}
          <Input value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="Nome del prodotto" />
          <Input value={form.brand} onChangeText={(v) => setForm({ ...form, brand: v })} placeholder="Marca" />
          <Text style={s.label}>Ingredienti (separati da virgola)</Text>
          <Input value={form.ingredients} onChangeText={(v) => setForm({ ...form, ingredients: v })} multiline style={{ minHeight: 120 }} />
          <Pressable onPress={altraFoto}><Text style={{ color: c.deep }}>Manca un pezzo? Fotografa il resto della lista</Text></Pressable>
          {!!resto && <Text style={s.mut}>{resto}</Text>}
          <Text style={s.label}>Può contenere tracce di</Text>
          <Input value={form.traces} onChangeText={(v) => setForm({ ...form, traces: v })} placeholder="Lascia vuoto se non c'è" />
          {[['claimSG', 'C\'è scritto "senza glutine"'], ['claimLF', 'C\'è scritto "senza lattosio"'], ['naturallyLF', '"Naturalmente privo di lattosio"'], ['claimVegan', 'C\'è scritto "vegano" o "100% vegetale"']].map(([k, l]) => (
            <Pressable key={k} style={s.check} onPress={() => toggle(k)} accessibilityRole="checkbox" accessibilityState={{ checked: form[k] }}>
              <View style={[s.box, form[k] && { backgroundColor: c.deep }]}>{form[k] && <Text style={{ color: c.onDeep, fontWeight: '600' }}>✓</Text>}</View>
              <Text style={{ flex: 1 }}>{l}</Text>
            </Pressable>
          ))}
          <Pressable style={s.check} onPress={() => setSendPhoto(!sendPhoto)} accessibilityRole="checkbox" accessibilityState={{ checked: sendPhoto }}>
            <View style={[s.box, sendPhoto && { backgroundColor: c.deep }]}>{sendPhoto && <Text style={{ color: c.onDeep, fontWeight: '600' }}>✓</Text>}</View>
            <Text style={{ flex: 1 }}>Invia anche la foto dell'etichetta per il controllo. La vede solo chi gestisce Celì e serve per il mese gratis ogni 10 prodotti nuovi. Inquadra solo la confezione.</Text>
          </Pressable>
          <Pressable style={s.btn} onPress={send}><Text style={s.btnT}>Aggiungi per tutti</Text></Pressable>
          <Pressable onPress={() => setSt('idle')}><Text style={s.link}>Rifai la foto</Text></Pressable>
        </View>
      )}

      {count != null && (
        <View style={s.card}>
          <Text style={s.big}>{count}</Text>
          <Text>{count === 1 ? 'prodotto aggiunto da te' : 'prodotti aggiunti da te'}. Grazie: ogni foto aiuta tutta la community.</Text>
        </View>
      )}
      <Text style={s.mut}>I prodotti aggiunti restano "Da verificare" finché un altro utente non li conferma.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 20, gap: 14 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  label: { fontWeight: '600' },
  link: { color: c.deep, textDecorationLine: 'underline', textAlign: 'center' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnOT: { color: c.deep, fontWeight: '600', fontSize: 17 },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 17 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 16, gap: 4 },
  big: { fontSize: 40, fontWeight: '800', letterSpacing: -0.4, color: c.deep },
});
