// Spesa ricorrente: la lista pronta dei prodotti di ogni settimana, controllata per tutta la famiglia, in lista con un tocco.
import { useCallback, useState } from 'react';
import { FlatList, View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { useModes } from '../src/mode';
import { getRicorrenti, togliRicorrente, toggleRicorrente } from '../src/ricorrente';
import { getHistory } from '../src/history';
import { getItems, addToList } from '../src/lists';
import { getProduct } from '../src/api';
import { perProfili, peggiore, esito, ETICHETTA } from '../src/spesaCheck';
import { trovaMaiPiu } from '../src/maiPiu';

export default function Ricorrente() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles } = useModes();
  const [lista, setLista] = useState([]);
  const [esiti, setEsiti] = useState({});
  const [suggeriti, setSuggeriti] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const carica = async () => {
    const l = await getRicorrenti(); setLista(l);
    const h = await getHistory().catch(() => []);
    setSuggeriti(h.filter((x) => (x.n || 1) >= 3 && !l.some((y) => y.ean === x.ean)).slice(0, 6));
    for (const x of l) {
      Promise.all([getProduct(x.ean).catch(() => null), trovaMaiPiu(x.ean)]).then(([p, mp]) => {
        const e = mp ? { esito: 'no', motivo: 'Nella lista "mai più"' } : p ? (() => { const pp = perProfili(p, profiles); const lv = peggiore(pp.map((y) => y.livello)); return { esito: esito(lv), motivo: pp.filter((y) => y.esito !== 'ok').map((y) => `${y.nome}: ${y.motivo || ETICHETTA[y.esito].testo}`).join(' · ') }; })() : { esito: 'ignoto', motivo: 'Dati non disponibili' };
        setEsiti((o) => ({ ...o, [x.ean]: e }));
      });
    }
  };
  useFocusEffect(useCallback(() => { carica(); }, [profiles]));

  const tutto = async () => {
    setBusy(true);
    const gia = new Set((await getItems().catch(() => [])).filter((i) => !i.done).map((i) => i.ean));
    const da = lista.filter((x) => !gia.has(x.ean) && esiti[x.ean]?.esito !== 'no');
    for (const x of da) await addToList({ ean: x.ean, name: x.name });
    const saltati = lista.filter((x) => esiti[x.ean]?.esito === 'no').length;
    setMsg(`${da.length} prodotti aggiunti alla lista della spesa${saltati ? `; ${saltati} non aggiunti perché da evitare` : ''}.`);
    setBusy(false);
  };

  return (
    <FlatList keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} data={lista} keyExtractor={(x) => x.ean}
      ListHeaderComponent={(
        <View style={{ gap: 10 }}>
          <Text style={s.mut}>I prodotti che compri ogni settimana, ricontrollati ogni volta per tutta la famiglia. Per aggiungerne uno, apri la sua scheda e tocca "Lo compro ogni settimana".</Text>
          {!!lista.length && (
            <Pressable onPress={tutto} disabled={busy} style={s.btn} accessibilityRole="button">
              {busy ? <ActivityIndicator color={c.onDeep} /> : <Text style={s.btnT}>Metti tutto nella lista della spesa</Text>}
            </Pressable>
          )}
          {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
        </View>
      )}
      ListEmptyComponent={<Text style={[s.mut, { textAlign: 'center', marginTop: 20 }]}>Ancora nessun prodotto ricorrente.</Text>}
      renderItem={({ item }) => {
        const e = esiti[item.ean];
        return (
          <View style={s.riga}>
            <View style={[s.dot, { backgroundColor: e ? ETICHETTA[e.esito].colore : c.line }]} />
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/prodotto/${item.ean}`)} accessibilityRole="button">
              <Text style={{ fontWeight: '700' }} numberOfLines={1}>{item.name || item.ean}</Text>
              <Text style={[s.mut, { fontSize: 13 }]} numberOfLines={2}>{e ? (e.esito === 'ok' ? 'Va bene per tutti' : e.motivo || ETICHETTA[e.esito].testo) : 'Controllo…'}</Text>
            </Pressable>
            <Pressable onPress={async () => setLista(await togliRicorrente(item.ean))} accessibilityRole="button" accessibilityLabel={`Togli ${item.name}`}><Text style={{ color: c.deep, fontWeight: '700' }}>Togli</Text></Pressable>
          </View>
        );
      }}
      ListFooterComponent={suggeriti.length ? (
        <View style={{ gap: 8, marginTop: 16 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>Li scansioni spesso: aggiungerli?</Text>
          {suggeriti.map((x) => (
            <Pressable key={x.ean} onPress={async () => { await toggleRicorrente(x); carica(); }} style={s.sugg} accessibilityRole="button">
              <Text style={{ flex: 1 }} numberOfLines={1}>{x.name}</Text><Text style={{ color: c.deep, fontWeight: '700' }}>+ Aggiungi</Text>
            </Pressable>
          ))}
        </View>
      ) : null} />
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  mut: { color: c.mut },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '700', fontSize: 16 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  sugg: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 13, backgroundColor: c.soft },
});
