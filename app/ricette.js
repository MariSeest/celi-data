// Ricettario della community: ogni ricetta è controllata in automatico per i profili della famiglia.
// Salvare tra i preferiti è Premium.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import { scalaIngrediente, minutiNeiPassi } from '../src/ricetteUtil';
import { addToList } from '../src/lists';
import { getDispensa } from '../src/store';
import { ensurePermission } from '../src/permissions';
import { aggiungiAlMenu } from './settimana';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getRecipes, addRecipe } from '../src/api';
import CommentGate from '../src/components/CommentGate';
import ReportLink from '../src/components/ReportLink';
import { useHidden, visible } from '../src/hidden';
import { scoreProduct, levelInfo, MODES } from '../src/score';
import { useModes } from '../src/mode';
import { usePremium } from '../src/purchases';
import { getFavRecipes, toggleFavRecipe } from '../src/store';

export function recipeCheck(r, modes) {
  return modes.map((m) => ({ m, k: scoreProduct({ ingredients: r.ingredients }, m) }));
}

// Porzioni, timer, lista della spesa e menu della settimana per una ricetta
function Strumenti({ r, s }) {
  const { c } = useTheme();
  const [x, setX] = useState(1);
  const [msg, setMsg] = useState('');
  const timer = async (min) => {
    if (!(await ensurePermission('notifications'))) return;
    await Notifications.scheduleNotificationAsync({ content: { title: r.title, body: `Sono passati ${min} minuti.` }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: min * 60 } });
    setMsg(`Timer di ${min} minuti avviato: ti avviso io.`);
  };
  const allaSpesa = async () => {
    const casa = (await getDispensa()).map((d) => d.name.toLowerCase());
    const mancano = r.ingredients.filter((i) => !casa.some((n) => n.includes(i.replace(/^[\d.,/\s]+(g|kg|ml|l|cucchia\w*|pizzic\w*)?\s*(di\s+)?/i, '').slice(0, 12))));
    for (const i of mancano) await addToList({ name: scalaIngrediente(i, x) });
    setMsg(`${mancano.length} ingredienti aggiunti alla lista della spesa${mancano.length < r.ingredients.length ? ` (${r.ingredients.length - mancano.length} li hai già in dispensa)` : ''}.`);
  };
  const minuti = minutiNeiPassi(r.steps);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontWeight: '600', flex: 1 }}>Ingredienti</Text>
        {[0.5, 1, 2, 3].map((f) => (
          <Pressable key={f} onPress={() => setX(f)} style={[s.pz, x === f && { backgroundColor: c.deep, borderColor: c.deep }]}><Text style={x === f ? { color: c.onDeep, fontWeight: '600' } : null}>{f === 0.5 ? '½' : `${f}×`}</Text></Pressable>
        ))}
      </View>
      {r.ingredients.map((i) => <Text key={i}>{`• ${scalaIngrediente(i, x)}`}</Text>)}
      <Text style={{ fontWeight: '600' }}>Preparazione</Text>
      <Text>{r.steps}</Text>
      {minuti.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {minuti.map((m) => <Pressable key={m} onPress={() => timer(m)} style={s.pz}><Text style={{ color: c.deep, fontWeight: '600' }}>{`Timer ${m} min`}</Text></Pressable>)}
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable style={[s.act, { flex: 1 }]} onPress={allaSpesa}><Text style={s.actT}>Alla lista della spesa</Text></Pressable>
        <Pressable style={[s.act, { flex: 1 }]} onPress={() => aggiungiAlMenu(r).then((g) => setMsg(g ? `Aggiunta al menu: ${g}.` : 'Il menu della settimana è pieno.'))}><Text style={s.actT}>Al menu della settimana</Text></Pressable>
      </View>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
    </View>
  );
}

