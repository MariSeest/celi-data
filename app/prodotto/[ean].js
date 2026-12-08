import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTheme } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { getProduct, getReviews, addReview, getAlternatives, getSightings, addSighting, voteProduct } from '../../src/api';
import { speakResult } from '../../src/speech';
import { scoreProduct, levelInfo, MODES } from '../../src/score';
import { useModes } from '../../src/mode';
import { addBuono, saveProduct, unsaveProduct, isSaved } from '../../src/store';
import { addToList } from '../../src/lists';
import ScoreRing, { Badge } from '../../src/components/ScoreRing';
import { DisclaimerBanner } from '../../src/components/Disclaimer';

export default function Product() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean } = useLocalSearchParams();
  const { profiles, modes } = useModes();
  const [state, setState] = useState({ loading: true });
  const [saved, setSaved] = useState(false);
  const [done, setDone] = useState({});
  const spoken = useRef(false);

  useEffect(() => {
    getProduct(ean).then((p) => setState({ loading: false, p })).catch((e) => setState({ loading: false, error: e.message }));
    isSaved(ean).then(setSaved).catch(() => {});
  }, [ean]);
  useEffect(() => {
    if (state.p && !spoken.current) { spoken.current = true; speakResult(state.p, Object.fromEntries(modes.map((m) => [m, scoreProduct(state.p, m)]))); }
  }, [state.p]);

  if (state.loading) return <ActivityIndicator style={{ marginTop: 60 }} size="large" color={c.deep} />;
  if (state.error) return <Text style={s.msg}>{state.error === 'offline' ? 'Sei offline e questo prodotto non è nel catalogo scaricato.' : 'Connessione non riuscita. Riprova.'}</Text>;
  if (!state.p) return (
    <View style={{ padding: 24, gap: 14 }}>
      <Text style={s.msg}>Prodotto {ean} non ancora nel database.</Text>
      <Pressable style={s.btn} onPress={() => router.replace(`/contribuisci?ean=${ean}`)}><Text style={s.btnT}>Fotografa gli ingredienti: lo analizza l'IA</Text></Pressable>
      <Text style={[s.mut, { textAlign: 'center' }]}>Il prodotto verrà aggiunto per tutti gli utenti.</Text>
    </View>
  );

  const { p } = state;
  const results = Object.fromEntries(modes.map((m) => [m, scoreProduct(p, m)]));
  const bad = modes.find((m) => !['A', 'B'].includes(results[m].level) && results[m].level !== 'X');
  const familyOk = (pr) => pr.modes.every((m) => ['A', 'B'].includes(results[m].level));
  const act = async (key, fn) => { await fn(); setDone((d) => ({ ...d, [key]: true })); };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <DisclaimerBanner />
      <Text style={s.name}>{p.name}</Text>
      <Text style={s.mut}>{p.brand} · EAN {p.ean}</Text>
      <View style={s.tags}>
        {p.registro && <Text style={[s.tag, { backgroundColor: c.infoBg, color: c.info }]}>Erogabile con buoni SSN</Text>}
        {p.registroInfo && <Text style={s.mut}>Registro: {p.registroInfo.nome} (cod. {p.registroInfo.codice}){p.registroInfo.fonte === 'community' ? ' · codice confermato dalla community' : ''}</Text>}
        {p.source === 'Catalogo offline' && <Text style={s.tag}>Dal catalogo offline</Text>}
      </View>

      {profiles.length > 1 && (
        <View style={s.card}>
          <Text style={s.mode}>Per la tua famiglia</Text>
          {profiles.map((pr) => (
            <View key={pr.id} style={s.reason}>
              <Text style={{ flex: 1 }}>{pr.name} · {pr.modes.map((m) => MODES[m]).join(' e ')}</Text>
              <Text style={{ fontWeight: '700', color: familyOk(pr) ? '#0b7a4b' : '#d7263d' }}>{familyOk(pr) ? 'Adatto' : 'Verifica'}</Text>
            </View>
          ))}
        </View>
      )}

      {modes.map((mode) => {
        const k = results[mode];
        return (
          <View key={mode} style={s.card}>
            <Text style={s.mode}>{MODES[mode]}</Text>
            <View style={s.top}>
              <ScoreRing score={k.score} level={k.level} mode={mode} />
              <View style={{ flex: 1, gap: 6 }}>
                <Badge level={k.level} mode={mode} />
                <Text>{levelInfo(mode, k.level).text}</Text>
              </View>
            </View>
            {k.reasons.map((r, i) => (
              <View key={i} style={s.reason}>
                <Text style={{ flex: 1 }}>{r.text}</Text>
                {r.delta != null && <Text style={{ fontWeight: '700', color: r.delta > 0 ? '#0b7a4b' : '#d7263d' }}>{r.delta > 0 ? '+' : ''}{r.delta}</Text>}
              </View>
            ))}
          </View>
        );
      })}

      <View style={s.actions}>
        <Pressable style={s.act} onPress={() => act('list', () => addToList(p))}><Text style={s.actT}>{done.list ? 'In lista ✓' : 'Aggiungi alla spesa'}</Text></Pressable>
        <Pressable style={s.act} onPress={async () => { saved ? await unsaveProduct(p.ean) : await saveProduct(p); setSaved(!saved); }}>
          <Text style={s.actT}>{saved ? 'Salvato: ti avvisiamo se richiamato' : 'Salva e avvisami se richiamato'}</Text>
        </Pressable>
        {p.registro && (
          <Pressable style={s.act} onPress={() => act('ssn', () => addBuono({ ean: p.ean, name: p.name, eur: p.price || 0 }))}>
            <Text style={s.actT}>{done.ssn ? 'Aggiunto ai buoni ✓' : 'Aggiungi ai buoni del mese'}</Text>
          </Pressable>
        )}
      </View>

      {p.source?.includes('da verificare') && <Verify ean={p.ean} />}
      {bad && <Alternatives p={p} mode={bad} />}

      {!!p.ingredients.length && (<><Text style={s.h}>Ingredienti</Text><Text>{p.ingredients.join(', ')}</Text></>)}
      {!!p.traces && (<><Text style={s.h}>Può contenere tracce di</Text><Text>{p.traces}</Text></>)}

      <Sightings ean={p.ean} />
      <Reviews ean={p.ean} />

      <Text style={s.warn}>Fonte: {p.source || 'catalogo Celì'}. Il punteggio si basa sui dati dell'etichetta: leggi sempre la confezione, le ricette cambiano. Celì non sostituisce il parere del medico e la decisione di consumare il prodotto resta tua. Celì non è affiliata né certificata dall'Associazione Italiana Celiachia (AIC).</Text>
    </ScrollView>
  );
}

