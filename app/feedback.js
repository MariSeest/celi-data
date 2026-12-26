import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Platform, StyleSheet, Switch } from 'react-native';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import Constants from 'expo-constants';
import { supabase } from '../src/api';
import { diagnosticsText } from '../src/telemetry';

const BUG_TYPES = ["L'app si blocca o non risponde", 'Punteggio o bollino sbagliato', 'Prodotto non trovato', 'Ingredienti errati', 'Altro'];

export default function Feedback() {
  const { c } = useTheme(); const s = makeS(c);
  const [tab, setTab] = useState('idee');
  return (
    <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={s.seg}>
        {[['idee', 'Proponi idee'], ['bug', 'Segnala un bug']].map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[s.segB, tab === k && s.segOn]}>
            <Text style={tab === k ? { fontWeight: '600' } : { color: c.mut }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'idee' ? <Ideas /> : <Bugs />}
    </ScrollView>
  );
}

function Ideas() {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState([]);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const load = async () => {
    const { data } = await supabase.from('feature_requests_ranked').select('*').order('votes', { ascending: false }).limit(100);
    setList(data || []);
  };
  useEffect(() => { load(); }, []);

  const send = async () => {
    if (!title.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('feature_requests').insert({ title: title.trim(), description: desc.trim(), user_id: user.id });
    setTitle(''); setDesc(''); load();
  };
  const vote = async (id, mine) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (mine) await supabase.from('feature_votes').delete().match({ request_id: id, user_id: user.id });
    else await supabase.from('feature_votes').insert({ request_id: id, user_id: user.id });
    load();
  };

  return (
    <>
      <Text style={s.mut}>Proponi una funzione o vota quelle degli altri. Le più votate entrano nella prossima versione.</Text>
      <View style={s.box}>
        <Input style={s.input} value={title} onChangeText={setTitle} maxLength={80} placeholder="La tua idea" />
        <Input style={[s.input, { minHeight: 80 }]} value={desc} onChangeText={setDesc} maxLength={400} multiline placeholder="Spiegala in due righe (facoltativo)" />
        <Pressable style={s.btn} onPress={send}><Text style={s.btnT}>Invia la proposta</Text></Pressable>
      </View>
      {list.map((i) => (
        <View key={i.id} style={s.idea}>
          <Pressable onPress={() => vote(i.id, i.voted_by_me)} style={[s.vote, i.voted_by_me && s.voteOn]}>
            <Text style={[{ fontWeight: '600' }, i.voted_by_me && { color: '#fff' }]}>▲ {i.votes}</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600' }}>{i.title}</Text>
            {!!i.description && <Text style={s.mut}>{i.description}</Text>}
            <Text style={s.status}>{i.status}</Text>
          </View>
        </View>
      ))}
    </>
  );
}

function Bugs() {
  const { c } = useTheme(); const s = makeS(c);
  const [type, setType] = useState(BUG_TYPES[0]);
  const [ean, setEan] = useState('');
  const [desc, setDesc] = useState('');
  const [mine, setMine] = useState([]);
  const [attach, setAttach] = useState(true);
  const [mail, setMail] = useState('');
  const [err, setErr] = useState('');
  const load = async () => {
    const { data } = await supabase.from('bug_reports').select('id,type,description,status,reply').order('created_at', { ascending: false });
    setMine(data || []);
  };
  // se l'account ha già un'email, è quella proposta per la risposta
  useEffect(() => { load(); supabase.auth.getUser().then(({ data }) => { if (data?.user && !data.user.is_anonymous && data.user.email) setMail(data.user.email); }).catch(() => {}); }, []);

  const send = async () => {
    if (!desc.trim()) return;
    const contatto = mail.trim().toLowerCase();
    if (contatto && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contatto)) { setErr('Controlla l\'email: non sembra giusta (oppure lasciala vuota).'); return; }
    setErr('');
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('bug_reports').insert({
      contact_email: contatto || null,
      user_id: user.id, type, ean: ean.replace(/\D/g, '') || null, description: desc.trim(),
      app_version: Constants.expoConfig.version, platform: `${Platform.OS} ${Platform.Version}`,
      diagnostics: attach ? (await diagnosticsText().catch(() => '')).slice(0, 6000) : null,
    });
    setEan(''); setDesc(''); load();
  };

  return (
    <>
      <Text style={s.mut}>Qualcosa non funziona o un punteggio ti sembra sbagliato? Scrivici: la risposta arriva in "Le mie segnalazioni".</Text>
      <View style={s.box}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {BUG_TYPES.map((t) => (
            <Pressable key={t} onPress={() => setType(t)} style={[s.chip, type === t && s.chipOn]}>
              <Text style={type === t ? { color: '#fff' } : null}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <Input style={s.input} value={ean} onChangeText={setEan} keyboardType="number-pad" placeholder="Codice EAN del prodotto (se c'entra)" />
        <Input style={[s.input, { minHeight: 100 }]} value={desc} onChangeText={setDesc} maxLength={800} multiline placeholder="Cosa stavi facendo, cosa ti aspettavi, cosa è successo" />
        <Input style={s.input} value={mail} onChangeText={(v) => { setMail(v); setErr(''); }} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={120} placeholder="La tua email, per risponderti (facoltativa)" />
        {!!err && <Text style={{ color: c.deep, fontWeight: '600' }}>{err}</Text>}
        <Text style={s.small}>Usiamo l'email solo per risponderti su questa segnalazione.</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ flex: 1 }}>Allega il registro errori del telefono (aiuta a capire il problema)</Text>
          <Switch value={attach} onValueChange={setAttach} trackColor={{ true: c.deep }} />
        </View>
        <Text style={s.small}>Inviamo anche versione dell'app e modello del telefono. Il registro non contiene email, password né la tua posizione.</Text>
        <Pressable style={s.btn} onPress={send}><Text style={s.btnT}>Invia la segnalazione</Text></Pressable>
      </View>
      <Text style={{ fontWeight: '600', fontSize: 17, marginTop: 8 }}>Le mie segnalazioni</Text>
      {mine.length === 0 && <Text style={s.mut}>Nessuna segnalazione inviata.</Text>}
      {mine.map((b) => (
        <View key={b.id} style={s.bug}>
          <Text style={{ fontWeight: '600' }}>{b.type}</Text>
          <Text style={s.mut} numberOfLines={2}>{b.description}</Text>
          <Text style={s.status}>{b.status}{b.reply ? ` · ${b.reply}` : ''}</Text>
        </View>
      ))}
    </>
  );
}

const makeS = (c) => StyleSheet.create({
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  segB: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 10 },
  segOn: { backgroundColor: c.bg },
  mut: { color: c.mut },
  small: { color: c.mut, fontSize: 13 },
  box: { gap: 8, padding: 14, borderRadius: 18, backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  input: { minHeight: 46, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: c.bg },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: '#fff', fontWeight: '600', fontSize: 16 },
  chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg },
  chipOn: { backgroundColor: c.deep, borderColor: c.deep },
  idea: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  vote: { width: 60, minHeight: 56, borderRadius: 12, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  voteOn: { backgroundColor: c.deep, borderColor: c.deep },
  status: { fontSize: 12, fontWeight: '600', color: c.info, marginTop: 4 },
  bug: { paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, gap: 2 },
});
