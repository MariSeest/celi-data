// Conta carboidrati: componi il pasto (scansione, ricerca o a mano) e vedi il totale di carboidrati e zuccheri.
// Non calcola dosi di insulina: quello spetta al diabetologo. I pasti restano solo sul telefono.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getProduct, searchProducts, normalizeCode, searchGenericFoods } from '../src/api';
import HealthNote from '../src/components/HealthNote';
import { locale } from '../src/i18n';
import { ensurePermission } from '../src/permissions';
import { dec1x } from '../src/format';

const KEY = 'pasti_carboidrati';
const r1 = (n) => Math.round(n * 10) / 10;
const fmt = dec1x;
const num = (t) => { const v = parseFloat(String(t).replace(',', '.')); return Number.isFinite(v) ? v : null; };

export default function Carboidrati() {
  const { c } = useTheme(); const s = makeS(c);
  const [perm, ask] = useCameraPermissions();
  const [items, setItems] = useState([]);       // { id, name, carbs100, sugars100, grams }
  const [mode, setMode] = useState(null);       // 'scan' | 'cerca' | 'mano'
  const [q, setQ] = useState('');
  const [found, setFound] = useState([]);
  const [sfusi, setSfusi] = useState([]);
  const [manual, setManual] = useState({ name: '', carbs: '' });
  const [history, setHistory] = useState([]);
  const [msg, setMsg] = useState('');
  const lock = useRef(false);

  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => setHistory(v ? JSON.parse(v) : [])).catch(() => {}); }, []);
  useEffect(() => {
    if (mode !== 'cerca' || q.trim().length < 2) { setFound([]); return undefined; }
    const t = setTimeout(() => {
      searchProducts({ q, mode: 'zuccheri' }).then((r) => setFound(r.filter((x) => x.carbs != null).slice(0, 15))).catch(() => {});
      searchGenericFoods(q).then((r) => setSfusi(r.filter((x) => x.carbs != null).slice(0, 8))).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [q, mode]);

  const add = (name, carbs100, sugars100) => {
    setItems((l) => [...l, { id: Date.now() + Math.random(), name, carbs100, sugars100, grams: '100' }]);
    setMode(null); setQ(''); setMsg('');
  };
  const onScan = async (raw) => {
    const ean = normalizeCode(raw);
    if (!ean || lock.current) return;
    lock.current = true;
    const p = await getProduct(ean).catch(() => null);
    if (p?.carbs == null) setMsg('Questo prodotto non ha i carboidrati in etichetta nei nostri dati: aggiungilo a mano leggendo la tabella nutrizionale.');
    else add(p.name, p.carbs, p.sugars);
    setTimeout(() => { lock.current = false; }, 1500);
  };
  const setGrams = (id, g) => setItems((l) => l.map((x) => (x.id === id ? { ...x, grams: g } : x)));
  const remove = (id) => setItems((l) => l.filter((x) => x.id !== id));

  const rows = items.map((x) => {
    const g = num(x.grams) || 0;
    return { ...x, carbs: (x.carbs100 * g) / 100, sugars: x.sugars100 != null ? (x.sugars100 * g) / 100 : null };
  });
  const tot = rows.reduce((a, x) => a + x.carbs, 0);
  const totS = rows.reduce((a, x) => a + (x.sugars || 0), 0);

  const save = async () => {
    const meal = { at: Date.now(), carbs: r1(tot), sugars: r1(totS), items: rows.map((x) => `${x.name} (${x.grams} g)`) };
    const h = [meal, ...history].slice(0, 30);
    setHistory(h); setItems([]);
    await AsyncStorage.setItem(KEY, JSON.stringify(h)).catch(() => {});
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.mut}>Componi il pasto: per ogni alimento scrivi quanti grammi mangi e ti diciamo i carboidrati totali.</Text>
      <HealthNote />

      <View style={s.total}>
        <Text style={{ color: c.onDeep, fontSize: 15 }}>Carboidrati del pasto</Text>
        <Text style={{ color: c.onDeep, fontSize: 40, fontWeight: '800', letterSpacing: -0.4 }}>{fmt(tot)} g</Text>
        <Text style={{ color: c.onDeep }}>di cui zuccheri {fmt(totS)} g</Text>
      </View>

      {rows.map((x) => (
        <View key={x.id} style={s.item}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600' }} numberOfLines={2}>{x.name}</Text>
            <Text style={[s.mut, { fontSize: 13 }]}>{fmt(x.carbs100)} g carboidrati per 100 g → <Text style={{ fontWeight: '600' }}>{fmt(x.carbs)} g</Text></Text>
          </View>
          <Input style={{ width: 76, textAlign: 'center' }} value={x.grams} onChangeText={(g) => setGrams(x.id, g)} keyboardType="decimal-pad" accessibilityLabel={`Grammi di ${x.name}`} />
          <Text style={s.mut}>g</Text>
          <Pressable onPress={() => remove(x.id)} hitSlop={10} accessibilityLabel="Rimuovi"><Text style={s.mut}>✕</Text></Pressable>
        </View>
      ))}

      {!mode && (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pressable style={s.btnO} onPress={() => { lock.current = false; setMode('scan'); }}><Text style={s.btnOT}>Scansiona</Text></Pressable>
          <Pressable style={s.btnO} onPress={() => setMode('cerca')}><Text style={s.btnOT}>Cerca</Text></Pressable>
          <Pressable style={s.btnO} onPress={() => setMode('mano')}><Text style={s.btnOT}>A mano</Text></Pressable>
        </View>
      )}

      {mode === 'scan' && (perm?.granted ? (
        <CameraView style={s.cam} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'qr'] }} onBarcodeScanned={({ data }) => onScan(data)} />
      ) : <Pressable style={s.btn} onPress={async () => { if (await ensurePermission('camera')) await ask(); }}><Text style={s.btnT}>Attiva la fotocamera</Text></Pressable>)}

      {mode === 'cerca' && (
        <View style={{ gap: 6 }}>
          <Input value={q} onChangeText={setQ} placeholder="Cerca un prodotto, una marca o un alimento sfuso (es. mela)" autoFocus />
          {sfusi.length > 0 && <Text style={[s.mut, { fontSize: 12, fontWeight: '600' }]}>ALIMENTI SFUSI</Text>}
          {sfusi.map((f) => (
            <Pressable key={f.code} style={s.found} onPress={() => add(f.name_it, Number(f.carbs), f.sugars != null ? Number(f.sugars) : null)}>
              <Text style={{ flex: 1 }} numberOfLines={1}>{f.name_it}</Text>
              <Text style={s.mut}>{fmt(f.carbs)} g / 100 g</Text>
            </Pressable>
          ))}
          {sfusi.length > 0 && found.length > 0 && <Text style={[s.mut, { fontSize: 12, fontWeight: '600' }]}>PRODOTTI CONFEZIONATI</Text>}
          {found.map((f) => (
            <Pressable key={f.ean} style={s.found} onPress={() => add(f.name, f.carbs, f.sugars)}>
              <Text style={{ flex: 1 }} numberOfLines={1}>{f.name}</Text>
              <Text style={s.mut}>{fmt(f.carbs)} g / 100 g</Text>
            </Pressable>
          ))}
        </View>
      )}

      {mode === 'mano' && (
        <View style={{ gap: 8 }}>
          <Input value={manual.name} onChangeText={(t) => setManual({ ...manual, name: t })} placeholder="Alimento (es. pane senza glutine)" />
          <Input value={manual.carbs} onChangeText={(t) => setManual({ ...manual, carbs: t })} placeholder="Carboidrati per 100 g (dalla tabella)" keyboardType="decimal-pad" />
          <Pressable style={s.btn} onPress={() => { const v = num(manual.carbs); if (manual.name.trim() && v != null && v <= 100) { add(manual.name.trim(), v, null); setManual({ name: '', carbs: '' }); } else setMsg('Scrivi il nome e i carboidrati per 100 g (da 0 a 100).'); }}>
            <Text style={s.btnT}>Aggiungi</Text>
          </Pressable>
        </View>
      )}
      {mode && <Pressable onPress={() => { setMode(null); setMsg(''); }}><Text style={{ color: c.deep, textAlign: 'center' }}>Chiudi</Text></Pressable>}
      {!!msg && <Text style={{ color: '#d7263d' }}>{msg}</Text>}

      {rows.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[s.btn, { flex: 1 }]} onPress={save}><Text style={s.btnT}>Salva il pasto</Text></Pressable>
          <Pressable style={[s.btnO, { flex: 1 }]} onPress={() => setItems([])}><Text style={s.btnOT}>Svuota</Text></Pressable>
        </View>
      )}

      {history.length > 0 && <Text style={{ fontWeight: '600', fontSize: 16, marginTop: 8 }}>Pasti salvati</Text>}
      {history.map((h) => (
        <View key={h.at} style={s.hist}>
          <Text style={{ fontWeight: '600' }}>{new Date(h.at).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {fmt(h.carbs)} g carboidrati</Text>
          <Text style={[s.mut, { fontSize: 13 }]}>{h.items.join(', ')}</Text>
        </View>
      ))}

      <Text style={[s.mut, { fontSize: 12, marginTop: 8 }]}>Valori degli alimenti sfusi: tabella CIQUAL (ANSES), valori medi per 100 g di parte edibile. I valori vengono dalle etichette e possono contenere errori: controlla sempre la tabella nutrizionale. Celì non calcola le dosi di insulina: per quelle segui le indicazioni del tuo diabetologo. I pasti restano solo sul tuo telefono.</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  mut: { color: c.mut },
  total: { backgroundColor: c.deep, borderRadius: 18, padding: 18, alignItems: 'center', gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line },
  cam: { height: 240, borderRadius: 16, overflow: 'hidden' },
  found: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 14, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 15 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, paddingVertical: 11, paddingHorizontal: 18, alignItems: 'center' },
  btnOT: { color: c.deep, fontWeight: '600' },
  hist: { borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8, gap: 2 },
});
