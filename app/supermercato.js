// Spesa al supermercato: parti dalla lista della spesa, tocchi un prodotto, inquadri il codice a barre
// e vedi subito se va bene per ogni persona della famiglia (bambini compresi). Alla fine, il riepilogo.
// Tutto resta sul telefono; la lista è la stessa della "Lista della spesa".
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollView, View, Pressable, StyleSheet, Modal, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getItems, addToList, toggleItem, getListId, ascoltaLista } from '../src/lists';
import { getProduct, normalizeCode } from '../src/api';
import { useModes } from '../src/mode';
import { ensurePermission } from '../src/permissions';
import { perProfili, riepilogo, peggiore, esito, ETICHETTA } from '../src/spesaCheck';
import { codiceBanco } from '../src/banco';
import Icon from '../src/components/Icon';
import { contaEvento } from '../src/api';

const K = 'sessione_spesa';

export default function Supermercato() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles } = useModes();
  const [perm, ask] = useCameraPermissions();
  const [items, setItems] = useState([]);
  const [ses, setSes] = useState({});            // { [chiave]: { ean, nome, profili, extra } }
  const [cam, setCam] = useState(null);          // { item } oppure { extra: true }
  const [busy, setBusy] = useState(false);
  const [fine, setFine] = useState(false);
  const [nuovo, setNuovo] = useState('');
  const visto = useRef({});

  const load = async () => {
    setItems(await getItems().catch(() => []));
    try { setSes(JSON.parse(await AsyncStorage.getItem(K)) || {}); } catch { setSes({}); }
  };
  useFocusEffect(useCallback(() => { load(); contaEvento('supermercato'); }, []));
  const [listId, setListId] = useState(null);
  const { bottom } = useSafeAreaInsets();   // sopra i tasti del telefono
  useEffect(() => { getListId().then(setListId).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => ascoltaLista(listId, load), [listId]));
  const salva = (v) => { setSes(v); AsyncStorage.setItem(K, JSON.stringify(v)).catch(() => {}); };

  const apri = async (target) => {
    if (!perm?.granted) { if (!(await ensurePermission('camera'))) return; const r = await ask(); if (!r.granted) return; }
    visto.current = {}; setCam(target);
  };

  const onScan = async (raw) => {
    const ean = normalizeCode(raw);
    if (!ean || busy || visto.current[ean]) return;
    visto.current[ean] = true;
    setBusy(true);
    const target = cam;
    const banco = codiceBanco(ean);   // etichetta della bilancia: codice interno del negozio, non si cerca
    const p = banco ? null : await getProduct(ean).catch(() => null);
    const motivo = banco ? 'Prodotto del banco: chiedi ingredienti, allergeni e come viene affettato' : 'Prodotto non trovato';
    const profili = p ? perProfili(p, profiles) : profiles.map((pr) => ({ id: pr.id, nome: pr.name, bambino: !!pr.child, livello: 'X', esito: 'ignoto', motivo }));
    const chiave = target?.item ? target.item.id : `extra-${ean}`;
    salva({ ...ses, [chiave]: { ean, nome: p?.name || (banco ? 'Prodotto del banco' : `Codice ${ean}`), trovato: !!p, profili, extra: !target?.item } });
    if (target?.item && !target.item.done) { await toggleItem(target.item).catch(() => {}); setItems(await getItems().catch(() => items)); }
    setBusy(false); setCam(null);
    const no = profili.filter((x) => x.esito === 'no');
    const tutto = esito(peggiore(profili.map((x) => x.livello)));
    Haptics.notificationAsync(tutto === 'ok' ? Haptics.NotificationFeedbackType.Success : tutto === 'no' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    if (no.length) {
      Alert.alert('Attenzione', `${p?.name || 'Questo prodotto'} non va bene per ${no.map((x) => x.nome + (x.bambino ? ' (bambino)' : '')).join(', ')}.\n\n${no.map((x) => `${x.nome}: ${x.motivo}`).join('\n')}`,
        [{ text: 'Ho capito' }, { text: 'Vedi alternative', onPress: () => router.push(`/prodotto/${ean}`) }]);
    }
  };

  const aggiungi = async () => {
    if (!nuovo.trim()) return;
    await addToList({ name: nuovo.trim() }); setNuovo(''); setItems(await getItems().catch(() => items));
  };
  const nuovaSpesa = () => Alert.alert('Nuova spesa?', 'Cancella i controlli di questa spesa. La lista resta com\'è.', [
    { text: 'Annulla', style: 'cancel' }, { text: 'Ricomincia', onPress: () => { salva({}); setFine(false); } },
  ]);

  const controllati = Object.values(ses).map((x) => ({ nome: x.nome, profili: x.profili }));
  const daPrendere = items.filter((i) => !i.done && !ses[i.id]);
  const extra = Object.entries(ses).filter(([, x]) => x.extra);

  if (fine) {
    const r = riepilogo(controllati, profiles);
    return (
      <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
        <Text style={s.h1} accessibilityRole="header">Riepilogo della spesa</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {['ok', 'verifica', 'no', 'ignoto'].map((k) => (
            <View key={k} style={[s.tot, { borderColor: ETICHETTA[k].colore }]}>
              <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.4, color: ETICHETTA[k].colore }}>{r.conta[k]}</Text>
              <Text style={{ fontSize: 12, color: c.mut, textAlign: 'center' }}>{ETICHETTA[k].testo}</Text>
            </View>
          ))}
        </View>
        {r.perPersona.length === 0 && controllati.length > 0 && <Text style={{ fontWeight: '600', color: ETICHETTA.ok.colore }}>Nessun prodotto da evitare per la famiglia.</Text>}
        {r.perPersona.map((pp) => (
          <View key={pp.nome} style={[s.card, { borderLeftWidth: 4, borderLeftColor: ETICHETTA.no.colore }]}>
            <Text style={{ fontWeight: '600' }}>{`Da non dare a ${pp.nome}${pp.bambino ? ' (bambino)' : ''}`}</Text>
            {pp.no.map((x) => <Text key={x.nome} style={s.mut}>{`• ${x.nome}${x.motivo ? ` — ${x.motivo}` : ''}`}</Text>)}
          </View>
        ))}
        {daPrendere.length > 0 && (
          <View style={s.card}>
            <Text style={{ fontWeight: '600' }}>{`Ancora da prendere (${daPrendere.length})`}</Text>
            {daPrendere.map((i) => <Text key={i.id} style={s.mut}>{`• ${i.name}`}</Text>)}
          </View>
        )}
        <Text style={[s.mut, { fontSize: 12 }]}>Indicativo: in caso di dubbio vale sempre l'etichetta sulla confezione.</Text>
        <Pressable style={s.btnO} onPress={() => setFine(false)}><Text style={s.btnOT}>Torna alla lista</Text></Pressable>
        <Pressable style={s.btn} onPress={nuovaSpesa}><Text style={s.btnT}>Nuova spesa</Text></Pressable>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={s.wrap}>
        <Text style={s.mut}>{`Tocca un prodotto della lista quando lo prendi e inquadra il codice a barre. Controllo per: ${profiles.map((p) => p.name + (p.child ? ' (bambino)' : '')).join(', ')}.`}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input style={{ flex: 1 }} value={nuovo} onChangeText={setNuovo} placeholder="Aggiungi alla lista (es. latte)" onSubmitEditing={aggiungi} />
          <Pressable style={s.piu} onPress={aggiungi} accessibilityLabel="Aggiungi"><Text style={{ color: c.onDeep, fontWeight: '600', fontSize: 18 }}>+</Text></Pressable>
        </View>
        {items.length === 0 && extra.length === 0 && <Text style={s.mut}>La lista è vuota: aggiungi qui i prodotti da comprare, oppure scansiona direttamente.</Text>}
        {[...items.map((i) => [i.id, i, ses[i.id]]), ...extra.map(([k, x]) => [k, null, x])].map(([k, i, x]) => (
          <Pressable key={k} style={s.riga} onPress={() => (i ? apri({ item: i }) : router.push(`/prodotto/${x.ean}`))} accessibilityRole="button"
            accessibilityLabel={x ? `${i?.name || x.nome}: ${ETICHETTA[esito(peggiore(x.profili.map((p) => p.livello)))].testo}` : `${i.name}, tocca per scansionare`}>
            <View style={[s.check, x && { backgroundColor: ETICHETTA[esito(peggiore(x.profili.map((p) => p.livello)))].colore, borderColor: 'transparent' }]}>
              {x ? <Icon name="check" size={16} color="#fff" /> : <Icon name="scan" size={16} color={c.deep} />}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontWeight: '600' }}>{i ? i.name : x.nome}{!i ? '  · fuori lista' : ''}</Text>
              {x && i && x.nome !== i.name && <Text style={[s.mut, { fontSize: 13 }]} numberOfLines={1}>{x.nome}</Text>}
              {x && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {x.profili.map((p) => (
                    <View key={p.id} style={[s.tag, { backgroundColor: ETICHETTA[p.esito].colore }]}>
                      <Text style={s.tagT}>{`${p.nome}: ${ETICHETTA[p.esito].testo}`}</Text>
                    </View>
                  ))}
                </View>
              )}
              {x && x.profili.filter((p) => p.esito !== 'ok' && p.motivo).slice(0, 2).map((p) => <Text key={p.id} style={[s.mut, { fontSize: 13 }]}>{`${p.nome}: ${p.motivo}`}</Text>)}
            </View>
          </Pressable>
        ))}
      </ScrollView>
      <View style={[s.barra, { paddingBottom: 16 + bottom }]}>
        <Pressable style={[s.btnO, { flex: 1 }]} onPress={() => apri({ extra: true })}><Icon name="scan" color={c.deep} /><Text style={s.btnOT}>Fuori lista</Text></Pressable>
        <Pressable style={[s.btn, { flex: 1 }]} onPress={() => { setFine(true); contaEvento('fine_spesa'); }}><Icon name="checklist" color={c.onDeep} /><Text style={s.btnT}>Fine spesa</Text></Pressable>
      </View>

      <Modal visible={!!cam} animationType="slide" onRequestClose={() => setCam(null)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={({ data }) => onScan(data)} />
          <View style={[s.camInfo, { paddingBottom: 40 + bottom }]}>
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16, textAlign: 'center' }}>{cam?.item ? `Inquadra il codice di: ${cam.item.name}` : 'Inquadra il codice a barre'}</Text>
            {busy ? <ActivityIndicator color="#fff" /> : (
              <Pressable onPress={() => setCam(null)} style={s.annulla}><Text style={{ color: '#000', fontWeight: '600' }}>Annulla</Text></Pressable>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 150 },
  h1: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  riga: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 16, padding: 12 },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: c.deep, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  tagT: { color: '#fff', fontSize: 12, fontWeight: '600' },
  tot: { flex: 1, borderWidth: 1.5, borderRadius: 14, paddingVertical: 10, alignItems: 'center', backgroundColor: c.card },
  piu: { width: 48, minHeight: 46, borderRadius: 12, backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center' },
  barra: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, padding: 16, backgroundColor: c.bg, borderTopWidth: 1, borderColor: c.line },
  btn: { flexDirection: 'row', gap: 8, backgroundColor: c.deep, borderRadius: 13, padding: 14, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { flexDirection: 'row', gap: 8, borderWidth: 1.5, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center', justifyContent: 'center' },
  btnOT: { color: c.deep, fontWeight: '600', fontSize: 16 },
  camInfo: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 24, paddingBottom: 40, gap: 14, backgroundColor: 'rgba(0,0,0,0.6)' },
  annulla: { backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center' },
});
