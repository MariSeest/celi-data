// Lista della spesa sicura: ogni prodotto con codice viene controllato per il profilo di famiglia.
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, Alert, Share } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getItems, addToList, toggleItem, removeItem, getListId, shareList, joinList, leaveList, resetList, isListOwner, ascoltaLista } from '../src/lists';
import { getProduct } from '../src/api';
import { scorePersona, traccePerModo, levelInfo } from '../src/score';
import { useModes } from '../src/mode';
import { usePremium } from '../src/purchases';
import { perReparto, testoLista } from '../src/reparti';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from '../src/components/Icon';

export default function Spesa() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes, profiles } = useModes();
  const premium = usePremium();
  const [items, setItems] = useState([]);
  const [checks, setChecks] = useState({});
  const [name, setName] = useState('');
  const [listId, setListId] = useState(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [perRep, setPerRep] = useState(false);
  useEffect(() => { AsyncStorage.getItem('spesa_reparti').then((v) => setPerRep(v === '1')); }, []);
  const cambiaVista = () => { const v = !perRep; setPerRep(v); AsyncStorage.setItem('spesa_reparti', v ? '1' : '0'); };

  const load = async () => {
    const it = await getItems(); setItems(it); setListId(await getListId());
    for (const i of it.filter((x) => x.ean && !checks[x.ean])) {
      getProduct(i.ean).then((p) => {
        if (!p) return;
        const lv = modes.map((m) => scorePersona(p, m, traccePerModo(profiles, m)).level).sort().pop(); // il livello peggiore
        setChecks((ch) => ({ ...ch, [i.ean]: lv }));
      }).catch(() => {});
    }
  };
  useFocusEffect(useCallback(() => { load(); }, [modes.join()]));
  // lista condivisa: le modifiche dei familiari arrivano mentre la schermata è aperta
  useFocusEffect(useCallback(() => ascoltaLista(listId, load), [listId, modes.join()]));

  // F133: preso al supermercato → proposta di caricarlo in dispensa (la data di scadenza la scegli tu, niente doppioni automatici)
  const proponiDispensa = (i) => Alert.alert('Messo nel carrello ✓', `Vuoi aggiungere "${i.name}" alla dispensa, con la sua scadenza?`, [
    { text: 'No', style: 'cancel' },
    { text: 'Aggiungi', onPress: () => router.push(`/dispensa?nuovo=${encodeURIComponent(JSON.stringify({ ean: i.ean || null, name: i.name }))}`) },
  ]);
  const add = async () => { if (!name.trim()) return; await addToList({ name: name.trim() }); setName(''); load(); };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={name} onChangeText={setName} placeholder="Aggiungi a mano (es. riso)" onSubmitEditing={add} />
        <Pressable style={s.small} onPress={add}><Text style={{ color: c.onDeep, fontWeight: '600' }}>+</Text></Pressable>
      </View>
      <Pressable onPress={() => router.push('/')}><Text style={s.link}>Oppure scansiona un prodotto e premi "Aggiungi alla spesa"</Text></Pressable>

      {items.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={cambiaVista} style={[s.opt, perRep && { borderColor: c.deep }]} accessibilityRole="switch" accessibilityState={{ checked: perRep }}>
            <Icon name="list" color={perRep ? c.deep : c.mut} /><Text style={{ color: perRep ? c.deep : c.ink, fontWeight: '600' }}>Per reparto</Text>
          </Pressable>
          <Pressable onPress={() => Share.share({ message: testoLista(items, Object.fromEntries(Object.entries(checks).map(([e, lv]) => [e, levelInfo(modes[0], lv).label]))) })} style={s.opt} accessibilityRole="button">
            <Icon name="upload" /><Text style={{ fontWeight: '600' }}>Manda la lista</Text>
          </Pressable>
        </View>
      )}
      {items.length === 0 && <Text style={s.mut}>La lista è vuota.</Text>}
      {(perRep ? perReparto(items) : [[null, items]]).map(([rep, its]) => (
      <View key={rep || 'tutti'}>
      {!!rep && <Text style={{ fontWeight: '600', color: c.mut, marginTop: 8 }}>{rep}</Text>}
      {its.map((i) => {
        const lv = i.ean ? checks[i.ean] : null;
        const L = lv ? levelInfo(modes[0], lv) : null;
        return (
          <View key={i.id} style={s.row}>
            <Pressable onPress={async () => { await toggleItem(i); load(); if (!i.done && premium) proponiDispensa(i); }} style={[s.box, i.done && { backgroundColor: c.deep }]} accessibilityRole="checkbox" accessibilityState={{ checked: i.done }}>
              {i.done && <Text style={{ color: c.onDeep, fontWeight: '600' }}>✓</Text>}
            </Pressable>
            <Pressable style={{ flex: 1 }} onPress={() => i.ean && router.push(`/prodotto/${i.ean}`)}>
              <Text style={[{ fontSize: 16 }, i.done && { textDecorationLine: 'line-through', color: c.mut }]}>{i.name}</Text>
              {L && <Text style={{ color: L.color, fontWeight: '600', fontSize: 13 }}>{L.label}</Text>}
            </Pressable>
            <Pressable onPress={async () => { await removeItem(i); load(); }} accessibilityLabel="Rimuovi"><Text style={s.mut}>✕</Text></Pressable>
          </View>
        );
      })}
      </View>
      ))}

      <View style={s.card}>
        <Text style={{ fontWeight: '600' }}>Lista condivisa con la famiglia</Text>
        {!premium ? (
          <Pressable onPress={() => router.push('/premium')}><Text style={s.link}>Disponibile con Premium</Text></Pressable>
        ) : listId ? (
          <>
            <Text style={s.mut}>La lista è condivisa: le modifiche arrivano a tutti. Contiene solo i nomi dei prodotti, mai profili, intolleranze o diagnosi.</Text>
            <Revoca onDone={(k) => setMsg(`Accesso revocato a tutti. Nuovo codice da dare a chi vuoi: ${k}`)} />
            <Pressable onPress={async () => { await leaveList(); load(); }}><Text style={s.link}>Esci dalla lista condivisa</Text></Pressable>
          </>
        ) : (
          <>
            <Pressable style={s.btn} onPress={async () => { const k = await shareList(); setMsg(`Codice da dare ai familiari: ${k}`); load(); }}><Text style={s.btnT}>Condividi la mia lista</Text></Pressable>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Input style={{ flex: 1 }} value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={6} placeholder="Hai un codice? Es. K7Q2PX" />
              <Pressable style={s.small} onPress={async () => { try { await joinList(code); setMsg('Ti sei unita alla lista.'); load(); } catch { setMsg('Codice non valido.'); } }}><Text style={{ color: c.onDeep, fontWeight: '600' }}>Entra</Text></Pressable>
            </View>
          </>
        )}
        {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
      </View>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  link: { color: c.deep, textDecorationLine: 'underline' },
  small: { minWidth: 48, minHeight: 46, borderRadius: 12, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 10, marginTop: 10 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 13, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600' },
});

// F192: chi ha creato la lista può togliere l'accesso a tutti (per esempio dopo aver dato il codice alla persona sbagliata)
function Revoca({ onDone }) {
  const { c } = useTheme();
  const [owner, setOwner] = useState(false);
  useEffect(() => { isListOwner().then(setOwner).catch(() => {}); }, []);
  if (!owner) return null;
  const go = () => Alert.alert('Revocare l\'accesso a tutti?', 'Gli altri non vedranno più la lista né le prossime modifiche. Il vecchio codice smette di funzionare.', [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Revoca', style: 'destructive', onPress: async () => { try { onDone(await resetList()); } catch { Alert.alert('Non riuscito', 'Riprova tra poco.'); } } },
  ]);
  return <Pressable onPress={go}><Text style={{ color: c.deep, fontWeight: '600' }}>Revoca l'accesso a tutti e cambia codice</Text></Pressable>;
}
