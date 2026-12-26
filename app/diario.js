// Diario "cosa ho mangiato e come sto" (Premium). Solo sul telefono: sono dati sulla salute.
// Si può condividere come testo con il medico.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Share, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getDiary, addDiary, removeDiary } from '../src/store';
import { usePremium } from '../src/purchases';
import { locale, t } from '../src/i18n';
import HealthNote from '../src/components/HealthNote';
import { getHistory } from '../src/history';
import { sospetti, riepilogoVisita, ORE_PRIMA } from '../src/reazioni';
import { useModes } from '../src/mode';
import { MODES } from '../src/score';
import { contaEvento } from '../src/api';

const SINTOMI = ['Gonfiore', 'Dolore alla pancia', 'Diarrea', 'Nausea', 'Stanchezza', 'Mal di testa', 'Eruzione cutanea', 'Altro'];

const MOODS = ['😣', '🙁', '😐', '🙂', '😄'];

export default function Diario() {
  const { c } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const [list, setList] = useState([]);
  const [food, setFood] = useState('');
  const [note, setNote] = useState('');
  const [mood, setMood] = useState(3);
  const [reazione, setReazione] = useState(false);
  const [sintomi, setSintomi] = useState([]);
  const [storia, setStoria] = useState([]);
  const { profiles } = useModes();
  useEffect(() => { getDiary().then(setList); getHistory().then(setStoria).catch(() => {}); }, []);

  if (!premium) return (
    <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
      <Text>Annota cosa mangi e come ti senti: utile da mostrare al medico. Resta solo sul tuo telefono.</Text>
      <Pressable style={s.btn} onPress={() => router.push('/premium')}><Text style={s.btnT}>Disponibile con Premium</Text></Pressable>
    </View>
  );

  const add = async () => {
    if (!food.trim() && !reazione) return;
    setList(await addDiary({ food: food.trim(), note: note.trim(), mood, ...(reazione ? { reazione: true, sintomi } : {}) }));
    if (reazione) contaEvento('diario_reazione');
    setFood(''); setNote(''); setMood(3); setReazione(false); setSintomi([]);
  };
  const reazioni = list.filter((e) => e.reazione);
  const sosp = sospetti(reazioni, storia);
  const visita = () => Share.share({ message: riepilogoVisita({ profili: profiles, diario: list, sospettiList: sosp, modeName: (m) => MODES[m] || m }) });
  const exportText = () => Share.share({
    message: t('Diario alimentare (Celì)') + '\n\n' + list.map((e) => `${new Date(e.at).toLocaleString(locale())} · ${MOODS[e.mood - 1]}\n${e.food}${e.note ? `\nNote: ${e.note}` : ''}`).join('\n\n'),
  });

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Resta solo sul tuo telefono.</Text>
      <HealthNote />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => setReazione(false)} style={[s.seg, !reazione && s.segOn]}><Text style={!reazione ? { color: c.onDeep, fontWeight: '600' } : null}>Pasto</Text></Pressable>
        <Pressable onPress={() => setReazione(true)} style={[s.seg, reazione && s.segOn]}><Text style={reazione ? { color: c.onDeep, fontWeight: '600' } : null}>Mi sono sentita/o male</Text></Pressable>
      </View>
      {reazione && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {SINTOMI.map((x) => (
            <Pressable key={x} onPress={() => setSintomi(sintomi.includes(x) ? sintomi.filter((y) => y !== x) : [...sintomi, x])} style={[s.chip, sintomi.includes(x) && s.segOn]} accessibilityRole="checkbox" accessibilityState={{ checked: sintomi.includes(x) }}>
              <Text style={sintomi.includes(x) ? { color: c.onDeep, fontWeight: '600' } : null}>{x}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Input value={food} onChangeText={setFood} placeholder={reazione ? 'Dopo cosa? (facoltativo)' : 'Cosa hai mangiato'} />
      <Text style={{ fontWeight: '600' }}>Come ti senti?</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {MOODS.map((m, i) => (
          <Pressable key={m} onPress={() => setMood(i + 1)} style={[s.mood, mood === i + 1 && { borderColor: c.deep, backgroundColor: c.card }]} accessibilityLabel={`Umore ${i + 1} su 5`}>
            <Text style={{ fontSize: 26 }}>{m}</Text>
          </Pressable>
        ))}
      </View>
      <Input value={note} onChangeText={setNote} placeholder="Note (facoltativo)" multiline />
      <Pressable style={s.btn} onPress={add}><Text style={s.btnT}>Aggiungi</Text></Pressable>
      {reazioni.length > 0 && (
        <View style={s.card}>
          <Text style={{ fontWeight: '600' }}>{`Possibili cause ricorrenti (${reazioni.length} ${reazioni.length === 1 ? 'malessere' : 'malesseri'})`}</Text>
          {sosp.length === 0 && <Text style={s.mut}>{`Nessun prodotto scansionato compare nelle ${ORE_PRIMA} ore prima di più malesseri.`}</Text>}
          {sosp.slice(0, 5).map((x) => (
            <Pressable key={x.ean} onPress={() => router.push(`/prodotto/${x.ean}`)}>
              <Text>{`${x.name || x.ean}: prima di ${x.volte} malesseri su ${x.totReazioni}`}</Text>
            </Pressable>
          ))}
          <Text style={[s.mut, { fontSize: 12 }]}>È solo un indizio basato sulle tue scansioni: parlane con lo specialista prima di trarre conclusioni.</Text>
        </View>
      )}
      {list.length > 0 && <Pressable style={s.btnO} onPress={visita}><Text style={{ color: c.deep, fontWeight: '600' }}>Riepilogo per la visita</Text></Pressable>}
      {list.length > 0 && <Pressable onPress={exportText}><Text style={s.link}>Condividi il diario con il medico</Text></Pressable>}
      {list.map((e) => (
        <View key={e.at} style={s.row}>
          <Text style={{ fontSize: 22 }}>{MOODS[e.mood - 1]}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', color: e.reazione ? '#d7263d' : c.ink }}>{e.reazione ? `Malessere${e.sintomi?.length ? `: ${e.sintomi.join(', ')}` : ''}${e.food ? ` · dopo ${e.food}` : ''}` : e.food}</Text>
            <Text style={s.mut}>{new Date(e.at).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' })}{e.note ? ` · ${e.note}` : ''}</Text>
          </View>
          <Pressable onPress={async () => setList(await removeDiary(e.at))} accessibilityLabel="Elimina"><Text style={s.mut}>✕</Text></Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  link: { color: c.deep, textDecorationLine: 'underline', textAlign: 'center' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  mood: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: c.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  seg: { flex: 1, alignItems: 'center', padding: 11, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  segOn: { backgroundColor: c.deep, borderColor: c.deep },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  btnO: { borderWidth: 1.5, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
});
