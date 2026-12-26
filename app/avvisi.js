// I miei avvisi (5): scegli cosa vuoi evitare e Celì te lo segnala in rosso nella scheda prodotto.
import { useEffect, useState } from 'react';
import { ScrollView, View, Switch, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { ALERTS, getAlertPrefs, setAlertPrefs } from '../src/health';

const DESC = {
  palma: 'Olio e grasso di palma o palmisto',
  edulcoranti: 'Aspartame, sucralosio, acesulfame, stevia, polioli (sorbitolo, maltitolo…)',
  nitriti: 'E249–E252, nei salumi e nella carne conservata',
  carne_pesce: 'Ingredienti di carne, pesce e gelatina animale',
  alcol: 'Ingredienti alcolici e bevande alcoliche',
};

export default function Avvisi() {
  const { c } = useTheme(); const s = makeS(c);
  const [prefs, setPrefs] = useState({});
  useEffect(() => { getAlertPrefs().then(setPrefs); }, []);
  const set = (k, v) => { const n = { ...prefs, [k]: v }; setPrefs(n); setAlertPrefs(n); };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Attiva quello che vuoi evitare: nella scheda del prodotto comparirà un avviso rosso. Le scelte restano sul telefono.</Text>
      {Object.entries(ALERTS).map(([k, a]) => (
        <View key={k} style={s.row}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '600', fontSize: 16 }}>{a.label}</Text><Text style={s.mut}>{DESC[k]}</Text></View>
          <Switch value={!!prefs[k]} onValueChange={(v) => set(k, v)} trackColor={{ true: c.deep }} accessibilityLabel={a.label} />
        </View>
      ))}
      <Text style={[s.mut, { marginTop: 10 }]}>Per allergeni e ingredienti specifici (nichel, sorbitolo, fruttosio…) usa anche "Ingredienti da evitare" in Altro.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 4, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line },
  mut: { color: c.mut },
});
