// Ingredienti da evitare scelti da te: la scheda prodotto ti avvisa se li trova. Gratis per tutti, solo sul telefono.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { useAvoid, SUGGESTED, EXPAND } from '../src/avoid';

export default function Evitare() {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useAvoid();
  const [w, setW] = useState('');
  const add = (x) => { const v = (x ?? w).trim().toLowerCase(); if (v.length > 1 && !list.includes(v)) setList([...list, v]); setW(''); };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.mut}>Aggiungi gli ingredienti che non vuoi mangiare: in ogni scheda prodotto compare un avviso rosso se ci sono. La lista resta solo sul tuo telefono.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={w} onChangeText={setW} placeholder="Es. sorbitolo" onSubmitEditing={() => add()} maxLength={40} />
        <Pressable style={s.small} onPress={() => add()}><Text style={{ fontWeight: '600' }}>Aggiungi</Text></Pressable>
      </View>
      {list.length > 0 && <Text style={s.h}>La tua lista</Text>}
      <View style={s.chips}>
        {list.map((x) => (
          <Pressable key={x} onPress={() => setList(list.filter((y) => y !== x))} style={[s.chip, s.on]} accessibilityLabel={`Rimuovi ${x}`}>
            <Text style={{ color: c.onDeep, fontWeight: '600' }}>{x}  ✕</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.h}>Suggerimenti</Text>
      <View style={s.chips}>
        {SUGGESTED.filter((x) => !list.includes(x)).map((x) => (
          <Pressable key={x} onPress={() => add(x)} style={s.chip}><Text>+ {x}</Text></Pressable>
        ))}
      </View>
      {list.some((x) => EXPAND[x]) && (
        <Text style={s.mut}>Nichel e istamina non sono scritti in etichetta: cerchiamo gli alimenti che ne contengono di più (per esempio cacao, soia, pomodoro). È un aiuto indicativo, segui le indicazioni del tuo medico.</Text>
      )}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  h: { fontWeight: '600', fontSize: 16, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  small: { minHeight: 46, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: c.line, justifyContent: 'center' },
});
