// Come funziona il buono per gli alimenti senza glutine. Regole generali nazionali:
// modalità e negozi convenzionati cambiano da Regione a Regione, quindi rimandiamo sempre alla propria ASL.
import { useEffect } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import FontiUfficiali from '../src/components/FontiUfficiali';
import { contaEvento } from '../src/api';

const PASSI = [
  ['La diagnosi', 'La celiachia (o la dermatite erpetiforme) va diagnosticata e certificata da uno specialista di una struttura del Servizio sanitario nazionale o accreditata; in molte Regioni solo dai "presidi di rete" per la celiachia.'],
  ['L\'esenzione 059', 'Con il certificato vai alla tua ASL (sportello o online). Ricevi l\'esenzione con codice 059, che vale per gli esami di controllo previsti e dà diritto agli alimenti senza glutine.'],
  ['Il budget mensile', 'Ogni mese hai un tetto di spesa che dipende da età e sesso (decreto del 10 agosto 2018). In quasi tutte le Regioni è caricato sulla tessera sanitaria o legato a un codice celiachia, al posto dei vecchi buoni di carta.'],
  ['Cosa puoi comprare', 'Solo i prodotti del Registro nazionale del Ministero della Salute: pane, pasta, pizza, farine e preparati, prodotti da forno e dolci, cereali per la colazione e piatti pronti specifici per celiaci. Non frutta, verdura, carne o prodotti naturalmente senza glutine.'],
  ['Dove', 'In farmacie, negozi specializzati e supermercati convenzionati con la tua Regione. Spesso puoi dividere il budget in più acquisti; quello che non usi di solito non passa al mese dopo.'],
  ['Scadenze', 'Controlla se la tua esenzione ha una data di scadenza: in Celì puoi impostare un promemoria 30 e 7 giorni prima. Se cambi Regione di residenza, chiedi alla nuova ASL come trasferire il budget.'],
];

export default function GuidaBuono() {
  const { c } = useTheme(); const s = makeS(c);
  useEffect(() => { contaEvento('buono_guida'); }, []);
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h1} accessibilityRole="header">Come funziona il buono</Text>
      <Text style={s.mut}>Le regole nazionali sono le stesse ovunque, ma modalità, negozi e app cambiano da Regione a Regione: per i dettagli vale quello che dice la tua ASL.</Text>
      {PASSI.map(([t, d], i) => (
        <View key={t} style={s.card}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{`${i + 1}. ${t}`}</Text>
          <Text style={s.mut}>{d}</Text>
        </View>
      ))}
      <Pressable style={s.btn} onPress={() => router.push('/registro')}><Text style={s.btnT}>Cerca nel Registro nazionale</Text></Pressable>
      <FontiUfficiali chiavi={['registro', 'legge123', 'dm2018']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