export default function Ricette() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const premium = usePremium();
  const [q, setQ] = useState('');
  const { hidden } = useHidden();
  const [all, setList] = useState([]);
  const list = visible(all, hidden);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(null);
  const [fav, setFav] = useState([]);
  const [form, setForm] = useState(null);
  const load = () => getRecipes(q).then(setList).catch(() => {});
  useFocusEffect(useCallback(() => { load(); getFavRecipes().then(setFav); }, [q]));

  const send = async () => {
    const ingredients = form.ingredients.split(/[,\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (!form.title.trim() || !ingredients.length || !form.steps.trim()) return;
    setErr('');
    try {
      await addRecipe({ title: form.title.trim().slice(0, 80), ingredients, steps: form.steps.trim().slice(0, 3000), minutes: parseInt(form.minutes, 10) || null });
      setForm(null); load();
    } catch (e) { setErr(e.message); }
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable style={[s.act, { flex: 1 }]} onPress={() => router.push('/adatta')}><Text style={s.actT}>Adatta una ricetta</Text></Pressable>
        <Pressable style={[s.act, { flex: 1 }]} onPress={() => router.push('/settimana')}><Text style={s.actT}>Menu della settimana</Text></Pressable>
      </View>
      <Input value={q} onChangeText={setQ} placeholder="Cerca una ricetta" />
      <CommentGate>
      {!form ? (
        <Pressable style={s.act} onPress={() => setForm({ title: '', ingredients: '', steps: '', minutes: '' })}><Text style={s.actT}>Pubblica una ricetta</Text></Pressable>
      ) : (
        <View style={s.card}>
          <Input value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="Titolo" />
          <Input value={form.ingredients} onChangeText={(v) => setForm({ ...form, ingredients: v })} multiline style={{ minHeight: 80 }} placeholder="Ingredienti, separati da virgola o a capo" />
          <Input value={form.steps} onChangeText={(v) => setForm({ ...form, steps: v })} multiline style={{ minHeight: 100 }} placeholder="Preparazione" />
          <Input value={form.minutes} onChangeText={(v) => setForm({ ...form, minutes: v })} keyboardType="number-pad" placeholder="Minuti (facoltativo)" />
          {!!err && <Text style={{ color: c.deep, fontWeight: '600' }}>{err}</Text>}
          <Pressable style={s.btn} onPress={send}><Text style={s.btnT}>Pubblica</Text></Pressable>
        </View>
      )}
      </CommentGate>
      {list.map((r) => {
        const chk = recipeCheck(r, modes);
        const isOpen = open === r.id;
        return (
          <View key={r.id} style={s.recipe}>
            <Pressable onPress={() => setOpen(isOpen ? null : r.id)}>
              <Text style={{ fontWeight: '600', fontSize: 16 }}>{r.title}{r.minutes ? ` · ${r.minutes} min` : ''}</Text>
              <View style={s.tags}>
                {chk.map(({ m, k }) => (
                  <Text key={m} style={[s.tag, { backgroundColor: levelInfo(m, k.level).color }]}>{MODES[m]}: {levelInfo(m, k.level).label}</Text>
                ))}
              </View>
            </Pressable>
            {isOpen && (
              <View style={{ gap: 6, marginTop: 6 }}>
                <Strumenti r={r} s={s} />
                <Pressable style={s.act} onPress={async () => (premium ? setFav(await toggleFavRecipe(r.id)) : router.push('/premium'))}>
                  <Text style={s.actT}>{fav.includes(r.id) ? 'Tra i preferiti ★' : premium ? 'Salva tra i preferiti' : 'Salva tra i preferiti · Premium'}</Text>
                </Pressable>
                <Text style={s.mut}>Controllo automatico sugli ingredienti scritti: usa sempre prodotti adatti (es. farine certificate).</Text>
                <ReportLink kind="recipe" id={r.id} author={r.user_id} mine={!!r.mia} />
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut, fontSize: 13 },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, gap: 8 },
  recipe: { borderBottomWidth: 1, borderColor: c.line, paddingVertical: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  tag: { color: '#ffffff', fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  act: { borderWidth: 1, borderColor: c.deep, borderRadius: 12, padding: 13, alignItems: 'center' },
  pz: { borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  actT: { color: c.deep, fontWeight: '600' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 13, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600' },
});
