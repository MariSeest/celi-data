// Adatta una ricetta: incolli gli ingredienti, Celì segna quelli a rischio per i tuoi profili e propone
// cosa usare al loro posto. Regole fisse, nessuna IA: le sostituzioni vanno sempre scelte con la dicitura giusta.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { scoreProduct, MODES } from '../src/score';
import { adattaRicetta } from '../src/ricetteUtil';
import { addToList } from '../src/lists';
import { contaEvento } from '../src/api';

export default function Adatta() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const [testo, setTesto] = useState('');
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const vai = () => {
    const righe = testo.split(/\n|,(?![^()]*\))/).map((x) => x.trim()).filter(Boolean);
    if (!righe.length) return;
    contaEvento('ricetta_adattata');
    setRes(adattaRicetta(righe, modes).map((x) => ({
      ...x,
      rischio: modes.filter((m) => { const k = scoreProduct({ ingredients: [x.riga.toLowerCase()] }, m); return k && ['D', 'E'].includes(k.level); }),
    })));
    setMsg('');
  };
  const spesa = async () => {
    const lista = res.map((x) => (x.cambi[0] ? x.cambi[0].split(' (')[0] : x.riga));
    for (const n of lista) await addToList({ name: n.slice(0, 80) });
    setMsg(`${lista.length} voci aggiunte alla lista della spesa.`);
  };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.mut}>{`Incolla gli ingredienti di una ricetta qualsiasi, uno per riga. Controllo per: ${modes.map((m) => MODES[m]).join(', ')}.`}</Text>
      <Input value={testo} onChangeText={setTesto} multiline style={{ minHeight: 140 }} placeholder={'200 g farina 00\n2 uova\n100 ml latte\n50 g burro'} />
      <Pressable style={s.btn} onPress={vai}><Text style={s.btnT}>Adatta</Text></Pressable>
      {res && res.map((x, i) => (
        <View key={i} style={[s.card, (x.cambi.length || x.rischio.length) && { borderLeftWidth: 4, borderLeftColor: '#d7263d' }]}>
          <Text style={{ fontWeight: '600' }}>{x.riga}</Text>
          {x.cambi.map((cb) => <Text key={cb} style={{ color: '#0b7a4b' }}>{`→ ${cb}`}</Text>)}
          {!x.cambi.length && x.rischio.length > 0 && <Text style={{ color: '#d7263d' }}>{`Da evitare per: ${x.rischio.map((m) => MODES[m]).join(', ')}. Cerca la versione adatta.`}</Text>}
          {!x.cambi.length && !x.rischio.length && <Text style={s.mut}>Nessun cambio necessario: controlla comunque l'etichetta.</Text>}
        </View>
      ))}
      {res && <Pressable style={s.btnO} onPress={spesa}><Text style={{ color: c.deep, fontWeight: '600' }}>Versione adattata alla lista della spesa</Text></Pressable>}
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      <Text style={[s.mut, { fontSize: 12 }]}>Le sostituzioni sono indicazioni generali: per celiachia e allergie usa solo prodotti con la dicitura giusta in etichetta.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 4 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 1.5, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
});
