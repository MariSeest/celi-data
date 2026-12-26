import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, ActivityIndicator, Pressable, StyleSheet, Share, Alert, Linking } from 'react-native';
import { codiceBanco, domandeBanco } from '../../src/banco';
import Constants from 'expo-constants';
import { useLocalSearchParams, router } from 'expo-router';
import ReportLink from '../../src/components/ReportLink';
import { GuidaRisultato, AzioniCommunity } from '../../src/components/P2Prodotto';
import { useTheme, ombra } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { getProduct, getReviews, addReview, getAlternatives, getSightings, addSighting, voteProduct, getScoreHistory, reportScore, waitForProduct, getOpenPrices, getAppConfig, getAlternativesPerTutti, getVersioni, risposteProduttore, confermeIngredienti, segnalaScaffaleVuoto, scaffaliVuoti } from '../../src/api';
import { getHistory, segnaControllato } from '../../src/history';
import { trovaMaiPiu, aggiungiMaiPiu, togliMaiPiu } from '../../src/maiPiu';
import { isRicorrente, toggleRicorrente } from '../../src/ricorrente';
import { additiviNelTesto, funzioneAdditivo, RISK } from '../../src/additives';
import { cambioRecente } from '../../src/spesaCheck';
import { logScan, logEvent } from '../../src/telemetry';
import { registerPush } from '../../src/push';
import HealthPanel from '../../src/components/HealthPanel';
import { addHistory } from '../../src/history';
import { speakResult } from '../../src/speech';
import { scorePersona, traccePerModo, levelInfo, MODES } from '../../src/score';
import { useModes } from '../../src/mode';
import FontiUfficiali from '../../src/components/FontiUfficiali';
import Radiografia from '../../src/components/Radiografia';
import { addBuono, saveProduct, unsaveProduct, isSaved } from '../../src/store';
import { addToList, findInList, replaceInList } from '../../src/lists';
import ScoreRing, { Badge } from '../../src/components/ScoreRing';
import { DisclaimerBanner } from '../../src/components/Disclaimer';
import { locale, t } from '../../src/i18n';
import MissingData from '../../src/components/MissingData';
import CorrectData from '../../src/components/CorrectData';
import ProductImage from '../../src/components/ProductImage';
import CommentGate from '../../src/components/CommentGate';
import HealthNote from '../../src/components/HealthNote';
import { useHidden, visible } from '../../src/hidden';
import { useA11y } from '../../src/a11y';
import { resultFeedback, easySentence, overall } from '../../src/resultFeedback';
import { goodMoment } from '../../src/storeReview';
import { checkCustom, ALLERGENS } from '../../src/score';
import { getAvoid, expandAvoid } from '../../src/avoid';
import { usePremium } from '../../src/purchases';
import AllergenIcon from '../../src/components/AllergenIcon';
import AsyncStorage from '@react-native-async-storage/async-storage';

// F049: se il prodotto è incompatibile con un profilo, il motivo viene PRIMA del punteggio e della qualità dei dati
function ConflittoProfilo({ modes, results, custom }) {
  const { c } = useTheme();
  const rossi = modes.filter((m) => results[m].level === 'E' || (ALLERGENS[m] && results[m].level === 'D'));
  if (!rossi.length && !custom.length) return null;
  return (
    <View style={{ borderWidth: 2, borderColor: '#d7263d', borderRadius: 18, padding: 14, gap: 6 }} accessibilityRole="alert">
      <Text style={{ fontWeight: '600', color: '#d7263d', fontSize: 17 }}>✕ Non adatto ai tuoi profili</Text>
      {rossi.map((m) => {
        const r = results[m].reasons[0] || {};
        return <Text key={m}>• {MODES[m]}: {r.text}{r.quote ? <Text style={{ color: c.mut }}>{` («${r.quote.testo}»)`}</Text> : null}</Text>;
      })}
      {!!custom.length && <Text>• Ingredienti che vuoi evitare: {custom.join(', ')}</Text>}
      <Text style={{ color: c.mut, fontSize: 13 }}>Vale anche se il punteggio dei dati è alto: un prodotto ben documentato può comunque contenere ciò che devi evitare.</Text>
    </View>
  );
}

// F053: conflitto fra la foto dell'etichetta e il catalogo, salvato sul telefono finché non lo verifichi
function ConflittiFonti({ ean }) {
  const { c } = useTheme();
  const [x, setX] = useState(null);
  useEffect(() => { AsyncStorage.getItem('conflitti_fonti').then((v) => setX(JSON.parse(v || '{}')[ean] || null)).catch(() => {}); }, [ean]);
  if (!x) return null;
  const chiudi = async () => { const tutti = JSON.parse((await AsyncStorage.getItem('conflitti_fonti')) || '{}'); delete tutti[ean]; await AsyncStorage.setItem('conflitti_fonti', JSON.stringify(tutti)); setX(null); };
  return (
    <View style={{ borderWidth: 2, borderColor: '#d7263d', borderRadius: 18, padding: 14, gap: 6 }} accessibilityRole="alert">
      <Text style={{ fontWeight: '600', color: '#d7263d' }}>Le fonti non coincidono: da verificare</Text>
      <Text>Il {new Date(x.at).toLocaleDateString(locale())} l'etichetta che hai fotografato indicava qualcosa che il catalogo non riporta:</Text>
      {x.trovati.map((f, i) => <Text key={i}>• {MODES[f.mode]}: {f.testo}{f.quote ? ` («${f.quote}»)` : ''}</Text>)}
      <Text style={{ color: c.mut }}>Vale quello che c'è sulla confezione. Usa "Segnala un errore" più in basso per correggere il catalogo.</Text>
      <Pressable onPress={chiudi}><Text style={{ color: c.deep, fontWeight: '600' }}>Ho verificato: togli l'avviso</Text></Pressable>
    </View>
  );
}

// F051: fonte e data per ogni gruppo di dati
function FontiDati({ p }) {
  const { c } = useTheme();
  const data = (ms) => (ms ? ` · aggiornato il ${new Date(ms).toLocaleDateString(locale())}` : ' · data di aggiornamento non disponibile');
  const comm = p.communityFacts || [];
  const adm = p.adminFacts || [];
  const corretto = (keys) => keys.some((k) => adm.includes(k));
  const righe = [
    corretto(['ingredients', 'traces', 'name', 'brand', 'claim_sg', 'claim_lf', 'claim_mf', 'claim_vegan', 'spiga']) ? ['Ingredienti ed etichetta', 'corretti e controllati da Celì', null] : null,
    corretto(['energy_kcal', 'fat', 'saturated_fat', 'carbs', 'sugars', 'fiber', 'proteins', 'salt']) ? ['Valori nutrizionali', 'corretti e controllati da Celì', null] : null,
    corretto(['ingredients', 'traces']) ? null : ['Ingredienti e tracce', comm.includes('ingredients') ? 'Community, confermato da due persone' : (p.source || 'catalogo Celì'), comm.includes('ingredients') ? null : p.aggiornato],
    corretto(['energy_kcal', 'fat', 'saturated_fat', 'carbs', 'sugars', 'fiber', 'proteins', 'salt']) ? null : ['Valori nutrizionali', comm.includes('sugars') ? 'Community, confermato da due persone' : (p.fonteNutrizione || p.source || 'catalogo Celì'), p.fonteNutrizione ? null : p.aggiornato],
    p.registro ? ['Erogabilità con i buoni', p.registroInfo?.fonte === 'community' ? 'Registro nazionale del Ministero della Salute, codice abbinato dalla community' : 'Registro nazionale del Ministero della Salute', null] : null,
  ].filter(Boolean);
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '600' }}>Da dove vengono i dati</Text>
      {righe.map(([campo, fonte, ms]) => <Text key={campo} style={{ color: c.mut, fontSize: 13 }}>{campo}: {fonte}{ms !== null ? data(ms) : ''}</Text>)}
      {!!p.fromCache && <Text style={{ color: c.mut, fontSize: 13 }}>{`Senza rete: copia salvata sul telefono il ${new Date(p.fromCache).toLocaleDateString(locale())}`}</Text>}
    </View>
  );
}

