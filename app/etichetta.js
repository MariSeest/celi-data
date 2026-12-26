// Analizza l'etichetta da una foto: per i prodotti senza codice, non nel database o quando sei offline.
// La foto viene letta sul telefono (nessun invio) e valutata con le stesse regole dello scanner.
import { useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getProduct } from '../src/api';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text, { Input } from '../src/Text';
import { takePhoto, readText, parseLabel } from '../src/ocr';
import { scoreProduct, levelInfo, MODES, checkCustom } from '../src/score';
import { useModes } from '../src/mode';
import ScoreRing, { Badge, ModePicker } from '../src/components/ScoreRing';
import { getAvoid, expandAvoid } from '../src/avoid';
import { resultFeedback } from '../src/resultFeedback';
import { ensurePermission } from '../src/permissions';
import { traduciLista, traduciIngrediente } from '../src/traduci';

export default function Etichetta() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const [busy, setBusy] = useState(false);
  const [p, setP] = useState(null);
  const [msg, setMsg] = useState('');
  const [avoid, setAvoid] = useState([]);
  const { ean } = useLocalSearchParams();          // arrivo da una scheda prodotto: confronto foto e catalogo (F053)
  const [righe, setRighe] = useState([]);           // testo di tutte le foto, per unire più lati (F009)
  const [sospeso, setSospeso] = useState(false);    // lista forse incompleta: esito nascosto finché non arriva il resto
  const [conflitti, setConflitti] = useState([]);
  const [incolla, setIncolla] = useState(null);     // F007: testo incollato da un negozio online
  const [modifica, setModifica] = useState(null);   // F010: testo corretto a mano (l'originale resta visibile)
  const [corretto, setCorretto] = useState(false);
  const par = useLocalSearchParams();
  const [estera, setEstera] = useState(par.estera === '1');   // etichetta straniera: traduzione offline e niente correzione italiana
  const [traduzione, setTraduzione] = useState([]);

  const valuta = async (lines, forza = false) => {
    const parsed = parseLabel(lines, { estera });
    if (!parsed.ingredients.length) { setMsg('Non riesco a leggere gli ingredienti. Avvicinati, inquadra solo la lista e cerca una luce migliore.'); setP(null); return; }
    // Etichetta straniera: ogni ingrediente viene valutato insieme alla sua traduzione ("wheat flour (farina frumento)")
    const tr = estera ? traduciLista(parsed.ingredients) : [];
    setTraduzione(tr.filter((x) => x.italiano));
    const tracceIt = estera && parsed.traces ? traduciIngrediente(parsed.traces) : null;
    const prod = { name: 'Prodotto fotografato', ...parsed, ...(estera ? { ingredients: tr.map((x) => (x.italiano ? `${x.originale} (${x.italiano})` : x.originale)), ingredientiOriginali: parsed.ingredients, traces: tracceIt ? `${parsed.traces} (${tracceIt})` : parsed.traces } : {}) };
    setP(prod); setAvoid(await getAvoid());
    const dubbio = parsed.dubbi.length > 0 && !forza;
    setSospeso(dubbio);
    if (dubbio) return;
    resultFeedback(prod, Object.fromEntries(modes.map((m) => [m, scoreProduct(prod, m)])));
    if (typeof ean === 'string' && /^\d{8,14}$/.test(ean)) {
      const cat = await getProduct(ean).catch(() => null);
      if (cat) {
        const peso = { E: 3, D: 2, X: 0, C: 1, B: 0, A: 0 };
        const trovati = modes.map((m) => ({ m, foto: scoreProduct(prod, m), cat: scoreProduct(cat, m) }))
          .filter((x) => x.foto.level !== 'X' && peso[x.foto.level] >= 2 && peso[x.foto.level] > peso[x.cat.level])
          .map((x) => ({ mode: x.m, testo: x.foto.reasons[0]?.text || '', quote: x.foto.reasons[0]?.quote?.testo || '', catalogo: x.cat.level }));
        setConflitti(trovati);
        const tutti = JSON.parse((await AsyncStorage.getItem('conflitti_fonti')) || '{}');
        if (trovati.length) tutti[ean] = { at: Date.now(), trovati }; else delete tutti[ean];
        await AsyncStorage.setItem('conflitti_fonti', JSON.stringify(tutti));
      }
    }
  };

  const shoot = async () => {
    setMsg('');
    if (!(await ensurePermission('camera'))) return;
    try {
      const uri = await takePhoto();
      if (!uri) return;
      setBusy(true);
      const nuove = await readText(uri);
      // se la foto precedente era incompleta, il nuovo scatto si aggiunge invece di sostituirla
      const tutte = sospeso ? [...righe, ...nuove] : nuove;
      setRighe(tutte); setConflitti([]); setCorretto(false); setModifica(null);
      await valuta(tutte);
    } catch (e) { setMsg(e?.message === 'non supportato' ? 'La lettura delle foto non è disponibile su questo telefono.' : 'Non sono riuscita a leggere la foto, riprova.'); }
    setBusy(false);
  };
  const custom = p ? checkCustom(p, expandAvoid(avoid)) : [];

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Fotografa la lista degli ingredienti (e la frase "può contenere tracce", se c'è). La foto viene letta sul telefono, funziona anche senza internet e non viene inviata.</Text>
      <ModePicker />
      <Pressable onPress={() => { setEstera((v) => !v); setP(null); setTraduzione([]); }} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: estera ? c.deep : c.line }]} accessibilityRole="switch" accessibilityState={{ checked: estera }}>
        <Text style={{ flex: 1, fontWeight: '600' }}>{estera ? 'Etichetta straniera: traduco in italiano' : 'L\'etichetta è in un\'altra lingua?'}</Text>
        <Text style={{ color: c.deep, fontWeight: '700' }}>{estera ? 'Attivo' : 'Attiva'}</Text>
      </Pressable>
      {busy ? <ActivityIndicator size="large" color={c.deep} /> : (
        <Pressable style={s.btn} onPress={shoot} accessibilityRole="button"><Text style={s.btnT}>{sospeso ? 'Fotografa il resto della lista' : p ? 'Fotografa un\'altra etichetta' : 'Fotografa l\'etichetta'}</Text></Pressable>
      )}
      {!busy && incolla === null && <Pressable onPress={() => setIncolla('')} accessibilityRole="button"><Text style={{ color: c.deep, textAlign: 'center', fontWeight: '600' }}>Oppure incolla il testo degli ingredienti</Text></Pressable>}
      {incolla !== null && (
        <View style={s.card}>
          <Text style={{ fontWeight: '600' }}>Incolla gli ingredienti</Text>
          <Text style={s.mut}>Copia la lista da un negozio online o da un messaggio, comprese le frasi "può contenere": le tracce restano separate dagli ingredienti.</Text>
          <Input value={incolla} onChangeText={setIncolla} multiline style={{ minHeight: 110, textAlignVertical: 'top' }} placeholder="Ingredienti: … Può contenere tracce di …" accessibilityLabel="Testo degli ingredienti" />
          <Pressable style={s.btn} onPress={async () => { const l = incolla.split(/\n+/).filter(Boolean); setRighe(l); setCorretto(false); setConflitti([]); setIncolla(null); await valuta(l); }}><Text style={s.btnT}>Analizza il testo</Text></Pressable>
          <Pressable onPress={() => setIncolla(null)}><Text style={{ color: c.deep, textAlign: 'center' }}>Annulla</Text></Pressable>
        </View>
      )}
      {!!msg && <Text style={{ color: c.deep, fontWeight: '600' }}>{msg}</Text>}
      {p && sospeso && (
        <View style={[s.card, { borderColor: '#ef7d22', borderWidth: 2 }]} accessibilityLiveRegion="polite">
          <Text style={{ fontWeight: '600' }}>La foto potrebbe essere incompleta: esito sospeso</Text>
          {p.dubbi.map((d, i) => <Text key={i}>• {d}</Text>)}
          <Text style={s.mut}>Fotografa la parte che manca: la aggiungo a quella già letta. Se la lista è davvero tutta qui, puoi vedere l'esito lo stesso.</Text>
          <Text style={s.h}>Letto finora</Text>
          <Text>{p.ingredients.join(', ')}</Text>
          <Pressable onPress={() => valuta(righe, true)}><Text style={{ color: c.deep, fontWeight: '600' }}>La lista è completa: mostra l'esito</Text></Pressable>
          <Pressable onPress={() => { setRighe([]); setP(null); setSospeso(false); }}><Text style={{ color: c.deep }}>Ricomincia</Text></Pressable>
        </View>
      )}
      {!!conflitti.length && (
        <View style={[s.card, { borderColor: '#d7263d', borderWidth: 2 }]}>
          <Text style={{ fontWeight: '600', color: '#d7263d' }}>Le fonti non coincidono</Text>
          <Text>L'etichetta fotografata indica qualcosa che il catalogo non riporta. Vale quello che c'è sulla confezione che hai in mano.</Text>
          {conflitti.map((x, i) => <Text key={i}>• {MODES[x.mode]}: {x.testo}{x.quote ? ` («${x.quote}»)` : ''}</Text>)}
          <Text style={s.mut}>L'avviso resta visibile sulla scheda del prodotto finché non lo verifichi. Segnalalo dalla scheda per correggere il catalogo.</Text>
        </View>
      )}
      {p && !sospeso && (
        <>
          {!!custom.length && (
            <View style={[s.card, { borderColor: '#d7263d', borderWidth: 2 }]}>
              <Text style={{ fontWeight: '600', color: '#d7263d' }}>Contiene ingredienti che vuoi evitare</Text><Text>{custom.join(', ')}</Text>
            </View>
          )}
          {modes.map((m) => {
            const k = scoreProduct(p, m);
            return (
              <View key={m} style={s.card}>
                <Text style={s.mode}>{MODES[m]}</Text>
                <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                  <ScoreRing score={k.score} level={k.level} mode={m} size={110} />
                  <View style={{ flex: 1, gap: 6 }}><Badge level={k.level} mode={m} /><Text>{levelInfo(m, k.level).text}</Text></View>
                </View>
                {k.reasons.map((r, i) => <Text key={i} style={s.mut}>• {r.text}{r.quote ? `\n   «${r.quote.testo}» · dalla foto (${r.quote.campo})` : ''}</Text>)}
              </View>
            );
          })}
          {estera && (
            <View style={s.card}>
              <Text style={s.mode}>Traduzione in italiano</Text>
              {traduzione.length ? traduzione.map((x, i) => <Text key={i}>{`${x.originale} → ${x.italiano}`}</Text>) : <Text style={s.mut}>Nessuna parola riconosciuta: controlla tu le parole della tabella "In viaggio".</Text>}
              <Text style={[s.mut, { fontSize: 12 }]}>Traduzione automatica parola per parola, offline: le parole sconosciute restano in lingua originale. Nel dubbio, non mangiarlo.</Text>
            </View>
          )}
          <Text style={s.h}>{corretto ? 'Ingredienti corretti da te' : 'Ingredienti letti'}</Text>
          <Text>{(p.ingredientiOriginali || p.ingredients).join(', ')}</Text>
          {!corretto && !!p.corretti?.length && <Text style={{ color: c.mut, fontSize: 13 }}>{`Corrette in automatico: ${p.corretti.slice(0, 8).map((x) => `${x.da} → ${x.a}`).join(', ')}${p.corretti.length > 8 ? ` e altre ${p.corretti.length - 8}` : ''}`}</Text>}
          {!!p.traces && <><Text style={s.h}>Tracce</Text><Text>{p.traces}</Text></>}
          {modifica === null ? (
            <Pressable onPress={() => setModifica(`Ingredienti: ${p.ingredients.join(', ')}.${p.traces ? `\n${p.traces}.` : ''}`)}><Text style={{ color: c.deep, fontWeight: '600' }}>Una parola è letta male? Correggi il testo</Text></Pressable>
          ) : (
            <View style={s.card}>
              <Input value={modifica} onChangeText={setModifica} multiline style={{ minHeight: 110, textAlignVertical: 'top' }} accessibilityLabel="Correggi il testo letto" />
              <Pressable style={s.btn} onPress={async () => { const l = modifica.split(/\n+/).filter(Boolean); setModifica(null); setCorretto(true); await valuta(l, true); }}><Text style={s.btnT}>Ricalcola l'esito</Text></Pressable>
              <Pressable onPress={() => setModifica(null)}><Text style={{ color: c.deep, textAlign: 'center' }}>Annulla</Text></Pressable>
            </View>
          )}
          {corretto && <Text style={[s.mut, { fontSize: 12 }]}>Testo originale letto: {righe.join(' ')}</Text>}
          <Text style={[s.mut, { fontSize: 12 }]}>La lettura automatica può sbagliare: confronta con l'etichetta. Senza la dicitura del produttore il punteggio resta prudente.</Text>
          <Pressable onPress={() => router.push('/contribuisci')}><Text style={{ color: c.deep, textAlign: 'center' }}>Ha un codice a barre? Aggiungilo al database per tutti</Text></Pressable>
        </>
      )}
      <FontiUfficiali chiavi={['reg1169', 'reg828']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  h: { fontWeight: '600', fontSize: 16 },
  mode: { fontWeight: '600', fontSize: 15, color: c.deep },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 6 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 16, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
