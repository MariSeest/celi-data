// Foto dello scontrino -> righe con prezzo -> scegli quelle pagate con i buoni SSN -> budget aggiornato.
import { useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text, { Input } from '../src/Text';
import { getHistory } from '../src/history';
import { addSighting } from '../src/api';
import { takePhoto, readText, parseReceipt } from '../src/ocr';
import { addBuono } from '../src/store';
import { foodsFromReceipt } from '../src/cucina';
import { eur } from '../src/format';


// Abbina una riga dello scontrino (spesso abbreviata: "PENNE S/G BARIL") a un prodotto scansionato di recente.
// Due parole "combaciano" se hanno le stesse prime 4 lettere (o la più corta è l'inizio dell'altra).
const parole = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !/^\d+$/.test(w));
const simili = (a, b) => a.slice(0, 4) === b.slice(0, 4) || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)));
function abbina(riga, prodotti) {
  const pr = parole(riga);
  if (!pr.length) return null;
  let best = null;
  for (const p of prodotti) {
    const pp = parole(`${p.name || ''} ${p.brand || ''}`);
    const ok = pr.filter((w) => pp.some((x) => simili(w, x))).length;
    const score = ok / pr.length;
    if (ok >= 1 && score >= 0.5 && (!best || score > best.score)) best = { p, score };
  }
  return best?.p || null;
}

