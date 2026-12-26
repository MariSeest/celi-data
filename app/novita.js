// Novità vicino a te (Premium): prodotti adatti ai tuoi profili segnalati di recente nei negozi della tua città.
// Una notifica a settimana, solo se la attivi.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Switch, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getNearbyPrefs, setNearbyPrefs, getNearbyNews } from '../src/api';
import { usePremium } from '../src/purchases';
import { useModes } from '../src/mode';
import { registerPush } from '../src/push';
import { locale } from '../src/i18n';

const OK = ['A', 'B', 'C'];
const fits = (x, modes) => modes.every((m) => (m === 'glutine' ? OK.includes(x.level) : m === 'lattosio' ? OK.includes(x.lf_level) : m === 'vegano' ? OK.includes(x.veg_level) : true));

export default function Novita() {
  const { c } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const { modes } = useModes();
  const [city, setCity] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { getNearbyPrefs().then((p) => { if (p) { setCity(p.city); setEnabled(p.enabled); } }).catch(() => {}); }, []);
  useEffect(() => { if (city.trim().length >= 2) getNearbyNews(city).then((r) => setList(r.filter((x) => fits(x, modes)))).catch(() => setList([])); }, [city, modes.join()]);

  if (!premium) return (
    <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
      <Text style={{ fontWeight: '600', fontSize: 18 }}>Novità vicino a te è una funzione Premium</Text>
      <Text style={s.mut}>Ogni settimana i prodotti adatti a te segnalati dalla community nei negozi della tua città.</Text>
      <Pressable style={s.btn} onPress={() => router.replace('/premium')}><Text style={s.btnT}>Scopri Premium</Text></Pressable>
    </View>
  );
  const save = async (v) => {
    if (city.trim().length < 2) { setMsg('Scrivi la tua città.'); return; }
    setMsg('');
    // Norme Google Play (dati personali e sensibili): spiegazione e consenso esplicito prima di inviare dati sulla salute
    if (v) {
      const ok = await new Promise((resolve) => Alert.alert('Prima di attivare',
        'Per mandarti la notifica settimanale Celì salva sul suo server la tua città e le diete che hai scelto (per esempio senza glutine o senza lattosio). Sono dati sulla salute: li usiamo solo per questa notifica, non li condividiamo con nessuno e li cancelliamo quando disattivi la funzione.',
        [{ text: 'Annulla', style: 'cancel', onPress: () => resolve(false) }, { text: 'Accetto', onPress: () => resolve(true) }], { cancelable: true, onDismiss: () => resolve(false) }));
      if (!ok) return;
    }
    try {
      if (v) await registerPush();
      // Disattivando, le diete vengono cancellate dal server
      await setNearbyPrefs({ city, modes: v ? modes.filter((m) => ['glutine', 'lattosio', 'vegano'].includes(m)) : [], enabled: v });
      setEnabled(v); setMsg(v ? 'Fatto: ti avvisiamo una volta a settimana.' : 'Avvisi disattivati.');
    } catch { setMsg('Non riuscito, riprova.'); }
  };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Input value={city} onChangeText={setCity} placeholder="La tua città (es. Cesena)" maxLength={60} />
      <View style={s.row}>
        <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>Notifica settimanale</Text><Text style={s.mut}>Il lunedì sera, solo se ci sono novità adatte ai tuoi profili.</Text></View>
        <Switch value={enabled} onValueChange={save} trackColor={{ true: c.deep }} />
      </View>
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      <Text style={s.h}>Ultimi 7 giorni</Text>
      {list?.length === 0 && <Text style={s.mut}>Nessuna novità segnalata in questa città negli ultimi 7 giorni.</Text>}
      {list?.map((x, i) => (
        <Pressable key={`${x.ean}-${i}`} style={s.item} onPress={() => router.push(`/prodotto/${x.ean}`)}>
          <Text style={{ fontWeight: '600' }}>{x.name}</Text>
          <Text style={s.mut}>{x.store} · {new Date(x.created_at).toLocaleDateString(locale())}{x.price != null ? ` · ${Number(x.price).toFixed(2).replace('.', ',')} €` : ''}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  h: { fontWeight: '600', fontSize: 16, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { borderBottomWidth: 1, borderColor: c.line, paddingVertical: 10, gap: 2 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
