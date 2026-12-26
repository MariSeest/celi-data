// I miei prodotti sicuri: si crea da sola dalla cronologia, con i prodotti adatti a TUTTI i profili che scansioni più spesso.
// Base per la spesa (+ lista), e con "Avvisami" diventano prodotti salvati: arrivano gli avvisi di richiamo e di ricetta cambiata.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { getHistory } from '../src/history';
import { getProduct, getVersioni, getRecalls } from '../src/api';
import { saveProduct, getSavedEans } from '../src/store';
import { addToList } from '../src/lists';
import { useModes } from '../src/mode';
import { cambioRecente } from '../src/spesaCheck';

const MAX = 40;

export default function Sicuri() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const [lista, setLista] = useState(null);
  const [salvati, setSalvati] = useState(new Set());
  const [avvisi, setAvvisi] = useState({});   // ean -> testo (richiamo o ricetta cambiata)
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const carica = useCallback(() => {
    getHistory().then(async (h) => {
      // adatti a tutti i profili di adesso (esito dell'ultima scansione), i più scansionati prima
      const ok = h.filter((x) => modes.every((m) => ['A', 'B'].includes(x.levels?.[m])))
        .sort((a, b) => (b.n || 1) - (a.n || 1) || b.at - a.at).slice(0, MAX);
      setLista(ok);
      getSavedEans().then(setSalvati).catch(() => {});
      const av = {};
      const richiami = await getRecalls().catch(() => []);
      for (const r of richiami) if (r.ean) av[r.ean] = `Richiamato dal Ministero della Salute: ${r.reason || 'apri il richiamo'}`;
      await Promise.all(ok.slice(0, 20).map((x) => getVersioni(x.ean).then((v) => { const t = cambioRecente(v); if (t && !av[x.ean]) av[x.ean] = t; }).catch(() => {})));
      setAvvisi(av);
    }).catch(() => setLista([]));
  }, [modes.join(',')]);
  useFocusEffect(carica);

  const avvisami = async () => {
    setBusy(true); setMsg('');
    let n = 0;
    for (const x of (lista || []).filter((y) => !salvati.has(y.ean))) {
      const p = await getProduct(x.ean).catch(() => null);   // serve l'impronta della ricetta per l'avviso "ricetta cambiata"
      if (p) { await saveProduct(p).then(() => { n += 1; }).catch(() => {}); }
    }
    setSalvati(await getSavedEans().catch(() => salvati));
    setBusy(false);
    setMsg(n ? `Fatto: riceverai gli avvisi di richiamo e di ricetta cambiata per ${n} ${n === 1 ? 'prodotto' : 'prodotti'}.` : 'Sono già tutti tra i prodotti salvati.');
  };
  const inLista = async (x) => { await addToList({ ean: x.ean, name: x.name }).catch(() => {}); setMsg(`${x.name} aggiunto alla lista della spesa.`); };
  const tuttiInLista = async () => { for (const x of lista || []) await addToList({ ean: x.ean, name: x.name }).catch(() => {}); setMsg('Tutti aggiunti alla lista della spesa.'); };

  if (!lista) return <ActivityIndicator style={{ marginTop: 60 }} size="large" color={c.deep} />;
  const daSalvare = lista.filter((x) => !salvati.has(x.ean)).length;
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>I prodotti adatti a tutti i tuoi profili che scansioni più spesso, presi dalla cronologia del telefono. Usali come base per la spesa.</Text>
      {lista.length === 0 ? (
        <Text>Ancora nessuno: scansiona i prodotti che compri di solito e quelli adatti compariranno qui.</Text>
      ) : (
        <>
          {daSalvare > 0 && (
            <Pressable style={s.btn} onPress={avvisami} disabled={busy} accessibilityRole="button">
              <Text style={s.btnT}>{busy ? 'Un momento…' : `Avvisami di richiami e cambi di ricetta (${daSalvare})`}</Text>
            </Pressable>
          )}
          <Pressable style={s.btnO} onPress={tuttiInLista} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '600' }}>Metti tutti nella lista della spesa</Text></Pressable>
          {!!msg && <Text style={{ color: c.deep }}>{msg}</Text>}
          {lista.map((x) => (
            <View key={x.ean} style={s.card}>
              <Pressable onPress={() => router.push(`/prodotto/${x.ean}`)} accessibilityRole="button">
                <Text style={{ fontWeight: '600' }}>{x.name}{x.brand ? ` · ${x.brand}` : ''}</Text>
                <Text style={[s.mut, { fontSize: 13 }]}>{`Scansionato ${x.n || 1} ${(x.n || 1) === 1 ? 'volta' : 'volte'}${salvati.has(x.ean) ? ' · avvisi attivi' : ''}`}</Text>
                {!!avvisi[x.ean] && <Text style={{ color: '#b7791f', fontWeight: '600', fontSize: 13 }}>{avvisi[x.ean]}</Text>}
              </Pressable>
              <Pressable onPress={() => inLista(x)} hitSlop={8} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '600' }}>+ Lista della spesa</Text></Pressable>
            </View>
          ))}
          <Text style={[s.mut, { fontSize: 12 }]}>L'esito è quello dell'ultima scansione: le ricette cambiano, controlla sempre l'etichetta.</Text>
        </>
      )}
      <FontiUfficiali chiavi={['richiami', 'registro']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 12, gap: 8 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnO: { borderWidth: 1, borderColor: c.deep, borderRadius: 999, padding: 13, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
