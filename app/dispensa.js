// Dispensa (Premium): prodotti con scadenza, avviso prima che scadano e ricette con quello che hai.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text, { Input } from '../src/Text';
import { usePremium } from '../src/purchases';
import { getProduct, normalizeCode, getRecentRecalls } from '../src/api';
import { richiamiPerDispensa } from '../src/lotti';
import { getDispensa, addDispensa, removeDispensa, updateDispensa, daRicomprare } from '../src/store';
import { addToList } from '../src/lists';
import { foodsFromReceipt } from '../src/cucina';
import { locale } from '../src/i18n';
import { ensurePermission } from '../src/permissions';
import { useModes } from '../src/mode';
import { perProfili, peggiore, esito as esitoDi, ETICHETTA } from '../src/spesaCheck';
import { trovaMaiPiu } from '../src/maiPiu';

const DAY = 86400000;
const fmt = (t) => new Date(t).toLocaleDateString(locale());
// accetta GG/MM/AAAA, GG/MM/AA o GG/MM (la prossima volta che arriva quella data)
function parseDate(t) {
  const m = (t || '').trim().match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (!m) return null;
  let y = m[3] ? Number(m[3]) : new Date().getFullYear();
  if (y < 100) y += 2000;
  const d = new Date(y, Number(m[2]) - 1, Number(m[1]), 12);
  if (d.getMonth() !== Number(m[2]) - 1) return null;
  if (!m[3] && d.getTime() < Date.now() - 86400000) d.setFullYear(y + 1);   // "12/03" a dicembre = marzo prossimo
  return d.getTime();
}

