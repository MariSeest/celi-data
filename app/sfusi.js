// Alimenti sfusi (frutta, verdura, carne, pane e formaggi al banco): niente codice a barre, li cerchi per nome.
// Valori nutrizionali: tabella CIQUAL (ANSES). Indicazioni su glutine e lattosio: nostre, indicative.
import { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { searchGenericFoods, searchAlimentiDieta } from '../src/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HealthNote from '../src/components/HealthNote';
import { dec1x } from '../src/format';

const fmt = dec1x;
const GL = { no: ['Senza glutine', '#0b7a4b'], si: ['Contiene glutine', '#d7263d'], forse: ['Dipende: controlla', '#ef7d22'] };
const DI = { si: ['Sì', '#0b7a4b'], no: ['No', '#d7263d'], verifica: ['Da verificare', '#ef7d22'] };
const LA = { no: ['Senza lattosio', '#0b7a4b'], poco: ['Poco lattosio (< 0,1 g)', '#2fa866'], si: ['Contiene lattosio', '#d7263d'], forse: ['Dipende: controlla', '#ef7d22'] };

export default function Sfusi() {
  const { c } = useTheme(); const s = makeS(c);
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  const [err, setErr] = useState(false);
  const [cercato, setCercato] = useState(false);
  const [dieta, setDieta] = useState([]);
  const ins = useSafeAreaInsets();
  useEffect(() => {
    const t = setTimeout(() => searchGenericFoods(q).then((r) => { setList(r); setErr(false); setCercato(true); }).catch(() => setErr(true)), 250);
    const t2 = setTimeout(() => searchAlimentiDieta(q).then(setDieta).catch(() => setDieta([])), 300);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [q]);
  const tag = ([label, color]) => <Text style={[s.tag, { backgroundColor: color }]}>{label}</Text>;
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={[s.wrap, { paddingBottom: 16 + ins.bottom }]} keyboardShouldPersistTaps="handled">
      <Input value={q} onChangeText={setQ} placeholder="Cerca: mela, riso, mozzarella…" autoFocus />
      <HealthNote />
      {err && <Text style={s.mut}>Serve la connessione per cercare gli alimenti sfusi.</Text>}
      {!err && cercato && list.length === 0 && (
        <Text style={s.mut}>{q.trim() ? `Nessun alimento sfuso trovato per "${q.trim()}". Prova con un'altra parola (es. "formaggio", "pane").` : 'L\'elenco degli alimenti sfusi non è disponibile in questo momento: riprova più tardi.'}</Text>
      )}
      {list.map((f) => (
        <View key={f.code} style={s.row}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{f.name_it}</Text>
          <View style={s.tags}>{GL[f.gluten] && tag(GL[f.gluten])}{LA[f.lactose] && tag(LA[f.lactose])}{f.milk && tag(['Contiene latte', '#8a8f98'])}</View>
          <Text style={s.mut}>{`Per 100 g: carboidrati ${fmt(f.carbs)} g · zuccheri ${fmt(f.sugars)} g · fibre ${fmt(f.fiber)} g`}</Text>
        </View>
      ))}
      {dieta.length > 0 && <Text style={{ fontWeight: '600', marginTop: 6 }}>Vegano e vegetariano</Text>}
      {dieta.map((f) => (
        <View key={f.id} style={s.row}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{f.nome}</Text>
          <View style={s.tags}>{DI[f.vegano] && tag([`Vegano: ${DI[f.vegano][0]}`, DI[f.vegano][1]])}{DI[f.vegetariano] && tag([`Vegetariano: ${DI[f.vegetariano][0]}`, DI[f.vegetariano][1]])}</View>
          <Text style={s.mut}>{[f.regione, f.categoria, f.caglio && `caglio: ${f.caglio}`].filter(Boolean).join(' · ')}</Text>
          {!!f.nota && <Text style={[s.mut, { fontSize: 12 }]}>{f.nota}</Text>}
          <Text style={[s.mut, { fontSize: 12 }]}>{`Fonte: ${f.fonte}`}</Text>
        </View>
      ))}
      {dieta.length > 0 && <Text style={[s.mut, { fontSize: 12 }]}>Indicazioni per l'alimento semplice, non per un prodotto confezionato o una ricetta: leggi sempre l'etichetta. Dettagli e licenze nella schermata Fonti.</Text>}
      <Text style={[s.mut, { fontSize: 12 }]}>"Senza glutine" vale per l'alimento al naturale: al banco, al forno o al ristorante può esserci contaminazione. Valori nutrizionali: ANSES, Table de composition nutritionnelle des aliments Ciqual (Licence Ouverte).</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  row: { borderBottomWidth: 1, borderColor: c.line, paddingVertical: 10, gap: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { color: '#fff', fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
});