export default function Scontrino() {
  const { c } = useTheme(); const s = makeS(c);
  const [st, setSt] = useState('idle');
  const [rows, setRows] = useState([]);

  const shoot = async () => {
    try {
      const uri = await takePhoto(); if (!uri) return;
      setSt('busy');
      const r = parseReceipt(await readText(uri));
      setRows(r.map((x, i) => ({ ...x, id: i, on: false })));
      setSt(r.length ? 'pick' : 'err');
    } catch { setSt('err'); }
  };
  const save = async () => {
    for (const r of rows.filter((x) => x.on)) await addBuono({ ean: null, name: r.name, eur: r.eur });
    router.back();
  };
  const tot = rows.filter((x) => x.on).reduce((a, x) => a + x.eur, 0);

  // Prezzi nel database di Celì (restano solo nostri): ogni riga abbinata a un prodotto scansionato negli ultimi 60 giorni
  const [prezzi, setPrezzi] = useState(null);   // [{ id, riga, eur, p, on }]
  const [negozio, setNegozio] = useState('');
  const [citta, setCitta] = useState('');
  const [msgPrezzi, setMsgPrezzi] = useState('');
  const apriPrezzi = async () => {
    const recenti = (await getHistory()).filter((x) => x.ean && Date.now() - (x.at || 0) < 60 * 864e5).slice(0, 200);
    setPrezzi(rows.map((r) => { const p = abbina(r.name, recenti); return { id: r.id, riga: r.name, eur: r.eur, p, on: !!p }; }).filter((x) => x.p));
    setMsgPrezzi('');
  };
  const salvaPrezzi = async () => {
    const scelti = (prezzi || []).filter((x) => x.on && x.eur > 0 && x.eur < 500);
    if (!negozio.trim()) { setMsgPrezzi('Scrivi il negozio (es. Coop).'); return; }
    if (!scelti.length) { setMsgPrezzi('Scegli almeno un prodotto.'); return; }
    let ok = 0;
    for (const x of scelti) {
      const { error } = await addSighting(x.p.ean, negozio, citta, Math.round(x.eur * 100) / 100).catch((e) => ({ error: e }));
      if (!error) ok += 1;
    }
    setMsgPrezzi(ok ? `Grazie! ${ok} ${ok === 1 ? 'prezzo aggiunto' : 'prezzi aggiunti'}: li vedranno tutti nella scheda dei prodotti.` : 'Non riuscito: controlla la connessione e riprova.');
    if (ok) setPrezzi(null);
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text>Fotografa lo scontrino: il telefono legge le righe con i prezzi, tu scegli quelle pagate con i buoni celiachia.</Text>
      {st === 'busy' ? <ActivityIndicator size="large" color={c.deep} /> : (
        <Pressable style={s.btn} onPress={shoot}><Text style={s.btnT}>{st === 'pick' ? 'Rifai la foto' : 'Fotografa lo scontrino'}</Text></Pressable>
      )}
      {st === 'err' && <Text style={s.mut}>Non trovo righe con prezzi. Riprova con lo scontrino ben disteso e con più luce.</Text>}
      {rows.map((r) => (
        <Pressable key={r.id} style={s.row} onPress={() => setRows(rows.map((x) => (x.id === r.id ? { ...x, on: !x.on } : x)))}
          accessibilityRole="checkbox" accessibilityState={{ checked: r.on }}>
          <View style={[s.box, r.on && { backgroundColor: c.deep }]}>{r.on && <Text style={{ color: c.onDeep, fontWeight: '600' }}>✓</Text>}</View>
          <Text style={{ flex: 1 }}>{r.name}</Text>
          <Text style={{ fontWeight: '600' }}>{eur(r.eur)}</Text>
        </Pressable>
      ))}
      {st === 'pick' && (
        <>
          <Pressable style={[s.btn, !tot && { opacity: 0.5 }]} disabled={!tot} onPress={save}>
            <Text style={s.btnT}>Aggiungi ai buoni · {eur(tot)}</Text>
          </Pressable>
          <Pressable style={[s.btn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.deep }]} onPress={() => router.push(`/cucina?foods=${encodeURIComponent(foodsFromReceipt(rows).join(','))}`)}>
            <Text style={[s.btnT, { color: c.deep }]}>Cosa cucino con questa spesa?</Text>
          </Pressable>
          <Pressable style={[s.btn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.deep }]} onPress={apriPrezzi}>
            <Text style={[s.btnT, { color: c.deep }]}>Aggiungi i prezzi ai prodotti</Text>
          </Pressable>
          {!!msgPrezzi && !prezzi && <Text style={{ color: c.deep }}>{msgPrezzi}</Text>}
          {prezzi && (
            <View style={{ gap: 8 }}>
              <Text style={{ fontWeight: '600', fontSize: 16 }}>Prezzi dallo scontrino</Text>
              {prezzi.length === 0 ? (
                <Text style={s.mut}>Non trovo righe che corrispondono ai prodotti che hai scansionato negli ultimi 60 giorni. Scansiona i prodotti e riprova, oppure aggiungi il prezzo dalla loro scheda.</Text>
              ) : (
                <>
                  <Text style={s.mut}>Controlla gli abbinamenti: tocca una riga per escluderla.</Text>
                  {prezzi.map((x) => (
                    <Pressable key={x.id} style={s.row} onPress={() => setPrezzi(prezzi.map((y) => (y.id === x.id ? { ...y, on: !y.on } : y)))}
                      accessibilityRole="checkbox" accessibilityState={{ checked: x.on }}>
                      <View style={[s.box, x.on && { backgroundColor: c.deep }]}>{x.on && <Text style={{ color: c.onDeep, fontWeight: '600' }}>✓</Text>}</View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '600' }}>{x.p.name}{x.p.brand ? ` · ${x.p.brand}` : ''}</Text>
                        <Text style={[s.mut, { fontSize: 12 }]}>{`sullo scontrino: ${x.riga}`}</Text>
                      </View>
                      <Text style={{ fontWeight: '600' }}>{eur(x.eur)}</Text>
                    </Pressable>
                  ))}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Input style={{ flex: 1.3 }} value={negozio} onChangeText={setNegozio} placeholder="Negozio (es. Coop)" maxLength={60} />
                    <Input style={{ flex: 1 }} value={citta} onChangeText={setCitta} placeholder="Città" maxLength={60} />
                  </View>
                  {!!msgPrezzi && <Text style={{ color: c.deep }}>{msgPrezzi}</Text>}
                  <Pressable style={s.btn} onPress={salvaPrezzi}><Text style={s.btnT}>Salva i prezzi</Text></Pressable>
                  <Text style={[s.mut, { fontSize: 12 }]}>I prezzi restano nel database di Celì e aiutano la community a trovare dove costa meno.</Text>
                </>
              )}
            </View>
          )}
        </>
      )}
      <FontiUfficiali chiavi={['legge123', 'registro', 'dm2018']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, minHeight: 48 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: c.deep, alignItems: 'center', justifyContent: 'center' },
});
