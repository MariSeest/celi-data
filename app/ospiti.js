// "Va bene per tutti?" e feste: scegli chi mangia (famiglia, parenti delle card, ospiti per un giorno) e controlla
// una ricetta o la lista della spesa per tutti insieme. Gli eventi (compleanni, cene) restano sul telefono.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { MODES, scorePersona } from '../src/score';
import { leggiPersone } from '../src/cardPasto';
import { perProfili, ETICHETTA } from '../src/spesaCheck';
import { getItems, addToList } from '../src/lists';
import { getProduct } from '../src/api';
import Icon from '../src/components/Icon';

const KEY = 'eventi_ospiti';
const leggiEventi = async () => { try { return JSON.parse((await AsyncStorage.getItem(KEY)) || '[]'); } catch { return []; } };

export default function Ospiti() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles } = useModes();
  const [extra, setExtra] = useState([]);
  const [scelti, setScelti] = useState([]);
  const [eventi, setEventi] = useState([]);
  const [evento, setEvento] = useState('');
  const [ricetta, setRicetta] = useState('');
  const [esitoRicetta, setEsitoRicetta] = useState(null);
  const [esitoLista, setEsitoLista] = useState(null);
  const [carico, setCarico] = useState(false);

  useFocusEffect(useCallback(() => { leggiPersone().then(setExtra); leggiEventi().then(setEventi); }, []));
  // Tutte le persone possibili, nella forma dei profili: { id, name, modes, tracce }
  const persone = [
    ...profiles.map((p) => ({ id: `prof_${p.id}`, name: p.name, modes: p.modes, tracce: p.tracce, child: p.child })),
    ...extra.map((p) => ({ id: p.id, name: p.nome || 'Senza nome', modes: (p.modes || []).filter((m) => MODES[m]), tracce: p.tracce, ospite: !!p.scade })),
  ];
  const chi = persone.filter((p) => scelti.includes(p.id) && p.modes.length);
  const commuta = (id) => { setScelti((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id])); setEsitoRicetta(null); setEsitoLista(null); };

  const controllaRicetta = () => {
    const righe = ricetta.split(/\n|,(?![^()]*\))/).map((x) => x.trim()).filter(Boolean);
    if (!righe.length || !chi.length) return;
    setEsitoRicetta(righe.map((riga) => ({
      riga,
      no: chi.map((pr) => {
        const m = pr.modes.find((x) => ['D', 'E'].includes((scorePersona({ ingredients: [riga.toLowerCase()] }, x, pr.tracce) || {}).level));
        return m ? `${pr.name} (${MODES[m]})` : null;
      }).filter(Boolean),
    })));
  };
  const controllaLista = async () => {
    if (!chi.length) return;
    setCarico(true);
    const items = (await getItems().catch(() => [])).filter((x) => !x.done);
    const out = [];
    for (const it of items) {
      if (!it.ean) { out.push({ nome: it.name, scritto: true }); continue; }
      const p = await getProduct(it.ean).catch(() => null);
      out.push(p ? { nome: p.name || it.name, profili: perProfili(p, chi) } : { nome: it.name || it.ean, ignoto: true });
    }
    setEsitoLista(out); setCarico(false);
  };
  const salvaEvento = async () => {
    const nome = evento.trim();
    if (!nome || !scelti.length) return;
    const v = [{ id: String(Date.now()), nome: nome.slice(0, 60), persone: scelti, at: Date.now() }, ...eventi.filter((e) => e.nome !== nome)].slice(0, 30);
    setEventi(v); await AsyncStorage.setItem(KEY, JSON.stringify(v)); setEvento('');
  };
  const eliminaEvento = (e) => Alert.alert('Eliminare l\'evento?', e.nome, [{ text: 'Annulla', style: 'cancel' }, { text: 'Elimina', style: 'destructive', onPress: async () => { const v = eventi.filter((x) => x.id !== e.id); setEventi(v); await AsyncStorage.setItem(KEY, JSON.stringify(v)); } }]);
  const inLista = async () => {
    for (const r of esitoRicetta) await addToList({ name: r.riga.slice(0, 80) });
    Alert.alert('Aggiunti alla lista', `${esitoRicetta.length} ingredienti nella lista della spesa: controllali per tutti con "Controlla la lista".`);
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.mut}>Scegli chi mangia con te: ricetta e spesa vengono controllate per tutti insieme, ognuno con le sue esigenze.</Text>

      {!!eventi.length && (
        <View style={{ gap: 8 }}>
          <Text style={s.h}>Le tue feste e cene</Text>
          <View style={s.chips}>
            {eventi.map((e) => (
              <Pressable key={e.id} onPress={() => { setScelti(e.persone); setEsitoRicetta(null); setEsitoLista(null); }} onLongPress={() => eliminaEvento(e)} style={s.evento} accessibilityRole="button" accessibilityHint="Tieni premuto per eliminare">
                <Icon name="gift" size={16} color={c.deep} /><Text style={{ fontWeight: '700' }}>{e.nome}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Text style={s.h}>Chi mangia?</Text>
      <View style={s.chips}>
        {persone.map((p) => {
          const on = scelti.includes(p.id);
          return (
            <Pressable key={p.id} onPress={() => commuta(p.id)} style={[s.chip, on && s.on]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
              <Text style={{ fontWeight: '700', color: on ? c.onDeep : c.ink }}>{`${p.name}${p.ospite ? ' · ospite' : ''}`}</Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => router.push('/card')} style={[s.chip, s.add]} accessibilityRole="button">
          <Text style={{ fontWeight: '700', color: c.deep }}>+ Aggiungi un ospite</Text>
        </Pressable>
      </View>
      {!!chi.length && <Text style={[s.mut, { fontSize: 13 }]}>{chi.map((p) => `${p.name}: ${p.modes.map((m) => MODES[m]).join(', ')}`).join(' · ')}</Text>}
      {scelti.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input style={{ flex: 1 }} value={evento} onChangeText={setEvento} placeholder="Salva come festa (es. Compleanno di Leo)" maxLength={60} />
          <Pressable onPress={salvaEvento} style={s.small} accessibilityRole="button"><Text style={{ color: c.onDeep, fontWeight: '700' }}>Salva</Text></Pressable>
        </View>
      )}

      <Text style={s.h}>Controlla una ricetta</Text>
      <Input value={ricetta} onChangeText={(v) => { setRicetta(v); setEsitoRicetta(null); }} multiline style={{ minHeight: 110 }} placeholder={'Un ingrediente per riga\nfarina di riso\nuova\nburro'} />
      <Pressable onPress={controllaRicetta} disabled={!chi.length} style={[s.btn, !chi.length && { opacity: 0.5 }]} accessibilityRole="button"><Text style={s.btnT}>Va bene per tutti?</Text></Pressable>
      {esitoRicetta && (
        <View style={s.box}>
          {esitoRicetta.every((r) => !r.no.length) && <Text style={{ fontWeight: '800', color: ETICHETTA.ok.colore }}>Nessun ingrediente a rischio per chi hai scelto. Controlla sempre le confezioni che userai.</Text>}
          {esitoRicetta.map((r, i) => (
            <View key={i} style={s.riga}>
              <Text style={{ fontWeight: '700', color: r.no.length ? ETICHETTA.no.colore : ETICHETTA.ok.colore }}>{r.no.length ? '✕' : '✓'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600' }}>{r.riga}</Text>
                {!!r.no.length && <Text style={[s.mut, { fontSize: 13 }]}>{`Non va bene per: ${r.no.join(', ')}`}</Text>}
              </View>
            </View>
          ))}
          <Pressable onPress={inLista} style={s.link} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '700' }}>Metti gli ingredienti nella lista della spesa</Text></Pressable>
        </View>
      )}

      <Text style={s.h}>Controlla la lista della spesa</Text>
      <Pressable onPress={controllaLista} disabled={!chi.length || carico} style={[s.btn, !chi.length && { opacity: 0.5 }]} accessibilityRole="button">
        {carico ? <ActivityIndicator color={c.onDeep} /> : <Text style={s.btnT}>Controlla la spesa per tutti</Text>}
      </Pressable>
      {esitoLista && (
        <View style={s.box}>
          {!esitoLista.length && <Text style={s.mut}>La lista della spesa è vuota.</Text>}
          {esitoLista.map((x, i) => {
            const no = (x.profili || []).filter((p) => p.esito !== 'ok');
            const col = x.scritto || x.ignoto ? ETICHETTA.ignoto.colore : no.some((p) => p.esito === 'no') ? ETICHETTA.no.colore : no.length ? ETICHETTA.verifica.colore : ETICHETTA.ok.colore;
            return (
              <View key={i} style={s.riga}>
                <View style={[s.dot, { backgroundColor: col }]} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600' }}>{x.nome}</Text>
                  {x.scritto && <Text style={[s.mut, { fontSize: 13 }]}>Scritto a mano: scansionalo al supermercato per controllarlo</Text>}
                  {x.ignoto && <Text style={[s.mut, { fontSize: 13 }]}>Non ho i dati: controlla la confezione</Text>}
                  {no.map((p) => <Text key={p.id} style={[s.mut, { fontSize: 13 }]}>{`${p.nome}: ${ETICHETTA[p.esito].testo}${p.motivo ? ` · ${p.motivo}` : ''}`}</Text>)}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  h: { fontSize: 18, fontWeight: '800', marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: c.soft },
  on: { backgroundColor: c.deep },
  add: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: c.deep, borderStyle: 'dashed' },
  evento: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 13, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 14, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '700', fontSize: 16 },
  small: { backgroundColor: c.deep, borderRadius: 13, paddingHorizontal: 18, justifyContent: 'center' },
  box: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 10 },
  riga: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  link: { paddingTop: 4 },
});
