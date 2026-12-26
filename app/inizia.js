// Percorso "Appena diagnosticato": 7 giorni per cominciare, con un promemoria al giorno.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { t } from '../src/i18n';
import { ensurePermission } from '../src/permissions';
import FontiUfficiali from '../src/components/FontiUfficiali';

const DAYS = [
  {
    t: 'Respira: si può fare',
    p: [
      "La celiachia si gestisce con la dieta senza glutine, per tutta la vita. Anche piccole quantità contano: non esiste \"solo un pochino\".",
      'Contengono glutine: frumento (grano, farro, spelta, khorasan/kamut), orzo, segale e triticale. L\'avena va bene solo se è etichettata senza glutine e se il tuo medico è d\'accordo.',
      'Sono naturalmente senza glutine: riso, mais, patate, legumi, carne, pesce, uova, latte, frutta e verdura non lavorati.',
    ],
    task: 'Scansiona 3 prodotti che hai in casa', go: '/',
  },
  {
    t: 'La cucina sicura',
    p: [
      'Il rischio più grande in casa sono le briciole. Usa un tostapane tuo (o i sacchetti appositi), uno scolapasta tuo e taglieri e mestoli di legno dedicati.',
      'Tieni barattoli separati per burro, marmellata e creme spalmabili: un coltello passato sul pane li contamina.',
      "Pulisci i piani prima di cucinare, prepara prima il piatto senza glutine, non riusare l'acqua della pasta né l'olio in cui hai fritto cibi impanati.",
    ],
    task: 'Prepara un ripiano solo per te',
  },
  {
    t: 'Cosa togliere dalla dispensa',
    p: [
      'Da togliere o tenere separati: farine, pane, pangrattato, pasta, biscotti, cereali, cracker, dadi e preparati che contengono glutine.',
      'Anche i barattoli aperti usati da tutti possono essere contaminati. Non serve buttare tutto: i prodotti chiusi puoi regalarli.',
      'Frutta, verdura, uova, carne e pesce freschi restano dove sono.',
    ],
    task: 'Controlla la dispensa con Celì', go: '/prodotti',
  },
  {
    t: "Leggere l'etichetta",
    p: [
      "Gli allergeni, glutine compreso, sono evidenziati nell'elenco degli ingredienti (in grassetto o in maiuscolo).",
      '"Senza glutine" in etichetta significa al massimo 20 mg di glutine per kg: è la soglia di legge in tutta l\'Unione Europea.',
      '"Può contenere tracce di glutine" è un avviso volontario del produttore: per un celiaco è meglio evitare. Attenzione al malto d\'orzo: contiene glutine.',
    ],
    task: 'Leggi 3 etichette insieme a Celì', go: '/', fonti: ['reg828', 'reg1169'],
  },
  {
    t: 'I buoni del Servizio Sanitario',
    p: [
      "Con la diagnosi confermata da un centro del Servizio Sanitario, la tua ASL ti riconosce l'esenzione per celiachia e un budget mensile per i prodotti senza glutine.",
      "L'importo dipende da età e sesso. Si spende per i prodotti del Registro nazionale del Ministero, in farmacie, negozi specializzati e supermercati convenzionati: le modalità cambiano da regione a regione.",
      "Chiedi alla tua ASL come attivarli (spesso basta la tessera sanitaria).",
    ],
    task: 'Cerca i tuoi prodotti nel Registro', go: '/registro', fonti: ['legge123', 'registro'],
  },
  {
    t: 'Mangiare fuori',
    p: [
      'Al ristorante di\' sempre che sei celiaca o celiaco, non "a dieta": cambia il modo in cui la cucina prepara il piatto.',
      "Chiedi pasta cotta in acqua pulita, niente fritti nell'olio comune, attenzione a salse, brodi e infarinature.",
      "I locali del circuito AIC hanno personale formato. Per gli amici che ti invitano c'è la guida \"Vieni a cena da me\".",
    ],
    task: 'Trova i locali vicino a te', go: '/locali',
  },
  {
    t: 'Non sei sola, non sei solo',
    p: [
      "L'Associazione Italiana Celiachia ha sezioni in ogni regione, con incontri e consigli pratici.",
      'Parla con il tuo medico dei controlli periodici e chiedi se i tuoi familiari stretti debbano fare il test.',
      "All'inizio è normale sentirsi stanchi o frustrati: se pesa troppo, chiedere aiuto è una buona idea.",
    ],
    task: 'Attiva gli avvisi su richiami e Registro', go: '/richiami',
  },
];

