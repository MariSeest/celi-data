// F092: additivi per sigla o per nome, con la funzione e un livello di attenzione semplificato (valutazioni EFSA)
import { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { cercaAdditivi, RISK } from '../src/additives';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontiUfficiali from '../src/components/FontiUfficiali';

export default function Additivi() {
  const { c } = useTheme(); const s = makeS(c);
  const ins = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const res = cercaAdditivi(q);
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={[s.wrap, { paddingBottom: 16 + ins.bottom }]} keyboardShouldPersistTaps="handled">
      <Text>Cerca un additivo per sigla (E330, 330) o per nome (acido citrico). Funziona anche senza internet.</Text>
      <Input value={q} onChangeText={setQ} placeholder="Es. E471 o lecitina" autoCorrect={false} accessibilityLabel="Cerca un additivo" />
      {q.trim().length >= 2 && !res.length && <Text style={s.mut}>Nessun additivo trovato tra quelli più comuni. Controlla la sigla sull'etichetta.</Text>}
      {res.map((a) => (
        <View key={a.code} style={s.card}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{a.code} · {a.name}</Text>
          {!!a.funzione && <Text style={s.mut}>{a.funzione}</Text>}
          {(() => { const rk = RISK[a.risk] || { label: 'Livello di attenzione non valutato da Celì', color: c.mut }; return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: rk.color }} /><Text style={{ color: rk.color, fontWeight: '600' }}>{rk.label}</Text></View>; })()}
          {!!a.note && <Text>{a.note}</Text>}
          {!!(a.verificaUE || a.notaUE) && a.verificaUE !== '' && <Text style={s.mut}>{`Vegano/origine: ${a.verificaUE}${a.notaUE ? `. ${a.notaUE}` : ''}`}</Text>}
        </View>
      ))}
      <Text style={[s.mut, { fontSize: 12 }]}>Livelli semplificati basati sulle valutazioni pubbliche dell'EFSA: tutti gli additivi autorizzati sono ammessi entro le dosi di legge. La funzione è indicativa, per gruppi di sigle. Le note su origine e vegano sono di Celì, da verificare con il produttore. Indice dei codici: Commissione europea, Food and Feed Information Portal. Non è un parere medico.</Text>
      <FontiUfficiali chiavi={['efsa']} avviso={false} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 4 },
});
