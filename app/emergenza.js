// Kit di emergenza offline: cosa cercare in autogrill, stazione o all'estero quando non c'è niente di dedicato.
// Sono categorie di alimenti naturalmente senza glutine o di solito sicuri: l'etichetta va controllata lo stesso.
import { useEffect } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { contaEvento } from '../src/api';

const GRUPPI = [
  ['Di solito sicuri', '#0b7a4b', [
    ['Frutta fresca intera', 'Mela, banana, arancia: da sbucciare o lavare, senza rischio di contaminazione.'],
    ['Yogurt bianco naturale', 'Quello semplice, senza cereali né biscotti aggiunti. Controlla l\'etichetta.'],
    ['Formaggi stagionati a pezzo', 'Parmigiano Reggiano e Grana Padano sono naturalmente senza glutine.'],
    ['Frutta secca al naturale', 'Non tostata né salata: leggi le tracce sulla confezione.'],
    ['Acqua, succhi di frutta, latte', 'Le bevande semplici non contengono glutine.'],
    ['Gallette di riso o di mais', 'Scegli quelle con la dicitura "senza glutine".'],
    ['Cioccolato fondente semplice', 'Senza ripieni, wafer o cereali; controlla le tracce.'],
  ]],
  ['Chiedi o controlla bene', '#b7791f', [
    ['Patatine in busta', 'Spesso senza glutine, ma alcune sono aromatizzate con malto o farine.'],
    ['Salumi confezionati', 'Molti sono senza glutine; quelli affettati al banco hanno rischio di contaminazione.'],
    ['Insalate pronte', 'Attenzione a crostini, cereali e condimenti nella confezione.'],
    ['Gelati', 'Il gusto può andare bene, il cono e le granelle no.'],
  ]],
  ['Da evitare se non c\'è la dicitura', '#d7263d', [
    ['Panini, piadine, toast, pizza', 'Anche se "farciti con ingredienti sicuri".'],
    ['Fritti', 'Spesso nello stesso olio di prodotti impanati.'],
    ['Zuppe e piatti pronti', 'Possono avere farina, dado o pane.'],
    ['Birra', 'Solo quella con la dicitura "senza glutine".'],
  ]],
];

export default function Emergenza() {
  const { c } = useTheme(); const s = makeS(c);
  useEffect(() => { contaEvento('emergenza'); }, []);
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Per l'autogrill, la stazione, l'aereo o un paese straniero. Funziona senza rete. Valgono sempre le etichette: queste sono indicazioni generali per chi è celiaco.</Text>
      {GRUPPI.map(([t, col, voci]) => (
        <View key={t} style={{ gap: 8 }}>
          <Text style={{ fontWeight: '600', fontSize: 17, color: col }}>{t}</Text>
          {voci.map(([n, d]) => (
            <View key={n} style={[s.card, { borderLeftColor: col }]}>
              <Text style={{ fontWeight: '600' }}>{n}</Text>
              <Text style={s.mut}>{d}</Text>
            </View>
          ))}
        </View>
      ))}
      <Text style={[s.mut, { fontSize: 12 }]}>Con allergie diverse dal glutine (latte, frutta a guscio…) alcune voci "di solito sicure" non lo sono: controlla sempre gli allergeni.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 14 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 4, borderLeftWidth: 4 },
});
