// "Cosa cucino?": foto dello scontrino -> alimenti -> ricette senza glutine / senza lattosio / entrambi.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Linking, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { takePhoto, readText, parseReceipt } from '../src/ocr';
import { foodsFromReceipt, suggest, webSearchUrl, SEED_RECIPES, ALL_FOODS } from '../src/cucina';
import { getRecipes } from '../src/api';
import { useModes } from '../src/mode';

const DIETS = [['glutine', 'Senza glutine'], ['lattosio', 'Senza lattosio'], ['entrambi', 'Entrambi']];

export default function Cucina() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const params = useLocalSearchParams();
  const [foods, setFoods] = useState(params.foods ? String(params.foods).split(',') : []);
  const [diet, setDiet] = useState(modes.includes('glutine') && modes.includes('lattosio') ? 'entrambi' : modes.includes('lattosio') ? 'lattosio' : 'glutine');
  const [recipes, setRecipes] = useState(SEED_RECIPES);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  useEffect(() => { getRecipes().then((r) => setRecipes([...SEED_RECIPES, ...r])).catch(() => {}); }, []);

  const shoot = async () => {
    try {
      const uri = await takePhoto(); if (!uri) return;
      setBusy(true);
      const f = foodsFromReceipt(parseReceipt(await readText(uri)));
      setFoods([...new Set([...foods, ...f])]);
    } catch {} finally { setBusy(false); }
  };
  const toggle = (f) => setFoods(foods.includes(f) ? foods.filter((x) => x !== f) : [...foods, f]);
  const list = foods.length ? suggest(recipes, foods, diet) : [];

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text>Fotografa lo scontrino della spesa: Celì trova gli alimenti e ti propone ricette adatte.</Text>
      {busy ? <ActivityIndicator size="large" color={c.deep} /> : (
        <Pressable style={s.btn} onPress={shoot}><Text style={s.btnT}>Fotografa lo scontrino</Text></Pressable>
      )}

      <Text style={s.h}>Ricette</Text>
      <View style={s.seg}>
        {DIETS.map(([k, l]) => (
          <Pressable key={k} onPress={() => setDiet(k)} style={[s.segB, diet === k && s.segOn]} accessibilityRole="radio" accessibilityState={{ selected: diet === k }}>
            <Text style={diet === k ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={s.h}>Alimenti {foods.length ? `(${foods.length})` : ''}</Text>
      <Text style={s.mut}>Tocca per togliere o aggiungere.</Text>
      <View style={s.chips}>
        {(all ? ALL_FOODS : [...new Set([...foods, ...ALL_FOODS.slice(0, 12)])]).map((f) => (
          <Pressable key={f} onPress={() => toggle(f)} style={[s.chip, foods.includes(f) && s.on]}>
            <Text style={foods.includes(f) ? { color: c.onDeep, fontWeight: '600' } : null}>{f}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setAll(!all)} style={s.chip}><Text style={{ color: c.deep, fontWeight: '600' }}>{all ? 'Meno' : 'Altri…'}</Text></Pressable>
      </View>

      {foods.length > 0 && (
        <>
          <Text style={s.h}>Puoi cucinare</Text>
          {list.length === 0 && <Text style={s.mut}>Nessuna ricetta di Celì con questi alimenti: prova la ricerca sul web qui sotto.</Text>}
          {list.slice(0, 15).map((r) => (
            <View key={r.id} style={s.card}>
              <Pressable onPress={() => setOpen(open === r.id ? null : r.id)}>
                <Text style={{ fontWeight: '600', fontSize: 16 }}>{r.title}{r.minutes ? ` · ${r.minutes} min` : ''}</Text>
                <Text style={{ color: '#0b7a4b', fontWeight: '600' }}>Hai: {r.hit.join(', ')}</Text>
                {r.missing.length > 0 && <Text style={s.mut}>Ti manca: {r.missing.join(', ')}</Text>}
              </Pressable>
              {open === r.id && (
                <View style={{ gap: 6, marginTop: 6 }}>
                  <Text style={{ fontWeight: '600' }}>Ingredienti</Text>
                  <Text>{r.ingredients.join(', ')}</Text>
                  <Text style={{ fontWeight: '600' }}>Preparazione</Text>
                  <Text>{r.steps}</Text>
                </View>
              )}
            </View>
          ))}
          <Text style={s.h}>Altre idee dal web</Text>
          <Pressable style={s.act} onPress={() => Linking.openURL(webSearchUrl(foods, diet))}><Text style={s.actT}>Cerca ricette sul web</Text></Pressable>
          <Pressable style={s.act} onPress={() => Linking.openURL(webSearchUrl(foods, diet, 'giallozafferano.it'))}><Text style={s.actT}>Cerca su GialloZafferano</Text></Pressable>
          <Text style={s.mut}>Le ricette del web non sono controllate da Celì: verifica gli ingredienti, e usa prodotti adatti (per esempio pasta e farine senza glutine).</Text>
        </>
      )}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut, fontSize: 13 },
  h: { fontWeight: '600', fontSize: 17, marginTop: 8 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  seg: { flexDirection: 'row', gap: 6 },
  segB: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: c.line },
  segOn: { backgroundColor: c.deep, borderColor: c.deep },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 12, gap: 2 },
  act: { borderWidth: 1, borderColor: c.deep, borderRadius: 12, padding: 13, alignItems: 'center' },
  actT: { color: c.deep, fontWeight: '600' },
});