const KEY = 'percorso_inizia';

async function scheduleReminders() {
  const status = (await ensurePermission('notifications')) ? 'granted' : 'denied';
  if (status !== 'granted') return;
  for (let d = 1; d < DAYS.length; d++) {
    const date = new Date(); date.setDate(date.getDate() + d); date.setHours(9, 0, 0, 0);
    await Notifications.scheduleNotificationAsync({
      content: { title: t(`Giorno ${d + 1}: ${DAYS[d].t}`), body: t('Il tuo percorso senza glutine continua.'), data: { url: '/inizia' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  }
}

export default function Inizia() {
  const { c } = useTheme(); const s = makeS(c);
  const [st, setSt] = useState(null);   // { start, done: [indici] }
  const [open, setOpen] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      const o = v ? JSON.parse(v) : null; setSt(o);
      if (o) setOpen(Math.min(DAYS.length - 1, Math.floor((Date.now() - o.start) / 86400000)));
    });
  }, []);

  const save = (o) => { setSt(o); AsyncStorage.setItem(KEY, JSON.stringify(o)); };
  const start = async () => { save({ start: Date.now(), done: [] }); setOpen(0); scheduleReminders().catch(() => {}); };
  const toggle = (i) => save({ ...st, done: st.done.includes(i) ? st.done.filter((x) => x !== i) : [...st.done, i] });

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text>Una scoperta così può spaventare. In 7 giorni, pochi minuti al giorno, metti in ordine casa, spesa e abitudini.</Text>
      {!st ? (
        <Pressable style={s.btn} onPress={start}><Text style={s.btnT}>Inizia il percorso</Text></Pressable>
      ) : (
        <Text style={s.mut}>Completati {st.done.length} giorni su {DAYS.length}</Text>
      )}
      {DAYS.map((d, i) => {
        const done = st?.done.includes(i);
        return (
          <View key={i} style={[s.card, open === i && { borderColor: c.deep }]}>
            <Pressable onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[s.dot, { backgroundColor: done ? '#0b7a4b' : c.deep }]}><Text style={{ color: '#ffffff', fontWeight: '600' }}>{done ? '✓' : i + 1}</Text></View>
              <Text style={{ flex: 1, fontWeight: '600', fontSize: 16 }}>{d.t}</Text>
              <Text style={s.mut}>{open === i ? '−' : '+'}</Text>
            </Pressable>
            {open === i && (
              <View style={{ gap: 8, marginTop: 8 }}>
                {d.p.map((t, j) => <Text key={j}>{t}</Text>)}
                {d.fonti && <FontiUfficiali chiavi={d.fonti} />}
                <Text style={{ fontWeight: '600', marginTop: 4 }}>Da fare oggi: {d.task}</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {d.go && <Pressable style={s.small} onPress={() => router.push(d.go)}><Text style={{ color: c.deep, fontWeight: '600' }}>Apri</Text></Pressable>}
                  {st && <Pressable style={s.small} onPress={() => toggle(i)}><Text style={{ fontWeight: '600' }}>{done ? 'Segna da rifare' : 'Fatto'}</Text></Pressable>}
                </View>
              </View>
            )}
          </View>
        );
      })}
      <Text style={[s.mut, { fontSize: 13 }]}>Informazioni generali: non sostituiscono le indicazioni del tuo medico o del dietista.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  small: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: c.line },
});