function Alternatives({ p, mode }) {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState(null);
  useEffect(() => { getAlternatives(p, mode).then(setList).catch(() => setList([])); }, [p.ean, mode]);
  if (!list?.length) return null;
  return (
    <View style={s.card}>
      <Text style={s.mode}>Alternative adatte a te · {MODES[mode]}</Text>
      {list.map((a) => (
        <Pressable key={a.ean} style={s.reason} onPress={() => router.push(`/prodotto/${a.ean}`)}>
          <Text style={{ flex: 1 }}>{a.name}</Text><Text style={s.mut}>{a.brand} ›</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Verify({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [done, setDone] = useState(false);
  if (done) return <Text style={s.mut}>Grazie, il tuo controllo è stato registrato.</Text>;
  return (
    <View style={[s.card, { backgroundColor: c.card }]}>
      <Text style={{ fontWeight: '700' }}>Prodotto aggiunto da un utente: da verificare</Text>
      <Text>Hai la confezione davanti? Gli ingredienti qui sotto corrispondono?</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable style={[s.act, { flex: 1 }]} onPress={async () => { await voteProduct(ean, true); setDone(true); }}><Text style={s.actT}>Sì, corrispondono</Text></Pressable>
        <Pressable style={[s.act, { flex: 1 }]} onPress={async () => { await voteProduct(ean, false); setDone(true); }}><Text style={s.actT}>No, sono diversi</Text></Pressable>
      </View>
    </View>
  );
}

function Sightings({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState([]);
  const [store, setStore] = useState('');
  const [city, setCity] = useState('');
  const load = () => getSightings(ean).then(setList).catch(() => {});
  useEffect(() => { load(); }, [ean]);
  const send = async () => { if (!store.trim()) return; await addSighting(ean, store, city); setStore(''); setCity(''); load(); };
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.h}>Dove trovarlo</Text>
      {list.length === 0 && <Text style={s.mut}>Nessuna segnalazione. Sei la prima persona a vederlo?</Text>}
      {list.map((x) => (
        <View key={x.id} style={s.reason}>
          <Text style={{ flex: 1 }}>{x.store}{x.city ? ` · ${x.city}` : ''}</Text>
          <Text style={s.mut}>{new Date(x.created_at).toLocaleDateString('it-IT')}</Text>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1.3 }} value={store} onChangeText={setStore} placeholder="Negozio (es. Coop)" />
        <Input style={{ flex: 1 }} value={city} onChangeText={setCity} placeholder="Città" />
      </View>
      <Pressable style={s.act} onPress={send}><Text style={s.actT}>L'ho trovato qui</Text></Pressable>
    </View>
  );
}

function Reviews({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState([]);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const load = () => getReviews(ean).then(setList);
  useEffect(() => { load(); }, [ean]);
  const avg = list.length ? (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1).replace('.', ',') : null;
  const send = async () => { if (!rating) return; await addReview(ean, rating, text.trim()); setRating(0); setText(''); load(); };
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.h}>Recensioni {avg ? `· ${avg} ★ (${list.length})` : ''}</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setRating(n)} accessibilityLabel={`${n} stelle`} style={{ padding: 4 }}>
            <Text style={{ fontSize: 28, color: n <= rating ? c.deep : c.line }}>★</Text>
          </Pressable>
        ))}
      </View>
      <Input value={text} onChangeText={setText} maxLength={300} placeholder="Com'è? Sapore, consistenza, prezzo…" multiline />
      <Pressable style={s.act} onPress={send}><Text style={s.actT}>Pubblica la recensione</Text></Pressable>
      {list.map((r) => (
        <View key={r.id} style={s.reason}>
          <Text style={{ fontWeight: '700' }}>{'★'.repeat(r.rating)}</Text>
          <Text style={{ flex: 1 }}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  name: { fontSize: 22, fontWeight: '700' },
  mut: { color: c.mut },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', backgroundColor: c.card },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  mode: { fontWeight: '700', fontSize: 15, color: c.deep },
  top: { flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 6 },
  h: { fontSize: 16, fontWeight: '700', marginTop: 10 },
  reason: { flexDirection: 'row', gap: 12, paddingVertical: 7, borderBottomWidth: 1, borderColor: c.line },
  actions: { gap: 8 },
  act: { borderWidth: 1, borderColor: c.deep, borderRadius: 12, padding: 13, alignItems: 'center' },
  actT: { color: c.deep, fontWeight: '600' },
  btn: { backgroundColor: c.deep, borderRadius: 14, padding: 16, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16, textAlign: 'center' },
  warn: { fontSize: 13, color: c.mut, marginTop: 14 },
  msg: { padding: 24, fontSize: 16, textAlign: 'center' },
});
