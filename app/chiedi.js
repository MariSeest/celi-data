// Chiedi alla community: un dubbio su un prodotto, con il testo dell'etichetta letto dalla foto sul telefono
// (la foto non viene caricata). Rispondono le altre persone di Celì.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getDomande, chiedi, rispondi, contaEvento } from '../src/api';
import { takePhoto, readText } from '../src/ocr';
import CommentGate from '../src/components/CommentGate';
import Icon from '../src/components/Icon';
import ReportLink from '../src/components/ReportLink';
import { useHidden } from '../src/hidden';

const ERR = { account: 'Serve un account con email: collegalo da Altro → Il tuo account.', limite: 'Hai raggiunto il limite di oggi, riprova domani.', contenuto_non_consentito: 'Il testo contiene parole non consentite.' };
const quando = (d) => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });

export default function Chiedi() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean, nome } = useLocalSearchParams();
  const [lista, setLista] = useState(null);
  const [testo, setTesto] = useState('');
  const [prodotto, setProdotto] = useState(nome || '');
  const [etichetta, setEtichetta] = useState('');
  const [msg, setMsg] = useState('');
  const [leggo, setLeggo] = useState(false);
  const [risp, setRisp] = useState({});
  const { hidden } = useHidden();   // persone nascoste su questo telefono ("Nascondi i commenti di questa persona")
  const carica = () => getDomande(ean || null).then(setLista).catch(() => setLista([]));
  useFocusEffect(useCallback(() => { carica(); }, [ean]));

  const leggi = async () => {
    try {
      const uri = await takePhoto(); if (!uri) return;
      setLeggo(true);
      setEtichetta((await readText(uri)).join(' ').replace(/\s+/g, ' ').slice(0, 3000));
    } catch { setMsg('Non riesco a leggere la foto: puoi scrivere tu le parole che ti servono.'); }
    setLeggo(false);
  };
  const invia = async () => {
    setMsg('');
    if (testo.trim().length < 5) return setMsg('Scrivi la tua domanda.');
    try {
      const r = await chiedi({ testo, ean, prodotto, etichetta });
      if (!r?.ok) return setMsg(ERR[r?.err] || 'Non riuscito, riprova.');
      contaEvento('chiedi'); setTesto(''); setEtichetta(''); setMsg('Domanda pubblicata.'); carica();
    } catch { setMsg('Non riuscito, riprova.'); }
  };
  const manda = async (id) => {
    const t = (risp[id] || '').trim(); if (t.length < 2) return;
    const r = await rispondi(id, t).catch(() => null);
    if (!r?.ok) return setMsg(ERR[r?.err] || 'Non riuscito, riprova.');
    setRisp({ ...risp, [id]: '' }); carica();
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <CommentGate>
        <View style={s.card}>
          <Text style={{ fontWeight: '600', fontSize: 17 }}>Fai una domanda</Text>
          <Input value={prodotto} onChangeText={setProdotto} placeholder="Prodotto (es. Biscotti al cacao, marca)" maxLength={120} />
          <Input value={testo} onChangeText={setTesto} placeholder="Es. Questa dicitura vuol dire che è adatto ai celiaci?" multiline maxLength={500} style={{ minHeight: 80 }} />
          <Pressable onPress={leggi} style={s.btnO}><Icon name="camera" color={c.deep} /><Text style={{ color: c.deep, fontWeight: '600' }}>{leggo ? 'Leggo…' : 'Aggiungi il testo dell\'etichetta da una foto'}</Text></Pressable>
          {leggo && <ActivityIndicator color={c.deep} />}
          {!!etichetta && <Input value={etichetta} onChangeText={setEtichetta} multiline style={{ minHeight: 90 }} />}
          <Text style={s.mut}>La foto resta sul telefono: viene pubblicato solo il testo, che puoi correggere.</Text>
          <Pressable onPress={invia} style={s.btn}><Text style={s.btnT}>Pubblica la domanda</Text></Pressable>
          {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
        </View>
      </CommentGate>
      {lista === null && <ActivityIndicator color={c.deep} />}
      {lista?.length === 0 && <Text style={s.mut}>{ean ? 'Nessuna domanda su questo prodotto per ora.' : 'Nessuna domanda per ora.'}</Text>}
      {lista?.filter((d) => !d.autore || !hidden.includes(d.autore)).map((d) => (
        <View key={d.id} style={s.card}>
          {!!d.prodotto && <Pressable onPress={() => d.ean && router.push(`/prodotto/${d.ean}`)}><Text style={{ color: c.deep, fontWeight: '600' }}>{d.prodotto}</Text></Pressable>}
          <Text style={{ fontWeight: '600' }}>{d.testo}</Text>
          {!!d.etichetta && <Text style={[s.mut, { fontSize: 13 }]} numberOfLines={6}>{`Etichetta: ${d.etichetta}`}</Text>}
          <Text style={[s.mut, { fontSize: 12 }]}>{`${quando(d.created_at)}${d.mia ? ' · la tua domanda' : ''}`}</Text>
          <ReportLink kind="domanda" id={d.id} author={d.autore} mine={d.mia} />
          {d.risposte.filter((r) => !r.autore || !hidden.includes(r.autore)).map((r) => (
            <View key={r.id} style={s.risp}>
              <Text>{r.testo}</Text>
              <Text style={[s.mut, { fontSize: 12 }]}>{`${quando(r.created_at)}${r.mia ? ' · la tua risposta' : ''}`}</Text>
              <ReportLink kind="risposta" id={r.id} author={r.autore} mine={r.mia} />
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input style={{ flex: 1 }} value={risp[d.id] || ''} onChangeText={(v) => setRisp({ ...risp, [d.id]: v })} placeholder="Rispondi" maxLength={500} />
            <Pressable onPress={() => manda(d.id)} style={s.small}><Text style={{ color: c.onDeep, fontWeight: '600' }}>Invia</Text></Pressable>
          </View>
        </View>
      ))}
      <Text style={[s.mut, { fontSize: 12 }]}>Le risposte sono opinioni di altre persone: in caso di dubbio vale l'etichetta, e puoi scrivere al produttore.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 8 },
  risp: { borderLeftWidth: 3, borderLeftColor: c.line, paddingLeft: 10, gap: 2 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 14, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { flexDirection: 'row', gap: 8, borderWidth: 1.5, borderColor: c.deep, borderRadius: 14, padding: 12, alignItems: 'center', justifyContent: 'center' },
  small: { minWidth: 64, borderRadius: 12, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
});
