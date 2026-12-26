// Profili famiglia: gratis 1 profilo, con Premium tutti quelli che servono.
// Profili bambino (29) collegati a te: fascia d'età con regole del pediatra (miele, sale, zuccheri, soffocamento,
// coloranti azoici…). Restano solo sul telefono e non finiscono nel backup senza il tuo consenso.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, Share, Linking } from 'react-native';
import Constants from 'expo-constants';
import { contaEvento } from '../src/api';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { MODES, SPECIAL, TRACCE } from '../src/score';
import { usePremium } from '../src/purchases';
import Icon from '../src/components/Icon';

const BANDS = Object.keys(SPECIAL).filter((k) => SPECIAL[k].child);
const ADULT = Object.keys(MODES).filter((k) => !SPECIAL[k]?.child);

export default function Famiglia() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles, setProfiles } = useModes();
  const premium = usePremium();
  const [name, setName] = useState('');
  const [all, setAll] = useState({});

  const update = (id, patch) => setProfiles(profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const toggle = (p, m) => {
    const modes = p.modes.includes(m) ? p.modes.filter((x) => x !== m) : [...p.modes, m];
    if (modes.length) update(p.id, { modes });
  };
  const setBand = (p, band) => {
    const rest = p.modes.filter((m) => !BANDS.includes(m));
    update(p.id, { child: !!band, modes: band ? [...rest, band] : rest.length ? rest : ['glutine'] });
  };
  const add = (child) => {
    const n = name.trim() || (child ? 'Bambino' : '');
    if (!n) return;
    if (!premium && profiles.length >= 1) return router.push('/premium');
    setProfiles([...profiles, { id: String(Date.now()), name: n, modes: child ? ['glutine', 'bimbi_1_3'] : ['glutine'], child: !!child }]); setName('');
  };

  // Profilo in sola lettura: una pagina web per nonni, baby sitter e chi cucina (nessun dato salvato sul server)
  const guest = Constants.expoConfig?.extra?.guestUrl || 'https://celiapp.it/ospite.html';
  const base = guest.replace(/ospite\.html.*$/, '');
  const qs = (p) => `m=${p.modes.join(',')}&n=${encodeURIComponent(p.name)}`;
  const condividi = (p) => Share.share({ message: `Cosa può e non può mangiare ${p.name}: ${guest}?${qs(p)}` });
  const mensa = (p) => { contaEvento('scheda_mensa'); Linking.openURL(`${base}mensa.html?${qs(p)}`); };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Ogni prodotto scansionato viene valutato per tutti i profili.</Text>
      {profiles.map((p, i) => {
        const band = p.modes.find((m) => BANDS.includes(m));
        const shown = all[p.id] ? ADULT : ADULT.filter((m) => ['glutine', 'lattosio', 'latte', 'vegano', 'zuccheri', 'gravidanza', 'fodmap'].includes(m) || p.modes.includes(m));
        return (
          <View key={p.id} style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name={p.child ? 'child' : 'user'} size={20} />
              <Input style={{ flex: 1, fontWeight: '600' }} value={p.name} onChangeText={(v) => update(p.id, { name: v })} />
              {i > 0 && <Pressable onPress={() => setProfiles(profiles.filter((x) => x.id !== p.id))}><Text style={s.link}>Elimina</Text></Pressable>}
            </View>
            <View style={s.chips}>
              {shown.map((m) => (
                <Pressable key={m} onPress={() => toggle(p, m)} style={[s.chip, p.modes.includes(m) && s.on]} accessibilityRole="checkbox" accessibilityState={{ checked: p.modes.includes(m) }}>
                  <Text style={p.modes.includes(m) ? { color: c.onDeep, fontWeight: '600' } : null}>{MODES[m]}</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => setAll({ ...all, [p.id]: !all[p.id] })} style={s.chip}><Text style={{ color: c.deep, fontWeight: '600' }}>{all[p.id] ? 'Meno' : 'Altri +'}</Text></Pressable>
            </View>
            {/* Tracce e sensibilità: ogni persona ha la sua regola, il verdetto di famiglia usa la più prudente */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontWeight: '600' }}>Tracce ("può contenere")</Text>
              <View style={s.chips}>
                {Object.entries(TRACCE).map(([k, v]) => {
                  const on = (p.tracce || 'attenzione') === k;
                  return (
                    <Pressable key={k} onPress={() => update(p.id, { tracce: k })} style={[s.chip, on && s.on]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityHint={v.text}>
                      <Text style={on ? { color: c.onDeep, fontWeight: '600' } : null}>{v.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[s.mut, { fontSize: 13 }]}>{TRACCE[p.tracce || 'attenzione'].text}. Chiedi al medico quale regola fa per {p.name || 'questa persona'}.</Text>
            </View>
            {i > 0 && (
              <View style={{ gap: 6 }}>
                <Text style={{ fontWeight: '600' }}>Bambino? Fascia d'età</Text>
                <View style={s.chips}>
                  <Pressable onPress={() => setBand(p, null)} style={[s.chip, !band && s.on]}><Text style={!band ? { color: c.onDeep, fontWeight: '600' } : null}>Adulto</Text></Pressable>
                  {BANDS.map((b) => (
                    <Pressable key={b} onPress={() => setBand(p, b)} style={[s.chip, band === b && s.on]}>
                      <Text style={band === b ? { color: c.onDeep, fontWeight: '600' } : null}>{MODES[b]}</Text>
                    </Pressable>
                  ))}
                </View>
                {!!band && <Text style={s.mut}>Controllo anche: miele sotto l'anno, sale e zuccheri, edulcoranti, caffeina, coloranti azoici (E102, E104, E110, E122, E124, E129) e alimenti a rischio soffocamento. Indicazioni generali: chiedi sempre al pediatra.</Text>}
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Pressable style={s.mini} onPress={() => condividi(p)} accessibilityRole="button"><Text style={s.miniT}>Link per chi cucina o lo accudisce</Text></Pressable>
              {p.child && <Pressable style={s.mini} onPress={() => mensa(p)} accessibilityRole="button"><Text style={s.miniT}>Scheda per la mensa</Text></Pressable>}
            </View>
          </View>
        );
      })}
      <Pressable onPress={() => router.push('/trasferisci')}><Text style={s.link}>Passa i profili a un altro telefono</Text></Pressable>
      <Input value={name} onChangeText={setName} placeholder="Nome (es. Giulia)" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable style={[s.btn, { flex: 1 }]} onPress={() => add(false)}><Text style={s.btnT}>+ Adulto</Text></Pressable>
        <Pressable style={[s.btn, { flex: 1 }]} onPress={() => add(true)}><Text style={s.btnT}>+ Bambino</Text></Pressable>
      </View>
      <Text style={s.mut}>I profili dei bambini restano solo su questo telefono.</Text>
      {!premium && <Text style={s.mut}>Con la versione gratuita hai un profilo. I profili famiglia sono inclusi in Premium.</Text>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  link: { color: c.deep, textDecorationLine: 'underline' },
  mini: { borderWidth: 1, borderColor: c.deep, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  miniT: { color: c.deep, fontWeight: '600', fontSize: 13 },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 10 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 13, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600' },
});
