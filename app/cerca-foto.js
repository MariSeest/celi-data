// Cerca dalla confezione (88): codice rovinato o assente? Fotografa il fronte del prodotto:
// nome e marca vengono letti SUL TELEFONO (nessuna foto inviata) e cercati nel catalogo.
import { useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { takePhoto, readText } from '../src/ocr';
import { searchProducts } from '../src/api';
import { logEvent } from '../src/telemetry';

const STOP = new Set(['senza', 'glutine', 'gluten', 'free', 'con', 'di', 'del', 'della', 'e', 'al', 'alla', 'g', 'gr', 'kg', 'ml', 'l', 'peso', 'netto', 'nuovo', 'new', 'bio']);
// Dalle righe lette prende le parole più "da nome": lunghe, non numeri, non diciture generiche
function guess(lines) {
  const words = lines.join(' ').toLowerCase().replace(/[^a-zà-ù0-9 ]/gi, ' ').split(/\s+/)
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !STOP.has(w));
  const freq = {}; words.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
  return [...new Set(words)].sort((a, b) => freq[b] - freq[a] || b.length - a.length).slice(0, 3);
}

export default function CercaFoto() {
  const { c } = useTheme(); const s = makeS(c);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');

  const search = async (text) => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    setBusy(true); setMsg('');
    try {
      // prima tutte le parole insieme, poi le due più importanti, poi la prima
      for (const tryQ of [words.join(' '), words.slice(0, 2).join(' '), words[0]]) {
        const list = await searchProducts({ q: tryQ });
        if (list.length) { setRes(list.slice(0, 30)); setQ(tryQ); return; }
      }
      setRes([]);
    } catch { setMsg('Ricerca non riuscita: controlla la connessione.'); }
    finally { setBusy(false); }
  };

  const shoot = async () => {
    try {
      const uri = await takePhoto(); if (!uri) return;
      setBusy(true);
      const g = guess(await readText(uri));
      if (!g.length) { setBusy(false); setMsg('Non riesco a leggere il nome: scrivilo qui sotto.'); return; }
      setQ(g.join(' ')); await search(g.join(' '));
    } catch (e) {
      setBusy(false);
      logEvent('warn', 'cerca-foto', `Lettura foto non riuscita: ${e?.message || e}`, 'ocr');
      setMsg(e?.message === 'permesso' ? 'Serve il permesso della fotocamera.' : 'Non sono riuscita a leggere la foto: scrivi il nome qui sotto.');
    }
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text>Inquadra il fronte della confezione, dove ci sono il nome e la marca. La foto viene letta sul telefono e non viene inviata.</Text>
      <Pressable style={s.btn} onPress={shoot}><Text style={s.btnT}>Fotografa la confezione</Text></Pressable>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={q} onChangeText={setQ} placeholder="Nome e marca, es. biscotti riso Schär" onSubmitEditing={() => search(q)} />
        <Pressable style={s.small} onPress={() => search(q)}><Text style={{ fontWeight: '600' }}>Cerca</Text></Pressable>
      </View>
      {busy && <ActivityIndicator color={c.deep} />}
      {!!msg && <Text style={{ color: c.deep, fontWeight: '600' }}>{msg}</Text>}
      {res && !busy && (res.length ? <Text style={s.mut}>Tocca il prodotto giusto:</Text> : <Text style={s.mut}>Nessun prodotto trovato. Prova a cambiare le parole o analizza l'etichetta degli ingredienti.</Text>)}
      {res?.map((p) => (
        <Pressable key={p.ean} style={s.row} onPress={() => router.push(`/prodotto/${p.ean}`)}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{p.name}</Text><Text style={s.mut}>{p.brand}</Text></View>
          <Text style={s.mut}>›</Text>
        </Pressable>
      ))}
      {res && !res.length && <Pressable onPress={() => router.push('/etichetta')}><Text style={{ color: c.deep, fontWeight: '600' }}>Analizza l'etichetta degli ingredienti ›</Text></Pressable>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  small: { minHeight: 46, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: c.line, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  mut: { color: c.mut },
});
