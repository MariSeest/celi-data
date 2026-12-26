// Schermata "Fonti e avvertenze": tutte le fonti pubbliche usate dall'app e l'avviso di indipendenza.
import { ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import FontiUfficiali from '../src/components/FontiUfficiali';
import { FONTI_DATI } from '../src/fonti';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { DISCLAIMER_POINTS } from '../src/components/Disclaimer';

export default function Fonti() {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={[s.wrap, { paddingBottom: 16 + ins.bottom }]}>
      <Text style={{ fontSize: 15 }}>Alcune informazioni dell'app vengono da enti pubblici. Qui trovi il link a ogni fonte originale.</Text>
      <FontiUfficiali titolo="Celiachia, Registro nazionale e buoni SSN" chiavi={['registro', 'legge123', 'dm2018', 'ministero']} avviso={false} />
      <FontiUfficiali titolo="Richiami di prodotti alimentari" chiavi={['richiami']} avviso={false} />
      <FontiUfficiali titolo="Etichette, soglie di legge e additivi" chiavi={['reg828', 'reg1169', 'reg1924', 'efsa']} avviso={false} />
      <FontiUfficiali titolo="Gravidanza (card per il ristorante)" chiavi={['issToxo', 'issListeria']} avviso={false} />
      <FontiUfficiali titolo="Etichette all'estero" chiavi={['fsaAllergeni', 'fdaGlutine', 'caaAllergie']} />
      <View style={[s.box, { borderColor: c.line }]}>
        <Text style={{ fontWeight: '600' }}>Tabelle di composizione e classificazioni</Text>
        {FONTI_DATI.map(([nome, cit, lic]) => (
          <View key={nome}>
            <Text style={{ fontWeight: '600' }}>{nome}</Text>
            <Text style={{ color: c.mut, fontSize: 13 }}>{cit}</Text>
            <Text style={{ color: c.mut, fontSize: 12 }}>{`Licenza: ${lic}`}</Text>
          </View>
        ))}
        <Text style={{ color: c.mut, fontSize: 12, lineHeight: 17 }}>Le classificazioni vegano e vegetariano sono valutazioni di Celì per l'alimento semplice, non certificazioni. Celì non è affiliata né certificata da AIC o da AILI.</Text>
      </View>
      <Text style={{ fontWeight: '600', marginTop: 4 }}>Avvertenza</Text>
      {DISCLAIMER_POINTS.map((t, i) => <Text key={i} style={{ color: c.mut, lineHeight: 20 }}>• {t}</Text>)}
    </ScrollView>
  );
}

const s = StyleSheet.create({ wrap: { padding: 16, gap: 14 }, box: { borderWidth: 1, borderRadius: 20, padding: 12, gap: 10 } });