export default function Dispensa() {
  const { c } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const [perm, ask] = useCameraPermissions();
  const [list, setList] = useState([]);
  const [scan, setScan] = useState(false);
  const [item, setItem] = useState(null);   // { ean, name } in attesa della data
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [err, setErr] = useState('');
  const lock = useRef(false);
  const { profiles } = useModes();
  const [ordine, setOrdine] = useState('scadenza');   // 'scadenza' | 'adatti' | 'evita'
  const [esiti, setEsiti] = useState({});            // ean → esito per tutta la famiglia

  useEffect(() => { getDispensa().then(setList); }, []);
  // F133: arrivo dalla lista della spesa con un prodotto appena comprato: si chiede solo la data
  const { nuovo } = useLocalSearchParams();
  useEffect(() => { if (typeof nuovo === 'string') { try { const x = JSON.parse(nuovo); if (x?.name) { setItem({ ean: x.ean || null }); setName(String(x.name).slice(0, 80)); } } catch { /* parametro non valido */ } } }, [nuovo]);
  // F100: i richiami si confrontano con la dispensa sul telefono, anche per i prodotti non salvati
  const [richiami, setRichiami] = useState([]);
  useEffect(() => { if (list.length) getRecentRecalls().then((r) => setRichiami(richiamiPerDispensa(list, r))).catch(() => {}); }, [list]);
  // Verdetto per tutta la famiglia di ogni prodotto con codice, per ordinare "più adatti in cima"
  useEffect(() => {
    for (const x of list.filter((y) => y.ean && !esiti[y.ean])) {
      Promise.all([getProduct(x.ean).catch(() => null), trovaMaiPiu(x.ean)]).then(([p, mp]) => {
        const e = mp ? 'no' : p ? esitoDi(peggiore(perProfili(p, profiles).map((y) => y.livello))) : 'ignoto';
        setEsiti((o) => ({ ...o, [x.ean]: e }));
      });
    }
  }, [list, profiles]);

  if (!premium) return (
    <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
      <Text>Scansiona quello che compri e inserisci la scadenza: ti avvisiamo 2 giorni prima e ti suggeriamo ricette con quello che hai in casa.</Text>
      <Pressable style={s.btn} onPress={() => router.push('/premium')}><Text style={s.btnT}>Disponibile con Premium</Text></Pressable>
    </View>
  );

  const onScan = async (raw) => {
    const ean = normalizeCode(raw);
    if (!ean || lock.current) return;
    lock.current = true; setScan(false);
    const p = await getProduct(ean).catch(() => null);
    setItem({ ean }); setName(p?.name || '');
  };

  const add = async (exp) => {
    if (!name.trim()) { setErr('Scrivi il nome del prodotto.'); return; }
    if (!exp) { setErr('Data non valida: usa GG/MM/AAAA.'); return; }
    setList(await addDispensa({ ean: item?.ean || null, name: name.trim(), exp }));
    setItem(null); setName(''); setDate(''); setErr(''); lock.current = false;
  };

  const cucina = () => {
    const foods = foodsFromReceipt(list.map((x) => x.name));
    router.push({ pathname: '/cucina', params: foods.length ? { foods: foods.join(',') } : {} });
  };

  const today = Date.now();
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {richiami.length > 0 && (
        <Pressable onPress={() => router.push('/richiami')} style={{ borderWidth: 2, borderColor: '#d7263d', borderRadius: 16, padding: 14, gap: 4 }} accessibilityRole="alert">
          <Text style={{ fontWeight: '600', color: '#d7263d' }}>{richiami.length === 1 ? 'Un possibile richiamo' : `${richiami.length} possibili richiami`} sui prodotti in dispensa</Text>
          <Text>{[...new Set(richiami.map((x) => x.dispensa.name))].join(', ')}: controlla marchio e lotto.</Text>
          <Text style={{ fontSize: 12 }}>Fonte: Ministero della Salute – Avvisi e richiami di prodotti alimentari</Text>
          <Text style={{ color: c.deep, fontWeight: '600' }}>Apri i richiami</Text>
        </Pressable>
      )}
      {scan ? (
        perm?.granted ? (
          <CameraView style={s.cam} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'qr'] }}
            onBarcodeScanned={({ data }) => onScan(data)} />
        ) : <Pressable style={s.btn} onPress={async () => { if (await ensurePermission('camera')) await ask(); }}><Text style={s.btnT}>Attiva la fotocamera</Text></Pressable>
      ) : item ? (
        <View style={s.card}>
          <Input value={name} onChangeText={setName} placeholder="Nome del prodotto" />
          <Text style={{ fontWeight: '600' }}>Quando scade?</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {[[3, '3 giorni'], [7, '1 settimana'], [30, '1 mese'], [180, '6 mesi']].map(([n, l]) => (
              <Pressable key={n} style={s.chip} onPress={() => add(today + n * DAY)}><Text>{l}</Text></Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input style={{ flex: 1 }} value={date} onChangeText={setDate} placeholder="Oppure GG/MM/AAAA" keyboardType="numbers-and-punctuation" />
            <Pressable style={s.small} onPress={() => add(parseDate(date))}><Text style={{ fontWeight: '600' }}>Aggiungi</Text></Pressable>
          </View>
          {!!err && <Text style={{ color: '#d7263d' }}>{err}</Text>}
          <Pressable onPress={() => { setItem(null); lock.current = false; }}><Text style={{ color: c.deep, textAlign: 'center' }}>Annulla</Text></Pressable>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[s.btn, { flex: 1 }]} onPress={() => { lock.current = false; setScan(true); }}><Text style={s.btnT}>Scansiona</Text></Pressable>
          <Pressable style={[s.btnO, { flex: 1 }]} onPress={() => setItem({ ean: null })}><Text style={{ color: c.deep, fontWeight: '600' }}>Aggiungi a mano</Text></Pressable>
        </View>
      )}

      {list.length > 0 && (
        <Pressable style={s.btnO} onPress={cucina}><Text style={{ color: c.deep, fontWeight: '600' }}>Cosa cucino con quello che ho?</Text></Pressable>
      )}
      {daRicomprare(list).length > 0 && (
        <View style={[s.card, { borderColor: c.deep, borderWidth: 2 }]}>
          <Text style={{ fontWeight: '600' }}>Da ricomprare</Text>
          <Text>{daRicomprare(list).map((x) => x.name).join(', ')}: sei sotto la scorta che hai scelto.</Text>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable onPress={async () => { const r = daRicomprare(list); for (const x of r) await addToList({ ean: x.ean, name: x.name }); let l = list; for (const x of r) l = await updateDispensa(x.at, { proposto: true }); setList(l); }}><Text style={{ color: c.deep, fontWeight: '600' }}>Aggiungi alla lista della spesa</Text></Pressable>
            <Pressable onPress={async () => { let l = list; for (const x of daRicomprare(list)) l = await updateDispensa(x.at, { proposto: true }); setList(l); }}><Text style={s.mut}>Non ora</Text></Pressable>
          </View>
        </View>
      )}
      {list.length === 0 && !item && !scan && <Text style={s.mut}>La dispensa è vuota. Scansiona un prodotto per iniziare.</Text>}
      {list.length > 1 && (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {[['scadenza', 'Per scadenza'], ['adatti', 'Più adatti in cima'], ['evita', 'Da evitare in cima']].map(([k, l]) => (
            <Pressable key={k} onPress={() => setOrdine(k)} style={[s.chip, ordine === k && { backgroundColor: c.deep, borderColor: c.deep }]} accessibilityRole="radio" accessibilityState={{ checked: ordine === k }}>
              <Text style={ordine === k ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {[...list].sort((a, b) => {
        const R = { ok: 0, verifica: 1, ignoto: 2, no: 3 };
        if (ordine === 'scadenza') return (a.exp || 0) - (b.exp || 0);
        const d = (R[esiti[a.ean] || 'ignoto'] - R[esiti[b.ean] || 'ignoto']) * (ordine === 'adatti' ? 1 : -1);
        return d || (a.exp || 0) - (b.exp || 0);
      }).map((x) => {
        const days = Math.ceil((x.exp - today) / DAY);
        const col = days < 0 ? '#d7263d' : days <= 2 ? '#ef7d22' : c.mut;
        return (
          <View key={x.at} style={s.row}>
            {!!x.ean && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: esiti[x.ean] ? ETICHETTA[esiti[x.ean]].colore : c.line }} accessibilityLabel={esiti[x.ean] ? ETICHETTA[esiti[x.ean]].testo : 'Controllo in corso'} />}
            <Pressable style={{ flex: 1 }} onPress={() => x.ean && router.push(`/prodotto/${x.ean}`)}>
              <Text style={{ fontWeight: '600' }}>{x.name}</Text>
              <Text style={{ color: col }}>{days < 0 ? `Scaduto il ${fmt(x.exp)}` : days === 0 ? 'Scade oggi' : `Scade il ${fmt(x.exp)} (tra ${days} ${days === 1 ? 'giorno' : 'giorni'})`}</Text>
              <Pressable onPress={async () => setList(await updateDispensa(x.at, { soglia: ((x.soglia || 0) + 1) % 4 }))} hitSlop={6} accessibilityRole="button">
                <Text style={[s.mut, { fontSize: 13 }]}>{x.soglia ? `Scorta minima: ${x.soglia} (tocca per cambiare)` : 'Imposta una scorta minima'}</Text>
              </Pressable>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable onPress={async () => setList(await updateDispensa(x.at, { qty: (x.qty ?? 1) - 1 }))} disabled={(x.qty ?? 1) <= 0} style={[s.small, { paddingVertical: 4, opacity: (x.qty ?? 1) <= 0 ? 0.4 : 1 }]} accessibilityLabel={`Togli una confezione di ${x.name}`}><Text style={{ fontSize: 18 }}>−</Text></Pressable>
              <Text style={{ minWidth: 20, textAlign: 'center', fontWeight: '600' }} accessibilityLabel={`Quantità ${x.qty ?? 1}`}>{x.qty ?? 1}</Text>
              <Pressable onPress={async () => setList(await updateDispensa(x.at, { qty: (x.qty ?? 1) + 1 }))} style={[s.small, { paddingVertical: 4 }]} accessibilityLabel={`Aggiungi una confezione di ${x.name}`}><Text style={{ fontSize: 18 }}>+</Text></Pressable>
            </View>
            <Pressable onPress={async () => setList(await removeDispensa(x.at))} hitSlop={10}><Text style={s.mut}>Finito ✕</Text></Pressable>
          </View>
        );
      })}
      <Text style={[s.mut, { fontSize: 13 }]}>La dispensa resta solo sul tuo telefono.</Text>
      {richiami.length > 0 && <FontiUfficiali chiavi={['richiami']} />}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  cam: { height: 300, borderRadius: 16, overflow: 'hidden' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  small: { paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: c.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
});
