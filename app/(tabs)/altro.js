// Menu "Altro": tutte le funzioni secondarie e il tema.
import { ScrollView, View, Pressable, Switch, StyleSheet, Linking, LayoutAnimation, AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import Icon from '../../src/components/Icon';
import { useTheme, ombra } from '../../src/theme';
import Text, { Input } from '../../src/Text';
import { usePremium } from '../../src/purchases';
import { useEffect, useState } from 'react';
import { useLang, LANGS, t as tr } from '../../src/i18n';
import { getPriceAlerts, setPriceAlerts } from '../../src/api';
import { registerPush } from '../../src/push';
import { getDataSaver, setDataSaver } from '../../src/datasaver';
import { testRemindersAvailable, getTestRemindersOff, setTestRemindersOff } from '../../src/testReminders';
import { useModoUso, setModoUso } from '../../src/modoUso';
import { rivediTutorial } from '../../src/components/Tutorial';
import { Alert } from 'react-native';

// Raggruppate per argomento, nell'ordine in cui servono. Ogni gruppo è un menu a tendina: se ne apre uno alla volta.
// [titolo, icona, riassunto, voci]; ogni voce: [nome, descrizione, indirizzo, solo Premium]
const SEZIONI = [
  ['Tu e la famiglia', 'users', 'Profilo, famiglia, avvisi e ingredienti da evitare', [
    ['Il mio profilo', 'Cosa controlla Celì per te, famiglia e bambini', '/profilo', false],
    ['Accessibilità', 'Caratteri, colori per daltonici, vibrazione, voce, animazioni', '/accessibilita', false],
    ['Profili famiglia', 'Chi è celiaco, chi intollerante al lattosio', '/famiglia', true],
    ['I miei avvisi', 'Olio di palma, edulcoranti, nitriti, carne e pesce, alcol', '/avvisi', false],
    ['Ingredienti da evitare', 'Sorbitolo, nichel, fruttosio…: ti avvisiamo noi', '/evitare', false],
    ['Il tuo account', 'Collega un\'email per non perdere i dati cambiando telefono', '/account', false],
  ]],
  ['Fare la spesa', 'cart', 'Supermercato, lista, carrello, etichette e sfusi', [
    ['Spesa al supermercato', 'Dalla lista al carrello: controllo per tutta la famiglia e riepilogo', '/supermercato', false],
    ['Lista della spesa', 'Controllata in automatico, condivisibile', '/spesa', false],
    ['Spesa ricorrente', 'I prodotti di ogni settimana, ricontrollati e in lista con un tocco', '/ricorrente', false],
    ['Modalità carrello', 'Scansiona tutta la spesa e vedi il semaforo', '/carrello', true],
    ['Analizza un\'etichetta', 'Una foto degli ingredienti, anche senza codice e offline', '/etichetta', false],
    ['Alimenti sfusi', 'Frutta, verdura, carne e formaggi al banco', '/sfusi', false],
    ['Additivi', 'Cerca per sigla o per nome: a cosa servono e quanta attenzione meritano', '/additivi', false],
    ['Novità vicino a te', 'Prodotti adatti trovati nella tua città, ogni settimana', '/novita', true],
  ]],
  ['I tuoi prodotti', 'package', 'Cronologia, richiami, dispensa e statistiche', [
    ['Cronologia', 'I prodotti che hai scansionato (illimitata con Premium)', '/cronologia', false],
    ['I miei prodotti sicuri', 'Quelli adatti che compri più spesso, con avvisi di richiamo e ricetta cambiata', '/sicuri', false],
    ['Richiami', 'Avvisi sui prodotti che hai salvato e in dispensa', '/richiami', false],
    ['Mai più', 'I prodotti che ti hanno fatto stare male: avviso rosso se li riscansioni', '/mai-piu', false],
    ['Dispensa', 'Scadenze sotto controllo e ricette con quello che hai', '/dispensa', true],
    ['Le tue statistiche', 'Quanto scansioni, cosa trovi, il tuo aiuto alla community', '/statistiche', false],
  ]],
  ['Buoni e Registro', 'ticket', 'Come usare il buono SSN e i prodotti erogabili', [
    ['Come funziona il buono', 'Passo per passo: tetti, negozi e cosa si può comprare', '/guida-buono', false],
    ['Registro nazionale senza glutine', 'I prodotti erogabili del Ministero, con novità e rimossi', '/registro', false],
    ['Caccia ai codici', 'Trova i prodotti del Registro e scala la classifica', '/caccia', false],
  ]],
  ['In cucina', 'utensils', 'Ricette, menu della settimana e carboidrati', [
    ['Va bene per tutti?', 'Ospiti a cena o una festa: ricetta e spesa controllate per tutti insieme', '/ospiti', false],
    ['Ricettario', 'Ricette della community, controllate per te', '/ricette', false],
    ['Menu della settimana', 'Pranzi e cene, con gli ingredienti in lista della spesa', '/settimana', false],
    ['Adatta una ricetta', 'Incolli gli ingredienti, Celì propone cosa usare al loro posto', '/adatta', false],
    ['Cosa cucino?', 'Dallo scontrino a ricette senza glutine o lattosio', '/cucina', false],
    ['Conta carboidrati', 'Il totale dei carboidrati del tuo pasto', '/carboidrati', false],
    ['Zuccheri e carboidrati', 'Zuccheri e carboidrati dei prodotti, per tipo di diabete', '/diabete', false],
  ]],
  ['Fuori casa e in viaggio', 'globe', 'Ristorante, estero, emergenze e cene dagli amici', [
    ['Card per il ristorante', 'Allergie, intolleranze e gravidanza in 5 lingue, per te e per chi vuoi', '/card', false],
    ['Scansiona il menù', 'Al ristorante o in mensa: piatti a rischio e cosa chiedere', '/menu', true],
    ['Vieni a cena da me', 'Una guida da mandare a chi ti ospita', '/cena', false],
    ['In viaggio', 'Scegli il paese: card, parole in etichetta, kit di emergenza e dati offline', '/viaggio-paese', false],
    ['All\'estero', 'Come si scrivono glutine, latte e tracce in 9 paesi', '/estero', false],
    ['Card per il viaggio', '"Sono celiaco" in 11 lingue, anche offline', '/viaggio', false],
    ['Kit di emergenza', 'Cosa mangiare in autogrill, stazione o aeroporto, anche offline', '/emergenza', false],
  ]],
  ['Salute e guide', 'stethoscope', 'Nuova diagnosi, glossario, diario e fonti', [
    ['Appena diagnosticato?', 'Un percorso di 7 giorni per iniziare senza ansia', '/inizia', false],
    ['Ingredienti a rischio', 'Glossario offline: malto, caseina, avena e gli altri', '/glossario', false],
    ['Ho mangiato glutine per sbaglio', 'Cosa fare nelle ore successive e quando chiamare il 112', '/sbaglio', false],
    ['Diario alimentare', 'Cosa hai mangiato e come stai, per il medico', '/diario', true],
    ['Fonti ufficiali e avvertenze', 'Ministero della Salute, norme UE, EFSA: i link alle fonti originali', '/fonti', false],
  ]],
  ['Community', 'handshake', 'Completa i prodotti, domande, inviti e badge', [
    ['Completa i prodotti', 'Fotografa gli ingredienti che mancano: prima quelli che hai in casa', '/completa', false],
    ['Chiedi alla community', 'Un dubbio su un\'etichetta? Rispondono altre persone di Celì', '/chiedi', false],
    ['Chiedi al produttore', 'Le domande che hai fatto alle aziende e le loro risposte', '/produttore', false],
    ['Invita e ricevi Premium', '7 giorni di Premium a te e a chi inviti', '/invita', false],
    ['I tuoi badge', 'Prodotti aggiunti, verificati, negozi segnalati', '/badge', false],
    ['Community su Telegram', 'Prodotti, locali, ricette e novità dell\'app', 'https://t.me/celiapp_it', false],
    ['Proponi idee e segnala bug', 'Vota le funzioni e scrivici', '/feedback', false],
    ['Regole della community', 'Cosa si può pubblicare, segnalazioni e sospensioni', 'https://celiapp.it/termini.html#community', false],
  ]],
  ['Dati e privacy', 'lock', 'Backup, cambio telefono, notifiche e privacy', [
    ['Backup delle impostazioni', 'Profili e preferenze salvati nel tuo account', '/backup', false],
    ['Passa i profili a un altro telefono', 'Con un link, senza account e senza passare dal server', '/trasferisci', false],
    ['Notifiche', 'Tutte le notifiche ricevute, anche quelle chiuse', '/notifiche', false],
    ['Privacy e dati', 'Scarica o cancella i tuoi dati, anche solo in parte', '/privacy', false],
    ['Info e diagnostica', 'Versione, stato del server e registro errori da mandare a Lù', '/diagnostica', false],
  ]],
];
const IMPOSTAZIONI = 'Impostazioni';
// Icona di ogni funzione nei riquadri
const ICONE = {
  '/profilo': 'user', '/famiglia': 'users', '/avvisi': 'bell', '/evitare': 'ban', '/account': 'shield',
  '/supermercato': 'cart', '/spesa': 'list', '/ricorrente': 'history', '/produttore': 'factory', '/carrello': 'scan', '/etichetta': 'camera', '/sfusi': 'apple', '/additivi': 'flask', '/novita': 'news',
  '/cronologia': 'history', '/sicuri': 'heart', '/richiami': 'alert', '/mai-piu': 'ban', '/dispensa': 'package', '/statistiche': 'chart',
  '/guida-buono': 'ticket', '/registro': 'clipboard', '/caccia': 'flag',
  '/ospiti': 'users', '/ricette': 'utensils', '/settimana': 'calendar', '/adatta': 'note', '/cucina': 'flame', '/carboidrati': 'droplet', '/diabete': 'pulse',
  '/card': 'idcard', '/menu': 'file', '/cena': 'gift', '/viaggio-paese': 'compass', '/estero': 'globe', '/viaggio': 'compass', '/emergenza': 'bag',
  '/inizia': 'graduation', '/glossario': 'wheat', '/sbaglio': 'stethoscope', '/diario': 'checklist', '/fonti': 'database',
  '/completa': 'upload', '/chiedi': 'message', '/invita': 'mail', '/badge': 'check-circle', 'https://t.me/celiapp_it': 'telegram', '/feedback': 'bulb', 'https://celiapp.it/termini.html#community': 'shield',
  '/backup': 'cloud', '/trasferisci': 'smartphone', '/notifiche': 'bell', '/accessibilita': 'eye', '/privacy': 'lock', '/diagnostica': 'bug',
};
// ricerca senza accenti e maiuscole: "eta" trova anche "età"
const semplice = (x) => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function Altro() {
  const { c, dark, toggle } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const { lang, setLang } = useLang();
  const [promemoria, setPromemoria] = useState(true);
  useEffect(() => { if (testRemindersAvailable) getTestRemindersOff().then((off) => setPromemoria(!off)); }, []);
  const [prezzi, setPrezzi] = useState(false);
  const [saver, setSaver] = useState(true);
  const modoUso = useModoUso();
  useEffect(() => { getDataSaver().then(setSaver); }, []);
  useEffect(() => { getPriceAlerts().then(setPrezzi).catch(() => {}); }, []);
  const togglePrezzi = async (v) => {
    if (v && !premium) { router.push('/premium'); return; }
    setPrezzi(v);
    try {
      if (v) await registerPush();
      await setPriceAlerts(v);
    } catch { setPrezzi(!v); }
  };
  // Menu a tendina: se ne apre uno alla volta. Con "riduci movimento" si apre senza animazione.
  const [aperta, setAperta] = useState(null);
  const [cerca, setCerca] = useState('');
  const [ridotto, setRidotto] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setRidotto).catch(() => {}); }, []);
  const apri = (titolo) => {
    if (!ridotto) LayoutAnimation.configureNext(LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
    setAperta((x) => (x === titolo ? null : titolo));
  };
  const vai = (href) => (href.startsWith('https://') ? Linking.openURL(href) : router.push(href));
  const q = semplice(cerca.trim());
  const trovate = q.length < 2 ? [] : SEZIONI.flatMap(([sez, , , voci]) => voci.filter(([t, d]) => semplice(`${t} ${d} ${tr(t, lang)} ${tr(d, lang)}`).includes(q)).map((v) => [...v, sez]));

  const voce = ([t, d, href, pro, sez], i) => (
    <Pressable key={href} style={({ pressed }) => [s.voce, i > 0 && s.sep, pressed && { opacity: 0.6 }]} onPress={() => vai(href)} accessibilityRole={href.startsWith('https://') ? 'link' : 'button'}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>{t}{pro && !premium ? '  · Premium' : ''}</Text>
        <Text style={[s.mut, { fontSize: 13 }]}>{sez ? `${sez} · ${d}` : d}</Text>
      </View>
      <Icon name="chevron" size={16} color={c.mut} />
    </Pressable>
  );
  // Riquadro: icona in un quadrato rosa e nome sotto; la descrizione resta per i lettori di schermo
  const riquadro = ([t, d, href, pro]) => (
    <Pressable key={href} onPress={() => vai(href)} style={({ pressed }) => [s.riq, pressed && { opacity: 0.6, transform: [{ scale: 0.97 }] }]}
      accessibilityRole={href.startsWith('https://') ? 'link' : 'button'} accessibilityLabel={tr(t, lang)} accessibilityHint={`${tr(d, lang)}${pro && !premium ? ' · Premium' : ''}`}>
      <View style={s.riqIco}>
        <Icon name={ICONE[href] || 'chevron'} size={22} color={c.deep} strokeWidth={1.7} />
        {pro && !premium && <View style={s.lucchetto}><Icon name="lock" size={10} color={c.onDeep} strokeWidth={2.2} /></View>}
      </View>
      <Text style={s.riqT} numberOfLines={2}>{t}</Text>
    </Pressable>
  );
  const testata = (titolo, icona, riassunto, n) => {
    const on = aperta === titolo;
    return (
      <Pressable onPress={() => apri(titolo)} style={({ pressed }) => [s.testa, pressed && { opacity: 0.7 }]}
        accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityHint={on ? 'Chiude il menu' : 'Apre il menu'}>
        <View style={[s.tile, on && { backgroundColor: c.deep }]}><Icon name={icona} size={20} color={on ? c.onDeep : c.deep} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 17 }} accessibilityRole="header">{titolo}</Text>
          <Text style={[s.mut, { fontSize: 13 }]} numberOfLines={1}>{riassunto}</Text>
        </View>
        {n != null && <Text style={[s.mut, { fontSize: 13 }]}>{n}</Text>}
        <View style={{ transform: [{ rotate: on ? '90deg' : '0deg' }] }}><Icon name="chevron" size={18} color={on ? c.deep : c.mut} /></View>
      </Pressable>
    );
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => router.push('/profilo')} style={({ pressed }) => [s.profilo, pressed && { opacity: 0.8 }]} accessibilityRole="button">
        <View style={s.avatar}><Icon name="user" size={24} color={c.onDeep} strokeWidth={1.8} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.4 }}>Il mio profilo</Text>
          {premium
            ? <View style={s.badge}><Text style={{ color: c.deep, fontWeight: '700', fontSize: 12 }}>Premium</Text></View>
            : <Text style={[s.mut, { fontSize: 13 }]}>Cosa controlla Celì per te e la tua famiglia</Text>}
        </View>
        <Icon name="chevron" size={18} color={c.mut} />
      </Pressable>
      {!premium && (
        <Pressable onPress={() => router.push('/premium')} style={({ pressed }) => [s.premium, pressed && { opacity: 0.85 }]} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', fontSize: 17, color: c.onDeep }}>Celì Premium</Text>
            <Text style={{ color: c.onDeep, opacity: 0.9, fontSize: 13 }}>Offline, famiglia, dispensa, menù e lista condivisa</Text>
          </View>
          <Icon name="chevron" size={18} color={c.onDeep} />
        </Pressable>
      )}

      <Input value={cerca} onChangeText={setCerca} placeholder="Cerca una funzione (es. dispensa, buono, estero)" style={s.cerca}
        accessibilityLabel="Cerca una funzione" returnKeyType="search" clearButtonMode="while-editing" />

      {q.length >= 2 ? (
        trovate.length ? <View style={s.gruppo}>{trovate.map(voce)}</View>
          : <Text style={[s.mut, { textAlign: 'center', marginTop: 12 }]}>Nessuna funzione trovata con "{cerca.trim()}".</Text>
      ) : (
        <View style={{ gap: 22 }}>
          {SEZIONI.map(([titolo, , , voci]) => (
            <View key={titolo} style={{ gap: 10 }}>
              <Text style={s.sezione} accessibilityRole="header">{titolo}</Text>
              <View style={s.griglia}>{voci.map(riquadro)}</View>
            </View>
          ))}

          <View style={s.blocco}>
            {testata(IMPOSTAZIONI, 'wrench', 'Lingua, tema, modo d\'uso, dati e avvisi', null)}
            {aperta === IMPOSTAZIONI && (
            <View style={s.dentro}>
      <View style={[s.row, { flexDirection: 'column', alignItems: 'stretch', borderTopWidth: 0 }]}>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>Lingua · Language</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {LANGS.map(([k, l]) => (
            <Pressable key={k} onPress={() => setLang(k)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: lang === k ? c.deep : c.line, backgroundColor: lang === k ? c.deep : 'transparent' }}>
              <Text style={{ color: lang === k ? c.onDeep : c.ink, fontWeight: '600' }}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Pressable style={s.row} onPress={async () => { await rivediTutorial(); Alert.alert('Tutorial', 'Le schede di spiegazione ricompariranno la prossima volta che apri ogni funzione.'); }} accessibilityRole="button">
        <Text style={{ flex: 1, fontWeight: '600', fontSize: 16 }}>Rivedi i tutorial</Text>
        <Icon name="chevron" size={16} color={c.mut} />
      </Pressable>
      <Pressable style={s.row} onPress={() => router.push('/bambino-attiva')} accessibilityRole="button">
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{`Modalità bambino${premium ? '' : '  · Premium'}`}</Text>
          <Text style={s.mut}>Tutta l'app azzurra con faccine e peluche: il bambino scansiona qualsiasi cibo. Per uscire serve il tuo PIN</Text>
        </View>
        <Icon name="chevron" size={16} color={c.mut} />
      </Pressable>
      <View style={s.row}>
        <Text style={{ flex: 1, fontWeight: '600', fontSize: 16 }}>Tema scuro</Text>
        <Switch value={dark} onValueChange={toggle} trackColor={{ true: c.deep }} />
      </View>
      <View style={[s.row, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
        <Text style={{ fontWeight: '600', fontSize: 16 }}>Modo d'uso</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[['guidata', 'Guidato', 'Con spiegazioni, per chi inizia'], ['rapida', 'Rapido', 'Solo l\'essenziale']].map(([k, l, d]) => (
            <Pressable key={k} onPress={() => setModoUso(k)} style={{ flex: 1, borderWidth: 1.5, borderColor: modoUso === k ? c.deep : c.line, borderRadius: 12, padding: 10 }} accessibilityRole="radio" accessibilityState={{ checked: modoUso === k }}>
              <Text style={{ fontWeight: '600', color: modoUso === k ? c.deep : c.ink }}>{l}</Text>
              <Text style={[s.mut, { fontSize: 13 }]}>{d}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>Risparmio dati</Text>
          <Text style={s.mut}>Con la rete mobile le foto dei prodotti sono più piccole; in alta qualità solo con il Wi-Fi</Text>
        </View>
        <Switch value={saver} onValueChange={(v) => { setSaver(v); setDataSaver(v); }} trackColor={{ true: c.deep }} />
      </View>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{`Avvisi di prezzo${premium ? '' : '  · Premium'}`}</Text>
          <Text style={s.mut}>Una notifica quando qualcuno segnala un prezzo più basso per un prodotto che hai salvato</Text>
        </View>
        <Switch value={prezzi && premium} onValueChange={togglePrezzi} trackColor={{ true: c.deep }} />
      </View>
      {testRemindersAvailable && (
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', fontSize: 16 }}>Promemoria del test</Text>
            <Text style={s.mut}>3 notifiche al giorno per 14 giorni, per ricordarti di aprire Celì. Grazie per il tuo aiuto!</Text>
          </View>
          <Switch value={promemoria} onValueChange={(v) => { setPromemoria(v); setTestRemindersOff(!v); }} trackColor={{ true: c.deep }} />
        </View>
      )}
            </View>
            )}
          </View>
        </View>
      )}
      <Text style={[s.mut, { marginTop: 18, fontSize: 13 }]}>Celì non è affiliata né certificata dall'Associazione Italiana Celiachia (AIC) né dall'Associazione Italiana Latto-Intolleranti (AILI). Spiga Barrata e Prontuario AIC sono indicati solo come informazioni presenti sull'etichetta o nelle fonti pubbliche. Le informazioni si basano sulle etichette e non sostituiscono il parere del medico.</Text>
      <Text style={[s.mut, { marginTop: 10, fontSize: 13 }]}>© 2026 Maria Luisa Mele. Il nome Celì, il logo, la grafica, i testi e il codice dell'app sono protetti dal diritto d'autore: è vietato copiarli, decompilare l'app o estrarne i dati in modo automatico. Dati di Open Food Facts e OpenStreetMap con licenza ODbL.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 32, gap: 12 },
  profilo: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
  avatar: { width: 56, height: 56, borderRadius: 18, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', backgroundColor: c.soft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  premium: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.deep, borderRadius: 18, padding: 16 },
  cerca: { backgroundColor: c.soft, borderRadius: 13, paddingHorizontal: 16, minHeight: 48, fontSize: 16, borderWidth: 0 },
  sezione: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
  griglia: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  riq: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  riqIco: { width: 56, height: 56, borderRadius: 18, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' },
  riqT: { fontSize: 12, fontWeight: '700', textAlign: 'center', lineHeight: 15 },
  lucchetto: { position: 'absolute', top: -3, right: -3, width: 18, height: 18, borderRadius: 9, backgroundColor: c.deep, borderWidth: 2, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' },
  blocco: { backgroundColor: c.card, borderRadius: 18, overflow: 'hidden', ...ombra(c) },
  testa: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14, minHeight: 68 },
  tile: { width: 40, height: 40, borderRadius: 13, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' },
  dentro: { paddingHorizontal: 14, paddingLeft: 66, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  gruppo: { backgroundColor: c.card, borderRadius: 18, paddingHorizontal: 14, ...ombra(c) },
  voce: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line, minHeight: 60 },
  mut: { color: c.mut },
});
