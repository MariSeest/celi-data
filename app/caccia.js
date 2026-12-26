// Caccia ai codici: classifica di chi trova i codici a barre dei prodotti del Registro nazionale.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text, { Input } from '../src/Text';
import { getClassifica, getNick, setNick } from '../src/api';
import CommentGate from '../src/components/CommentGate';
import SegnalaAltro from '../src/components/SegnalaAltro';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Caccia() {
  const { c } = useTheme(); const s = makeS(c);
  const [giorni, setGiorni] = useState(7);
  const [rows, setRows] = useState(null);
  const [nick, setNickS] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => { getNick().then(setNickS).catch(() => {}); }, []);
  useEffect(() => { setRows(null); getClassifica(giorni).then(setRows).catch(() => setRows([])); }, [giorni]);

  const salva = async () => {
    try { await setNick(nick); setMsg('Nome salvato ✓'); getClassifica(giorni).then(setRows); } catch (e) { setMsg(e.message); }
  };

  // Nomi nascosti su questo telefono
  const [nascosti, setNascosti] = useState([]);
  useEffect(() => { AsyncStorage.getItem('nomi_nascosti').then((v) => setNascosti(JSON.parse(v || '[]'))).catch(() => {}); }, []);
  const nascondiNome = (n) => { const l = [...new Set([...nascosti, n])]; setNascosti(l); AsyncStorage.setItem('nomi_nascosti', JSON.stringify(l)).catch(() => {}); };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text>Migliaia di prodotti del Registro del Ministero non hanno ancora un codice a barre nell'app. Trovali al supermercato, scansionali e guadagni un punto per ogni codice confermato.</Text>
      <Pressable style={s.btn} onPress={() => router.push('/registro')}><Text style={s.btnT}>Vai ai prodotti da trovare</Text></Pressable>

      <View style={s.seg}>
        {[[7, 'Questa settimana'], [0, 'Sempre']].map(([g, l]) => (
          <Pressable key={g} onPress={() => setGiorni(g)} style={[s.segB, giorni === g && s.segOn]}>
            <Text style={giorni === g ? { color: c.onDeep, fontWeight: '600' } : null}>{l}</Text>
          </Pressable>
        ))}
      </View>

      {rows?.length === 0 && <Text style={s.mut}>Ancora nessun codice confermato{giorni ? ' questa settimana' : ''}. Il primo posto è libero!</Text>}
      {rows?.map((r) => (
        <View key={`${r.pos}-${r.nome}`} style={[s.row, r.sono_io && { borderColor: c.deep, borderWidth: 2 }]}>
          <Text style={s.pos}>{r.pos}</Text>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontWeight: r.sono_io ? '700' : '400' }}>{nascosti.includes(r.nome) ? 'Nome nascosto' : r.nome}{r.sono_io ? ' (tu)' : ''}</Text>
            {/* Nomi scelti dagli utenti: si possono segnalare o nascondere (i nomi automatici "Cacciatore #…" no) */}
            {!r.sono_io && !/^Cacciatore #/.test(r.nome) && !nascosti.includes(r.nome) && (
              <SegnalaAltro tipo="nome" rif={r.nome} etichettaNascondi="Nascondi questo nome" onNascondi={() => nascondiNome(r.nome)} />
            )}
          </View>
          <Text style={{ fontWeight: '600', color: c.deep }}>{r.punti}</Text>
        </View>
      ))}

      <Text style={{ fontWeight: '600', fontSize: 16, marginTop: 8 }}>Il tuo nome in classifica</Text>
      <Text style={s.mut}>Facoltativo. Senza nome comparirai come "Cacciatore #" seguito da un codice. Non usare nome e cognome.</Text>
      <CommentGate>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={nick} onChangeText={setNickS} maxLength={20} placeholder="es. SpigaRibelle" />
        <Pressable style={s.small} onPress={salva}><Text style={{ fontWeight: '600' }}>Salva</Text></Pressable>
      </View>
      </CommentGate>
      {!!msg && <Text style={s.mut}>{msg}</Text>}
      <Pressable onPress={() => router.push('/badge')}><Text style={{ color: c.deep, textDecorationLine: 'underline' }}>Vedi i tuoi badge</Text></Pressable>
      <FontiUfficiali chiavi={['registro']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  seg: { flexDirection: 'row', gap: 6 },
  segB: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: c.line },
  segOn: { backgroundColor: c.deep, borderColor: c.deep },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line },
  pos: { width: 30, textAlign: 'center', fontWeight: '600', fontSize: 16 },
  small: { paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: c.line },
});