export default function Product() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean } = useLocalSearchParams();
  const { profiles, modes } = useModes();
  const [state, setState] = useState({ loading: true });
  const [saved, setSaved] = useState(false);
  const [done, setDone] = useState({});
  const [cambio, setCambio] = useState(null);   // esito diverso dall'ultima scansione (F057)
  const { cambiata } = useLocalSearchParams();  // arrivo dalla notifica "ricetta cambiata" (F055)
  const [avoid, setAvoidList] = useState([]);
  const [photoMsg, setPhotoMsg] = useState('');
  const spoken = useRef(false);
  const { easyRead } = useA11y();
  const premium = usePremium();

  const load = () => (codiceBanco(ean) ? Promise.resolve(setState({ loading: false, p: null, banco: true })) : getProduct(ean).then((p) => { setState({ loading: false, p }); if (!spoken.current) logScan(ean, !!p); }))
    .catch((e) => { setState({ loading: false, error: e.message }); logEvent('error', 'prodotto', `Errore scheda ${ean}: ${e.message}`, 'load'); });
  useEffect(() => {
    load();
    isSaved(ean).then(setSaved).catch(() => {});
    getAvoid().then(setAvoidList).catch(() => {});
  }, [ean]);
  useEffect(() => {
    if (state.p && !spoken.current) {
      spoken.current = true;
      const res = Object.fromEntries(modes.map((m) => [m, scorePersona(state.p, m, traccePerModo(profiles, m))]));
      speakResult(state.p, res);
      resultFeedback(state.p, res);
      const livelli = Object.fromEntries(Object.entries(res).map(([m, r]) => [m, r.level]));
      // per "perché è cambiato il punteggio?" alla prossima scansione
      const dettagli = { motivi: Object.fromEntries(Object.entries(res).map(([m, r]) => [m, (r.reasons.find((x) => x.delta != null && x.delta < 0) || r.reasons[0] || {}).text || ''])), registro: !!state.p.registro, tracce: state.p.traces || '', ingr: (state.p.ingredients || []).join(', ').slice(0, 1500) };
      // F057: confronto con l'esito dell'ultima scansione, prima di aggiornare la cronologia
      getHistory().then((h) => {
        const old = h.find((x) => x.ean === state.p.ean);
        const diff = old ? Object.keys(livelli).filter((m) => old.levels?.[m] && old.levels[m] !== livelli[m]) : [];
        if (diff.length) setCambio({ at: old.at, diff: diff.map((m) => ({ m, prima: old.levels[m], ora: livelli[m] })), perche: perche(old.d, dettagli, diff) });
      }).catch(() => {}).finally(() => addHistory(state.p, livelli, { dettagli }));
      if (overall(res) === 'ok') goodMoment();
    }
  }, [state.p]);

  if (state.loading) return <ActivityIndicator style={{ marginTop: 60 }} size="large" color={c.deep} />;
  if (state.error) return <Text style={s.msg}>{state.error === 'offline' ? 'Sei offline e questo prodotto non è nel catalogo scaricato.' : 'Connessione non riuscita. Riprova.'}</Text>;
  if (state.banco) return (
    <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.4 }}>Prodotto del banco</Text>
      <Text>{`Il codice ${ean} è stampato dalla bilancia del negozio (salumi, formaggi, pane, gastronomia a peso): è un codice interno, non è in nessun catalogo.`}</Text>
      <Text>Gli ingredienti e gli allergeni deve dirteli il banco: per i prodotti venduti sfusi o preparati sul posto devono essere disponibili al cliente, con un cartello, un registro o a voce. Chiedi:</Text>
      {domandeBanco(modes).map((q) => <Text key={q}>{`• ${q}`}</Text>)}
      <Pressable style={s.act} onPress={() => router.push('/sfusi')}><Text style={s.actT}>Valori e consigli sugli alimenti sfusi</Text></Pressable>
      <Pressable style={s.act} onPress={() => router.push('/etichetta')}><Text style={s.actT}>Fotografa il cartello con gli ingredienti</Text></Pressable>
    </ScrollView>
  );
  if (!state.p) return (
    <View style={{ padding: 24, gap: 14 }}>
      <Text style={s.msg}>Prodotto {ean} non ancora nel database.</Text>
      <Pressable style={s.btn} onPress={() => router.replace(`/contribuisci?ean=${ean}`)}><Text style={s.btnT}>Fotografa gli ingredienti e aggiungilo</Text></Pressable>
      <Pressable style={s.act} onPress={() => router.push('/etichetta')}><Text style={s.actT}>Solo controllare l'etichetta adesso</Text></Pressable>
      <Text style={[s.mut, { textAlign: 'center' }]}>Il prodotto verrà aggiunto per tutti gli utenti.</Text>
      <WaitFor ean={ean} />
    </View>
  );

  const { p } = state;
  const results = Object.fromEntries(modes.map((m) => [m, scorePersona(p, m, traccePerModo(profiles, m))]));
  const bad = modes.find((m) => !['A', 'B'].includes(results[m].level) && results[m].level !== 'X');
  // ogni persona con la sua regola sulle tracce
  const familyOk = (pr) => pr.modes.every((m) => ['A', 'B'].includes((scorePersona(p, m, pr.tracce) || {}).level));
  const act = async (key, fn) => { await fn(); setDone((d) => ({ ...d, [key]: true })); };
  // "Sei sicuro?" (78): conferma prima di aggiungere alla spesa o salvare un prodotto rosso per i tuoi profili
  const red = modes.find((m) => ['D', 'E'].includes(results[m].level));
  const sure = (fn) => (red ? Alert.alert(t('Sei sicuro?'), `${t('Per il profilo')} "${t(MODES[red] || red)}" ${t('questo prodotto è da evitare')} (${results[red].reasons?.[0]?.text ? t(results[red].reasons[0].text) : t(levelInfo(red, results[red].level).label)}). ${t('Aggiungerlo comunque?')}`,
    [{ text: t('Annulla'), style: 'cancel' }, { text: t('Aggiungi comunque'), style: 'destructive', onPress: fn }]) : fn());
  const spiga = p.spiga || (p.labels || []).some((l) => ['en:crossed-grain-symbol', 'it:spiga-barrata', 'fr:epi-barre'].includes(l));
  const custom = checkCustom(p, expandAvoid(avoid));
  const easy = easySentence(results);
  const healthy = modes.some((m) => ALLERGENS[m] || m === 'zuccheri');

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <DisclaimerBanner />
      <AvvisiPrima p={p} saved={saved} />
      <ConflittoProfilo modes={modes} results={results} custom={custom} />
      <GuidaRisultato />
      <ConflittiFonti ean={p.ean} />
      {easyRead && (
        <View style={[s.card, { alignItems: 'center', gap: 4 }]} accessibilityRole="summary">
          <Text style={{ fontSize: 44 }}>{easy.emoji}</Text>
          <Text style={{ fontSize: 24, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' }}>{easy.title}</Text>
          <Text style={{ fontSize: 17, textAlign: 'center' }}>{easy.text}</Text>
        </View>
      )}
      {!!custom.length && (
        <View style={[s.card, { borderColor: '#d7263d', borderWidth: 2 }]}>
          <Text style={{ fontWeight: '600', color: '#d7263d' }}>Contiene ingredienti che vuoi evitare</Text>
          <Text>{custom.join(', ')}</Text>
          <Pressable onPress={() => router.push('/evitare')}><Text style={{ color: c.deep, fontSize: 13 }}>Modifica la lista</Text></Pressable>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <ProductImage ean={p.ean} known={p.image} onMessage={setPhotoMsg} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={s.name} numberOfLines={3}>{p.name}</Text>
          <Text style={s.mut} numberOfLines={1}>{p.brand} · EAN {p.ean}</Text>
          {/* punteggi accanto alla foto, come in Yuka */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {modes.map((m) => <Badge key={m} level={results[m].level} mode={m} />)}
          </View>
        </View>
      </View>
      {!!photoMsg && <Text style={{ fontWeight: '600' }}>{photoMsg}</Text>}
      <View style={s.tags}>
        {spiga && <Text style={[s.tag, { backgroundColor: '#e7f6ee', color: '#0b7a4b' }]}>Spiga Barrata in etichetta</Text>}
        {!spiga && p.claimSG && <Text style={s.tag}>"Senza glutine" dichiarato</Text>}
        {p.registro && <Text style={[s.tag, { backgroundColor: c.infoBg, color: c.info }]}>Erogabile con buoni SSN</Text>}
        {/* Prodotti di Spagna e Francia (9): dati in tempo reale da Open Food Facts */}
        {!(p.countries || []).includes('en:italy') && (p.countries || []).some((x) => ['en:spain', 'en:france'].includes(x)) && (
          <Text style={s.tag}>{(p.countries || []).includes('en:spain') ? '🇪🇸 Venduto in Spagna' : '🇫🇷 Venduto in Francia'}</Text>
        )}
        {!!p.fromCache && <Text style={s.tag}>{`Senza rete: dati salvati il ${new Date(p.fromCache).toLocaleDateString(locale())}`}</Text>}
        {p.registroInfo && <Text style={s.mut}>Registro: {p.registroInfo.nome} (cod. {p.registroInfo.codice}){p.registroInfo.fonte === 'community' ? ' · codice confermato dalla community' : ''}</Text>}
        {p.source === 'Catalogo offline' && <Text style={s.tag}>Dal catalogo offline</Text>}
      </View>

      {profiles.length > 1 && (
        <View style={s.card}>
          <Text style={s.mode}>Per la tua famiglia</Text>
          {profiles.map((pr) => (
            <View key={pr.id} style={s.reason}>
              <Text style={{ flex: 1 }}>{pr.name} · {pr.modes.map((m) => MODES[m]).join(' e ')}</Text>
              <Text style={{ fontWeight: '600', color: familyOk(pr) ? '#0b7a4b' : '#d7263d' }}>{familyOk(pr) ? 'Adatto' : 'Verifica'}</Text>
            </View>
          ))}
        </View>
      )}

      {modes.map((mode) => {
        const k = results[mode];
        return (
          <View key={mode} style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AllergenIcon name={mode} size={16} color={c.deep} />
              <Text style={s.mode}>{MODES[mode]}</Text>
            </View>
            <View style={s.top}>
              <ScoreRing score={k.score} level={k.level} mode={mode} />
              <View style={{ flex: 1, gap: 6 }}>
                <Badge level={k.level} mode={mode} />
                <Text>{levelInfo(mode, k.level).text}</Text>
              </View>
            </View>
            {k.reasons.map((r, i) => (
              <View key={i} style={s.reason}>
                <Text style={{ flex: 1 }}>{r.text}{r.quote ? <Text style={s.mut}>{`\n«${r.quote.testo}» · ${r.quote.campo}, fonte: ${p.source || 'catalogo Celì'}`}</Text> : null}</Text>
                {r.delta != null && <Text style={{ fontWeight: '600', color: r.delta > 0 ? '#0b7a4b' : '#d7263d' }}>{r.delta > 0 ? '+' : ''}{r.delta}</Text>}
              </View>
            ))}
          </View>
        );
      })}

      <AdditiviSpiegati p={p} modes={modes} />
      <HealthPanel p={p} />
      {healthy && <HealthNote />}
      {cambio && (
        <View style={[s.card, { borderColor: '#ef7d22', borderWidth: 2 }]} accessibilityRole="alert">
          <Text style={{ fontWeight: '600' }}>{`L'esito è cambiato dall'ultima volta che l'hai controllato (${new Date(cambio.at).toLocaleDateString(locale())})`}</Text>
          {cambio.diff.map((d) => <Text key={d.m}>• {MODES[d.m]}: {levelInfo(d.m, d.prima).label} → {levelInfo(d.m, d.ora).label}</Text>)}
          {cambio.perche?.length ? (
            <View style={{ gap: 2, marginTop: 4 }}>
              <Text style={{ fontWeight: '700' }}>Perché è cambiato</Text>
              {cambio.perche.map((x, i) => <Text key={i}>{`• ${x}`}</Text>)}
            </View>
          ) : null}
          <Text style={s.mut}>Può essere cambiata la ricetta o sono stati corretti i dati: controlla la confezione.</Text>
        </View>
      )}
      <RisposteProduttore ean={p.ean} />
      <Versioni ean={p.ean} evidenzia={!!cambiata} />
      <ScoreHistory ean={p.ean} />
      <ScoreReport ean={p.ean} modes={modes} />
      <CorrectData p={p} onSaved={load} />
      {!!p.communityFacts?.length && <Text style={s.mut}>Alcuni dati sono stati completati dalla community e confermati da due persone.</Text>}
      {!!(p.naturalGFCommunity || p.naturalLFCommunity) && <Text style={s.mut}>{`Controllato da Celì: dovrebbe essere naturalmente senza ${p.naturalGFCommunity && p.naturalLFCommunity ? 'glutine e senza lattosio' : p.naturalGFCommunity ? 'glutine' : 'lattosio'}. Non è verificato sulla confezione e il verdetto non cambia: controlla l'etichetta, e per il glutine le possibili contaminazioni.`}</Text>}

      <View style={s.actions}>
        <Pressable style={s.act} onPress={() => shareProduct(p, results)}><Text style={s.actT}>Condividi</Text></Pressable>
        <Pressable style={s.act} onPress={() => router.push(`/storia?ean=${p.ean}`)}><Text style={s.actT}>Condividi nelle storie</Text></Pressable>
        <Pressable style={s.act} onPress={() => router.push(premium ? `/confronta?a=${p.ean}` : '/premium')}><Text style={s.actT}>{`Confronta con un altro prodotto${premium ? '' : '  · Premium'}`}</Text></Pressable>
        <Pressable style={s.act} onPress={() => sure(() => act('list', () => addToList(p)))}><Text style={s.actT}>{done.list ? 'In lista ✓' : 'Aggiungi alla spesa'}</Text></Pressable>
        <Pressable style={s.act} onPress={() => (saved ? unsaveProduct(p.ean).then(() => setSaved(false)) : sure(async () => { await saveProduct(p); setSaved(true); }))}>
          <Text style={s.actT}>{saved ? 'Salvato: ti avvisiamo se richiamato' : 'Salva e avvisami se richiamato'}</Text>
        </Pressable>
        <RicorrenteTasto p={p} />
        <MaiPiuTasto p={p} />
        {p.registro && (
          <Pressable style={s.act} onPress={() => act('ssn', () => addBuono({ ean: p.ean, name: p.name, eur: p.price || 0 }))}>
            <Text style={s.actT}>{done.ssn ? 'Aggiunto ai buoni ✓' : 'Aggiungi ai buoni del mese'}</Text>
          </Pressable>
        )}
      </View>

      <AffiliateLink p={p} />
      {p.source?.includes('da verificare') ? <Verify ean={p.ean} /> : <VerificatoDaTe ean={p.ean} />}
      <Pressable style={s.act} onPress={() => router.push(`/produttore?ean=${p.ean}&nome=${encodeURIComponent(p.name || '')}`)} accessibilityRole="button"><Text style={s.actT}>Chiedi al produttore (lo facciamo noi per te)</Text></Pressable>
      <MissingData p={p} onSaved={load} />
      {modes.some((m) => !['A', 'B'].includes(results[m].level)) && <AlternativePerTutti p={p} modes={modes} bad={bad} />}

      {!!p.ingredients.length && (<><Text style={s.h}>Ingredienti</Text><Text>{p.ingredients.join(', ')}</Text></>)}
      {p.ingredients.length >= 2 && <Radiografia p={p} modes={modes} />}
      {!!p.traces && (<><Text style={s.h}>Può contenere tracce di</Text><Text>{p.traces}</Text></>)}

      <Pressable style={s.act} onPress={() => router.push(`/etichetta?ean=${p.ean}`)}><Text style={s.actT}>Confronta con l'etichetta che hai in mano</Text></Pressable>
      <FontiDati p={p} />
      <AzioniCommunity p={p} />

      <Sightings ean={p.ean} />
      <Reviews ean={p.ean} />

      <FontiUfficiali chiavi={[...(p.registro ? ['registro'] : []), 'reg828', 'reg1169', 'reg1924']} />
      <Text style={s.warn}>Fonte: {p.source || 'catalogo Celì'}. Il punteggio si basa sui dati dell'etichetta: leggi sempre la confezione, le ricette cambiano. Celì non sostituisce il parere del medico e la decisione di consumare il prodotto resta tua. Celì è un'app indipendente: non è affiliata al Ministero della Salute, al Servizio Sanitario Nazionale né ad altri enti pubblici, e non è affiliata né certificata dall'Associazione Italiana Celiachia (AIC) né dall'Associazione Italiana Latto-Intolleranti (AILI). <Text style={[s.warn, { textDecorationLine: 'underline' }]} onPress={() => router.push('/fonti')}>Fonti ufficiali</Text></Text>
    </ScrollView>
  );
}

// "Ora c'è!" (89): avviso quando il prodotto non trovato viene aggiunto
function WaitFor({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [st, setSt] = useState('');
  const go = async () => {
    setSt('…');
    const ok = await waitForProduct(ean).catch(() => false);
    if (ok) await registerPush().catch(() => null);
    setSt(ok ? 'ok' : 'err');
  };
  if (st === 'ok') return <Text style={[s.mut, { textAlign: 'center' }]}>Fatto! Ti mandiamo una notifica appena qualcuno lo aggiunge.</Text>;
  return (
    <Pressable style={s.act} onPress={go} disabled={st === '…'}>
      <Text style={s.actT}>{st === 'err' ? 'Non riuscito: riprova' : 'Avvisami quando c\'è'}</Text>
    </Pressable>
  );
}

// Storico del punteggio (90): piccolo grafico di come è cambiato nel tempo (per esempio quando cambia la ricetta)
function ScoreHistory({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [h, setH] = useState([]);
  useEffect(() => { getScoreHistory(ean).then(setH).catch(() => {}); }, [ean]);
  const pts = h.filter((x) => x.score != null);
  if (pts.length < 2) return null;
  const changed = pts.some((x, i) => i && x.score !== pts[i - 1].score);
  if (!changed) return null;
  return (
    <View style={s.card}>
      <Text style={s.mode}>Storico del punteggio · Senza glutine</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 70 }} accessible accessibilityLabel={pts.map((x) => `${x.day}: ${x.score}%`).join(', ')}>
        {pts.map((x, i) => (
          <View key={i} style={{ flex: 1, height: `${Math.max(4, x.score)}%`, borderRadius: 4, backgroundColor: levelInfo('glutine', x.level || 'X').color }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.mut}>{new Date(pts[0].day).toLocaleDateString(locale())}</Text>
        <Text style={s.mut}>{new Date(pts[pts.length - 1].day).toLocaleDateString(locale())}</Text>
      </View>
      <Text style={s.mut}>Il punteggio è cambiato: la ricetta o i dati dell'etichetta potrebbero essere diversi. Controlla la confezione.</Text>
    </View>
  );
}

// "Il punteggio è sbagliato?" (41): la segnalazione arriva nel pannello
const REASONS = [['contiene', 'Contiene l\'allergene ma risulta adatto'], ['non_contiene', 'Non lo contiene ma risulta da evitare'], ['ingredienti', 'Gli ingredienti sono sbagliati'], ['altro', 'Altro']];
function ScoreReport({ ean, modes }) {
  const { c } = useTheme(); const s = makeS(c);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [st, setSt] = useState('');
  if (st === 'ok') return <Text style={s.mut}>Grazie! Controlliamo il prodotto e correggiamo il punteggio se serve.</Text>;
  if (!open) return <Pressable onPress={() => setOpen(true)}><Text style={{ color: c.deep, fontWeight: '600' }}>Il punteggio è sbagliato?</Text></Pressable>;
  const send = async () => {
    if (!reason) return;
    try { await reportScore(ean, modes[0], reason, note); setSt('ok'); }
    catch (e) { setSt(e.message || 'Invio non riuscito'); }
  };
  return (
    <View style={s.card}>
      <Text style={s.mode}>Cosa non torna?</Text>
      {REASONS.map(([k, l]) => (
        <Pressable key={k} onPress={() => setReason(k)} style={[s.reason, { alignItems: 'center' }]} accessibilityRole="radio" accessibilityState={{ checked: reason === k }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: reason === k ? c.deep : c.mut, alignItems: 'center', justifyContent: 'center' }}>{reason === k && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.deep }} />}</View><Text style={{ flex: 1 }}>{l}</Text>
        </Pressable>
      ))}
      <Input value={note} onChangeText={setNote} maxLength={400} multiline placeholder="Dettagli (facoltativo): cosa c'è scritto sulla confezione?" />
      {!!st && <Text style={{ color: c.deep }}>{st}</Text>}
      <Pressable style={[s.btn, !reason && { opacity: 0.5 }]} onPress={send} disabled={!reason}><Text style={s.btnT}>Invia la segnalazione</Text></Pressable>
    </View>
  );
}

// F054–F056: come è cambiata la composizione (solo i cambiamenti, dal catalogo settimanale)
// Avvisi che vengono PRIMA del verdetto: "mai più", "rileggi l'etichetta" (ricetta cambiata di un prodotto salvato),
// "scansionato da bambino" (da ricontrollare)
function AvvisiPrima({ p, saved }) {
  const { c } = useTheme(); const s = makeS(c);
  const [mp, setMp] = useState(null);
  const [cambio, setCambio] = useState(null);
  const [bimbo, setBimbo] = useState(null);
  useEffect(() => {
    trovaMaiPiu(p.ean).then(setMp).catch(() => {});
    getHistory().then((h) => { const x = h.find((y) => y.ean === p.ean); setBimbo(x?.bambino && !x.bambino.controllato ? x.bambino : null); }).catch(() => {});
  }, [p.ean]);
  useEffect(() => { if (saved) getVersioni(p.ean).then((v) => setCambio(cambioRecente(v))).catch(() => {}); }, [p.ean, saved]);
  return (
    <>
      {mp && (
        <View style={[s.card, { borderColor: '#d7263d', borderWidth: 3, backgroundColor: '#FDECEE' }]} accessibilityRole="alert">
          <Text style={{ fontWeight: '800', color: '#d7263d', fontSize: 18 }}>Mai più: ti ha fatto stare male</Text>
          <Text>{`L'hai segnato il ${new Date(mp.at).toLocaleDateString(locale())}${mp.nota ? `: «${mp.nota}»` : ''}. Vale anche se il punteggio qui sotto è buono.`}</Text>
        </View>
      )}
      {cambio && (
        <View style={[s.card, { borderColor: '#ef7d22', borderWidth: 3, backgroundColor: '#FFF4E5' }]} accessibilityRole="alert">
          <Text style={{ fontWeight: '800', color: '#B45309', fontSize: 18 }}>Rileggi l'etichetta</Text>
          <Text>{`${cambio}. È un prodotto che hai salvato: controlla la confezione che hai in mano prima di fidarti del verdetto.`}</Text>
        </View>
      )}
      {bimbo && (
        <View style={[s.card, { borderColor: '#E0A100', borderWidth: 2, backgroundColor: '#FFF6DA' }]}>
          <Text style={{ fontWeight: '800', color: '#7A5900' }}>{`Scansionato da bambino${bimbo.nome ? ` (${bimbo.nome})` : ''}`}</Text>
          <Text>{`In modalità bambino ha visto la faccina ${bimbo.faccia}. Ricontrolla il verdetto completo qui sotto e, se mancano dati, completali.`}</Text>
          <Pressable onPress={() => segnaControllato(p.ean).then(() => setBimbo(null))} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '700' }}>Ho controllato</Text></Pressable>
        </View>
      )}
    </>
  );
}

// "Perché è cambiato il punteggio?": confronto con quello che avevamo salvato alla scansione precedente
function perche(prima, ora, diff) {
  if (!prima || !ora) return [];
  const out = [];
  if (prima.registro !== ora.registro) out.push(ora.registro ? 'Ora è nel Registro nazionale del Ministero' : 'Non è più nel Registro nazionale del Ministero');
  if ((prima.tracce || '') !== (ora.tracce || '')) out.push(ora.tracce ? `Avviso sulle tracce cambiato: «${ora.tracce.slice(0, 120)}»` : 'L\'avviso sulle tracce non c\'è più');
  if (prima.ingr && ora.ingr && prima.ingr !== ora.ingr) {
    const a = new Set(prima.ingr.toLowerCase().split(/,\s*/)), b = new Set(ora.ingr.toLowerCase().split(/,\s*/));
    const piu = [...b].filter((x) => !a.has(x)).slice(0, 4), meno = [...a].filter((x) => !b.has(x)).slice(0, 4);
    out.push(`Ingredienti cambiati${piu.length ? `: aggiunti ${piu.join(', ')}` : ''}${meno.length ? `${piu.length ? ';' : ':'} tolti ${meno.join(', ')}` : ''}`);
  }
  diff.forEach((d) => { const a = prima.motivi?.[d.m], b = ora.motivi?.[d.m]; if (a && b && a !== b) out.push(`${MODES[d.m]}: prima «${a}», ora «${b}»`); });
  return out;
}

// Risposte dei produttori pubblicate da Celì per questo prodotto
function RisposteProduttore({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [r, setR] = useState([]);
  useEffect(() => { risposteProduttore(ean).then(setR).catch(() => {}); }, [ean]);
  if (!r.length) return null;
  return (
    <View style={[s.card, { borderColor: c.info, borderWidth: 1 }]}>
      <Text style={s.mode}>Ha risposto il produttore</Text>
      {r.map((x, i) => <Text key={i}>{`${x.risposta} (${new Date(x.giorno).toLocaleDateString(locale())})`}</Text>)}
      <Text style={[s.mut, { fontSize: 12 }]}>Risposta ricevuta da Celì su richiesta di chi usa l'app. Controlla comunque l'etichetta.</Text>
    </View>
  );
}

// "Verificato da te": confermi che gli ingredienti coincidono con la confezione; il conteggio dà affidabilità e ti dà punti badge
function VerificatoDaTe({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [st, setSt] = useState(null);
  useEffect(() => { confermeIngredienti(ean).then(setSt).catch(() => setSt({ conferme: 0, mio: null })); }, [ean]);
  if (!st) return null;
  const vota = async (ok) => { await voteProduct(ean, ok).catch(() => {}); setSt({ conferme: (st.conferme || 0) + (ok && st.mio !== true ? 1 : 0), mio: ok }); };
  return (
    <View style={[s.card, { borderWidth: 1, borderColor: st.mio === true ? '#0b7a4b' : c.line }]}>
      {st.mio === true ? (
        <Text style={{ fontWeight: '700', color: '#0b7a4b' }}>{`✓ Verificato da te${st.conferme > 1 ? ` e da altre ${st.conferme - 1} persone` : ''}: gli ingredienti coincidono con la confezione`}</Text>
      ) : (
        <>
          <Text style={{ fontWeight: '600' }}>{st.conferme ? `Ingredienti confermati da ${st.conferme} ${st.conferme === 1 ? 'persona' : 'persone'} con la confezione in mano` : 'Hai la confezione davanti?'}</Text>
          <Text>Gli ingredienti qui sotto coincidono con quelli sulla confezione? Ogni conferma rende il prodotto più affidabile per tutti e conta per i tuoi badge.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable style={[s.act, { flex: 1 }]} onPress={() => vota(true)} accessibilityRole="button"><Text style={s.actT}>Sì, coincidono</Text></Pressable>
            <Pressable style={[s.act, { flex: 1 }]} onPress={() => vota(false)} accessibilityRole="button"><Text style={s.actT}>No, sono diversi</Text></Pressable>
          </View>
          {st.mio === false && <Text style={s.mut}>Hai segnato che sono diversi: usa "Correggi i dati" per mandarci la foto dell'etichetta.</Text>}
        </>
      )}
    </View>
  );
}

// Additivi spiegati nel verdetto, in una riga ciascuno, senza aprire un'altra pagina
function AdditiviSpiegati({ p, modes }) {
  const { c } = useTheme(); const s = makeS(c);
  const lista = additiviNelTesto((p.ingredients || []).join(', ')).filter((a) => !a.unknown).slice(0, 10);
  if (!lista.length) return null;
  return (
    <View style={s.card}>
      <Text style={s.mode}>Gli additivi, in breve</Text>
      {lista.map((a) => (
        <View key={a.code} style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: RISK[a.risk]?.color || c.mut, marginTop: 7 }} />
          <Text style={{ flex: 1 }}>{`${a.code} · ${a.name}: ${funzioneAdditivo(a.code).toLowerCase() || 'uso tecnologico'}${a.note ? `. ${a.note}` : ''}`}</Text>
        </View>
      ))}
      {modes.includes('glutine') && <Text style={[s.mut, { fontSize: 13 }]}>Per il glutine: gli additivi con la sigla E di solito non lo contengono. Se un additivo deriva da frumento, orzo o segale (per esempio un amido modificato), in etichetta deve esserci scritto.</Text>}
      <Text onPress={() => router.push('/additivi')} style={{ color: c.deep, fontWeight: '600', fontSize: 13 }} accessibilityRole="link">Tutti gli additivi</Text>
    </View>
  );
}

// Spesa ricorrente: "lo compro ogni settimana"
function RicorrenteTasto({ p }) {
  const { c } = useTheme(); const s = makeS(c);
  const [on, setOn] = useState(false);
  useEffect(() => { isRicorrente(p.ean).then(setOn).catch(() => {}); }, [p.ean]);
  return (
    <Pressable style={s.act} onPress={async () => setOn(await toggleRicorrente(p))} accessibilityRole="button">
      <Text style={s.actT}>{on ? 'Nella spesa di ogni settimana ✓' : 'Lo compro ogni settimana'}</Text>
    </Pressable>
  );
}

// "Mi ha fatto stare male": il prodotto va nella lista "mai più" (solo sul telefono)
function MaiPiuTasto({ p }) {
  const { c } = useTheme(); const s = makeS(c);
  const [dentro, setDentro] = useState(false);
  useEffect(() => { trovaMaiPiu(p.ean).then((x) => setDentro(!!x)).catch(() => {}); }, [p.ean]);
  const segna = () => Alert.alert('Mai più questo prodotto?', 'Lo segniamo sul telefono: se lo scansioni di nuovo compare un avviso rosso, anche se il punteggio è buono.', [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Segna "mai più"', style: 'destructive', onPress: () => aggiungiMaiPiu(p).then(() => setDentro(true)) },
  ]);
  return (
    <Pressable style={s.act} onPress={dentro ? () => togliMaiPiu(p.ean).then(() => setDentro(false)) : segna} accessibilityRole="button">
      <Text style={s.actT}>{dentro ? 'Nella lista "mai più": togli' : 'Mi ha fatto stare male: mai più'}</Text>
    </Pressable>
  );
}

function Versioni({ ean, evidenzia }) {
  const { c } = useTheme(); const s = makeS(c);
  const [v, setV] = useState([]);
  useEffect(() => { getVersioni(ean).then(setV).catch(() => {}); }, [ean]);
  if (!v.length) return null;
  const rif = v.filter((x) => x.tipo === 'riformulazione');
  if (!rif.length && !evidenzia) return <Text style={[s.mut, { fontSize: 13 }]}>{`Testo degli ingredienti corretto il ${new Date(v[0].giorno).toLocaleDateString(locale())}: nessun cambio di ricetta.`}</Text>;
  return (
    <View style={[s.card, evidenzia ? { borderColor: '#ef7d22', borderWidth: 2 } : null]}>
      <Text style={s.mode}>Com'è cambiata la ricetta</Text>
      {v.map((x, i) => (
        <View key={i} style={{ gap: 2 }}>
          <Text style={{ fontWeight: '600' }}>{new Date(x.giorno).toLocaleDateString(locale())} · {x.tipo === 'rettifica' ? 'correzione del testo, ricetta uguale' : 'ricetta cambiata'}</Text>
          {!!x.aggiunti?.length && <Text>＋ Aggiunti: {x.aggiunti.join(', ')}</Text>}
          {!!x.tolti?.length && <Text>－ Tolti: {x.tolti.join(', ')}</Text>}
          {x.tracce_dopo != null && <Text>Tracce: {x.tracce_prima || 'nessuna'} → {x.tracce_dopo || 'nessuna'}</Text>}
        </View>
      ))}
      <Text style={[s.mut, { fontSize: 12 }]}>Confronto settimanale dei dati di Open Food Facts: la confezione che hai in mano potrebbe essere di prima o di dopo il cambiamento.</Text>
    </View>
  );
}

// F070–F073: alternative valide per tutti i profili attivi, con il motivo e i dati mancanti; sostituzione nella lista
function AlternativePerTutti({ p, modes, bad }) {
  const { c } = useTheme(); const s = makeS(c);
  const [res, setRes] = useState(null);
  const [inLista, setInLista] = useState(null);
  const [fatto, setFatto] = useState(null);   // { item, prima } per annullare
  useEffect(() => {
    getAlternativesPerTutti(p, modes).then(setRes).catch(() => setRes({ lista: [] }));
    findInList(p.ean).then(setInLista).catch(() => {});
  }, [p.ean, modes.join()]);
  if (!res) return null;
  const tutti = modes.length > 1;
  if (!res.lista.length) return (
    <View style={{ gap: 6 }}>
      {res.senzaCategoria
        ? <Text style={s.mut}>Per questo prodotto non conosciamo la categoria, quindi non possiamo proporre alternative.</Text>
        : <Text style={s.mut}>{tutti ? 'Nessuna alternativa nella stessa categoria va bene per tutti i tuoi profili insieme.' : 'Nessuna alternativa trovata nella stessa categoria.'}</Text>}
      {tutti && bad && <Alternatives p={p} mode={bad} soloPer />}
    </View>
  );
  const sostituisci = async (a) => {
    const item = inLista || (await findInList(p.ean));
    if (!item) return;
    const prima = await replaceInList(item, a);
    setFatto({ item: { ...item, ean: a.ean, name: a.name }, prima, nome: a.name }); setInLista(null);
  };
  return (
    <View style={s.card}>
      <Text style={s.mode}>{tutti ? 'Alternative adatte a tutti i tuoi profili' : 'Alternative adatte a te'}</Text>
      {res.lista.map((a) => (
        <View key={a.ean} style={{ gap: 2, paddingVertical: 6, borderTopWidth: 1, borderColor: c.line }}>
          <Pressable onPress={() => router.push(`/prodotto/${a.ean}`)} accessibilityRole="link">
            <Text style={{ fontWeight: '600' }}>{a.name} <Text style={s.mut}>{a.brand} ›</Text></Text>
          </Pressable>
          {a.risolve.map((x) => <Text key={x} style={{ fontSize: 13 }}>✓ {x}</Text>)}
          {a.manca.map((x) => <Text key={x} style={[s.mut, { fontSize: 13 }]}>? {x}</Text>)}
          {a.registro && <Text style={{ fontSize: 13, color: c.info }}>Erogabile con i buoni SSN</Text>}
          {inLista && <Pressable onPress={() => sostituisci(a)}><Text style={{ color: c.deep, fontWeight: '600', fontSize: 13 }}>Sostituisci nella lista della spesa</Text></Pressable>}
        </View>
      ))}
      {fatto && (
        <Text style={{ fontSize: 13 }}>{`Nella lista ora c'è "${fatto.nome}". `}
          <Text style={{ color: c.deep, fontWeight: '600' }} onPress={async () => { await replaceInList(fatto.item, fatto.prima); setFatto(null); setInLista(await findInList(p.ean)); }}>Annulla</Text>
        </Text>
      )}
      <Text style={[s.mut, { fontSize: 12 }]}>Le alternative vengono dai dati del catalogo: apri la scheda e controlla sempre l'etichetta.</Text>
    </View>
  );
}

function Alternatives({ p, mode, soloPer }) {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState(null);
  useEffect(() => { getAlternatives(p, mode).then(setList).catch(() => setList([])); }, [p.ean, mode]);
  if (!list?.length) return null;
  return (
    <View style={s.card}>
      <Text style={s.mode}>{soloPer ? `Solo per ${MODES[mode]}: controlla gli altri profili` : `Alternative adatte a te · ${MODES[mode]}`}</Text>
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
    <View style={[s.card, { backgroundColor: c.card, borderWidth: 1, borderColor: c.line }]}>
      <Text style={{ fontWeight: '600' }}>Prodotto aggiunto da un utente: da verificare</Text>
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
  const [price, setPrice] = useState('');
  const [err, setErr] = useState('');
  const load = () => { getSightings(ean).then(setList).catch(() => {}); scaffaliVuoti(ean).then(setVuoti).catch(() => {}); };
  const [op, setOp] = useState([]);
  const [vuoti, setVuoti] = useState([]);   // "non lo trovo più qui"
  const chiave = (st, ci) => `${String(st || '').trim().toLowerCase()}|${String(ci || '').trim().toLowerCase()}`;
  // un negozio è "non più disponibile" se la segnalazione è più recente dell'ultimo avvistamento lì
  const sparito = (x) => { const v = vuoti.find((y) => chiave(y.store, y.city) === chiave(x.store, x.city)); return v && new Date(v.ultima) > new Date(x.created_at) ? v : null; };
  const nonCePiu = (x) => Alert.alert('Non lo trovi più qui?', `${x.store}${x.city ? `, ${x.city}` : ''}: lo segnaliamo a chi lo cerca, così lo sa prima di andarci.`, [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Non c\'è più', onPress: async () => { try { const r = await segnalaScaffaleVuoto(ean, x.store, x.city); if (r.error) setErr(r.error === 'troppe' ? 'Hai fatto molte segnalazioni oggi.' : 'Non riuscito.'); load(); } catch { setErr('Non riuscito: controlla la connessione.'); } } },
  ]);
  useEffect(() => { load(); getOpenPrices(ean).then(setOp).catch(() => {}); }, [ean]);
  const euro = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;
  const send = async () => {
    if (!store.trim()) return;
    const n = price.trim() ? Number(price.replace(',', '.').replace(/[^0-9.]/g, '')) : null;
    if (n !== null && !(n > 0 && n < 500)) { setErr('Scrivi il prezzo in euro, per esempio 3,49.'); return; }
    setErr('');
    const { error } = await addSighting(ean, store, city, n !== null ? Math.round(n * 100) / 100 : null).catch((e) => ({ error: e }));
    if (error) { setErr(error.code ? error.message : 'Non riuscito: controlla la connessione e riprova.'); return; }
    setStore(''); setCity(''); setPrice(''); load();
  };
  // "Costa meno da…": prezzo più basso tra la community di Celì (ultimi 90 giorni) e Open Prices in Italia (ultimi 180 giorni)
  const nostri = list.filter((x) => x.price != null && Date.now() - new Date(x.created_at) < 90 * 864e5)
    .map((x) => ({ price: Number(x.price), store: x.store, city: x.city, fonte: 'community di Celì' }));
  const aperti = op.filter((x) => x.date && Date.now() - new Date(x.date) < 180 * 864e5 && (!x.country || /ital/i.test(x.country)))
    .map((x) => ({ price: Number(x.price), store: x.store, city: x.city, fonte: 'Open Prices' }));
  const tutti = [...nostri, ...aperti].filter((x) => x.price > 0);
  const best = tutti.length ? tutti.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const max = tutti.length ? Math.max(...tutti.map((x) => x.price)) : null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.h}>Dove trovarlo</Text>
      {best && (
        <View style={[s.reason, { borderColor: '#0b7a4b', borderWidth: 1, borderRadius: 12, padding: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600' }}>{`Costa meno da ${best.store || 'un negozio'}: ${euro(best.price)}`}</Text>
            <Text style={[s.mut, { fontSize: 12 }]}>{`${best.city ? `${best.city} · ` : ''}fonte: ${best.fonte}${max && max - best.price >= 0.1 ? ` · fino a ${euro(max)} altrove` : ''}`}</Text>
          </View>
        </View>
      )}
      {list.length === 0 && <Text style={s.mut}>Nessuna segnalazione. Sei la prima persona a vederlo?</Text>}
      {list.map((x) => {
        const v = sparito(x);
        return (
          <View key={x.id} style={[s.reason, { flexDirection: 'column', gap: 2 }]}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Text style={[{ flex: 1 }, v && { textDecorationLine: 'line-through', color: c.mut }]}>{x.store}{x.city ? ` · ${x.city}` : ''}{x.price != null ? ` · ${euro(x.price)}` : ''}</Text>
              <Text style={s.mut}>{new Date(x.created_at).toLocaleDateString(locale())}</Text>
            </View>
            {v ? <Text style={{ color: '#ef7d22', fontWeight: '600', fontSize: 13 }}>{`Non più trovato qui: segnalato da ${v.persone} ${Number(v.persone) === 1 ? 'persona' : 'persone'} il ${new Date(v.ultima).toLocaleDateString(locale())}`}</Text>
              : <Text onPress={() => nonCePiu(x)} style={{ color: c.deep, fontSize: 13, fontWeight: '600' }} accessibilityRole="button">Non lo trovo più qui</Text>}
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1.3 }} value={store} onChangeText={setStore} placeholder="Negozio (es. Coop)" />
        <Input style={{ flex: 1 }} value={city} onChangeText={setCity} placeholder="Città" />
      </View>
      <Input value={price} onChangeText={setPrice} placeholder="Prezzo in € (facoltativo, es. 3,49)" keyboardType="decimal-pad" maxLength={7} />
      {!!err && <Text style={{ color: c.deep }}>{err}</Text>}
      <Pressable style={s.act} onPress={send}><Text style={s.actT}>L'ho trovato qui</Text></Pressable>
      <Text style={s.mut}>I prezzi sono segnalati dalla community e potrebbero essere cambiati.</Text>
      <OpenPrices ean={ean} />
      <Pressable style={s.act} onPress={() => router.push({ pathname: '/dove', params: { ean } })}><Text style={s.actT}>Negozi vicini a te</Text></Pressable>
    </View>
  );
}

// Open Prices (31): prezzi raccolti dalla comunità di Open Food Facts
function OpenPrices({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState([]);
  useEffect(() => { getOpenPrices(ean).then(setList).catch(() => {}); }, [ean]);
  if (!list.length) return null;
  const euro = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;
  return (
    <View style={{ gap: 4, marginTop: 6 }}>
      <Text style={{ fontWeight: '600' }}>Prezzi da Open Prices</Text>
      {list.map((x, i) => (
        <View key={i} style={s.reason}>
          <Text style={{ flex: 1 }}>{`${euro(x.price)}${x.store ? ` · ${x.store}` : ''}${x.city ? ` · ${x.city}` : ''}`}</Text>
          <Text style={s.mut}>{x.date ? new Date(x.date).toLocaleDateString(locale()) : ''}</Text>
        </View>
      ))}
      <Text style={[s.mut, { fontSize: 12 }]}>Fonte: Open Prices di Open Food Facts (ODbL).</Text>
    </View>
  );
}

// Link di affiliazione (14): compaiono solo se li accendi dal pannello (spenti di serie)
let cfgCache = null;
function AffiliateLink({ p }) {
  const { c } = useTheme(); const s = makeS(c);
  const [cfg, setCfg] = useState(cfgCache);
  useEffect(() => { if (!cfgCache) getAppConfig().then((x) => { cfgCache = x; setCfg(x); }).catch(() => {}); }, []);
  if (!cfg?.affiliate_enabled || !cfg?.affiliate_amazon_tag) return null;
  const q = encodeURIComponent(`${p.name} ${p.brand || ''}`.trim());
  return (
    <View style={{ gap: 4 }}>
      <Pressable style={s.act} onPress={() => Linking.openURL(`https://www.amazon.it/s?k=${q}&tag=${encodeURIComponent(cfg.affiliate_amazon_tag)}`)}>
        <Text style={s.actT}>Cercalo online</Text>
      </Pressable>
      <Text style={[s.mut, { fontSize: 12 }]}>Link affiliato: se compri, Celì può ricevere una piccola commissione, senza costi in più per te.</Text>
    </View>
  );
}

function Reviews({ ean }) {
  const { c } = useTheme(); const s = makeS(c);
  const { hidden } = useHidden();
  const [err, setErr] = useState('');
  const [all, setList] = useState([]);
  const list = visible(all, hidden);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const load = () => getReviews(ean).then(setList);
  useEffect(() => { load(); }, [ean]);
  const avg = list.length ? (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1).replace('.', ',') : null;
  const send = async () => {
    if (!rating) return;
    setErr('');
    try { await addReview(ean, rating, text.trim()); setRating(0); setText(''); load(); }
    catch (e) { setErr(e.message); }
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.h}>Recensioni {avg ? `· ${avg} ★ (${list.length})` : ''}</Text>
      <CommentGate>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setRating(n)} accessibilityLabel={`${n} stelle`} style={{ padding: 4 }}>
              <Text style={{ fontSize: 28, color: n <= rating ? c.deep : c.line }}>★</Text>
            </Pressable>
          ))}
        </View>
        <Input value={text} onChangeText={setText} maxLength={300} placeholder="Com'è? Sapore, consistenza, prezzo…" multiline />
        {!!err && <Text style={{ color: c.deep, fontWeight: '600' }}>{err}</Text>}
        <Pressable style={s.act} onPress={send}><Text style={s.actT}>Pubblica la recensione</Text></Pressable>
      </CommentGate>
      {list.map((r) => (
        <View key={r.id} style={{ gap: 2 }}>
          <View style={s.reason}>
            <Text style={{ fontWeight: '600' }}>{'★'.repeat(r.rating)}</Text>
            <Text style={{ flex: 1 }}>{r.text}</Text>
          </View>
          <ReportLink kind="product_review" id={r.id} author={r.user_id} mine={!!r.mia} />
        </View>
      ))}
    </View>
  );
}

// Messaggio per WhatsApp & co. con i punteggi e un link alla scheda web (letta dal catalogo, non dal messaggio)
function shareProduct(p, results) {
  const guest = Constants.expoConfig?.extra?.guestUrl || '';
  const link = guest ? guest.replace(/ospite\.html.*$/, `p.html?ean=${p.ean}`) : '';
  const righe = Object.entries(results).map(([m, r]) => `• ${t(MODES[m] || m)}: ${r.score == null ? t('dati insufficienti') : r.score + '%'} (${t(levelInfo(m, r.level).label)})`);
  const message = [`${p.name}${p.brand ? ` – ${p.brand}` : ''}`, ...righe, p.registro ? t('• Nel Registro nazionale: erogabile con buoni SSN') : null,
    t("Indicativo: controlla sempre l'etichetta."), link ? `${t('Scheda:')} ${link}` : null].filter(Boolean).join('\n');
  Share.share({ message }).catch(() => {});
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  name: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4, lineHeight: 31 },
  mut: { color: c.mut },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  card: { backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 6, ...ombra(c) },
  mode: { fontWeight: '600', fontSize: 15, color: c.deep },
  top: { flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 6 },
  h: { fontSize: 16, fontWeight: '600', marginTop: 10 },
  reason: { flexDirection: 'row', gap: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  actions: { gap: 8 },
  act: { backgroundColor: c.soft, borderRadius: 13, paddingVertical: 13, paddingHorizontal: 16, alignItems: 'center' },
  actT: { color: c.deep, fontWeight: '600' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 16, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16, textAlign: 'center' },
  warn: { fontSize: 13, color: c.mut, marginTop: 14 },
  msg: { padding: 24, fontSize: 16, textAlign: 'center' },
});
