// I tuoi contributi e i badge: prodotti aggiunti, verificati, avvistamenti, recensioni, ricette.
import { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { myStats } from '../src/api';

const BADGES = [
  ['added', 1, 'Primo prodotto', 'Hai aggiunto il tuo primo prodotto'],
  ['added', 25, 'Esploratrice di scaffali', '25 prodotti aggiunti'],
  ['added', 100, 'Archivista', '100 prodotti aggiunti'],
  ['verified', 10, 'Verificatrice', '10 prodotti controllati'],
  ['verified', 50, 'Occhio di falco', '50 prodotti controllati'],
  ['sightings', 5, 'Cacciatrice di offerte', '5 negozi segnalati'],
  ['reviews', 10, 'Critica gastronomica', '10 recensioni'],
  ['recipes', 3, 'Chef senza glutine', '3 ricette pubblicate'],
  ['codici', 1, 'Prima preda', 'Il tuo primo codice del Registro confermato'],
  ['codici', 10, 'Cacciatrice di codici', '10 codici del Registro confermati'],
  ['codici', 50, 'Segugio del Registro', '50 codici del Registro confermati'],
  ['codici', 200, 'Leggenda degli scaffali', '200 codici del Registro confermati'],
];
const LABELS = { added: 'Prodotti aggiunti', verified: 'Prodotti verificati', sightings: 'Negozi segnalati', reviews: 'Recensioni', recipes: 'Ricette', codici: 'Codici del Registro' };

export default function Badge() {
  const { c } = useTheme(); const s = makeS(c);
  const [st, setSt] = useState(null);
  useEffect(() => { myStats().then(setSt).catch(() => setSt({})); }, []);
  if (!st) return null;
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.grid}>
        {Object.entries(LABELS).map(([k, l]) => (
          <View key={k} style={s.stat}><Text style={s.n}>{st[k] || 0}</Text><Text style={s.mut}>{l}</Text></View>
        ))}
      </View>
      <Text style={{ fontWeight: '600', fontSize: 17 }}>Badge</Text>
      {BADGES.map(([k, n, t, d]) => {
        const got = (st[k] || 0) >= n;
        return (
          <View key={t} style={[s.badge, !got && { opacity: 0.45 }]}>
            <View style={[s.medal, { backgroundColor: got ? c.deep : c.line }]}><Text style={{ color: c.onDeep, fontWeight: '600' }}>{got ? '★' : n}</Text></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{t}</Text><Text style={s.mut}>{got ? d : `${st[k] || 0} di ${n}: ${d.toLowerCase()}`}</Text></View>
          </View>
        );
      })}
      <FontiUfficiali chiavi={['registro']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '47%', backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 16, padding: 14 },
  n: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4, color: c.deep },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  medal: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
