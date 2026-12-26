// Info e diagnostica + Registro errori (98): da mandare in screenshot quando qualcosa non funziona.
// Il registro resta sul telefono; "Copia tutto" e "Condividi" sono gli unici modi per farlo uscire.
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Share, StyleSheet, Platform, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { supabase } from '../src/api';
import { getLog, clearLog, diagnosticsText, appVersion } from '../src/telemetry';
import { offlineInfo } from '../src/offline';
import { cacheInfo } from '../src/cache';
import { locale } from '../src/i18n';

const COL = { error: '#d7263d', warn: '#d9a900', info: '#8a8f98' };

export default function Diagnostica() {
  const { c } = useTheme(); const s = makeS(c);
  const [log, setLog] = useState([]);
  const [info, setInfo] = useState({});
  const load = useCallback(async () => {
    setLog(await getLog());
    const t0 = Date.now();
    const { error } = await supabase.from('app_config').select('id').eq('id', 1).maybeSingle();
    const [off, cache] = await Promise.all([offlineInfo().catch(() => null), cacheInfo().catch(() => null)]);
    setInfo({ server: error ? 'non raggiungibile' : `ok (${Date.now() - t0} ms)`, offline: off ? `${off.version} · ${off.count} prodotti` : 'non scaricato', cache: cache ? `${cache.count} prodotti (${cache.saved} salvati)` : '—' });
  }, []);
  useEffect(() => { load(); }, [load]);

  const extra = { Server: info.server, 'Catalogo offline': info.offline, 'Prodotti sul telefono': info.cache };
  const copy = async () => { await Clipboard.setStringAsync(await diagnosticsText(extra)); Alert.alert('Copiato', 'Incollalo nel messaggio per Lù.'); };
  const share = async () => Share.share({ message: await diagnosticsText(extra) }).catch(() => {});
  const empty = () => Alert.alert('Svuotare il registro?', 'Gli eventi salvati verranno cancellati.', [{ text: 'Annulla', style: 'cancel' }, { text: 'Svuota', style: 'destructive', onPress: async () => { await clearLog(); load(); } }]);

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.card}>
        <Row k="Versione dell'app" v={appVersion()} s={s} />
        <Row k="Sistema" v={`${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${Platform.Version}`} s={s} />
        <Row k="Telefono" v={[Platform.constants?.Brand, Platform.constants?.Model].filter(Boolean).join(' ') || '—'} s={s} />
        <Row k="Server" v={info.server || '…'} s={s} ok={info.server?.startsWith('ok')} />
        <Row k="Catalogo offline" v={info.offline || '…'} s={s} />
        <Row k="Prodotti sul telefono" v={info.cache || '…'} s={s} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Pressable style={s.btn} onPress={copy}><Text style={s.btnT}>Copia tutto</Text></Pressable>
        <Pressable style={s.btnO} onPress={share}><Text style={s.btnOT}>Condividi</Text></Pressable>
        <Pressable style={s.btnO} onPress={load}><Text style={s.btnOT}>Aggiorna</Text></Pressable>
        <Pressable style={s.btnO} onPress={empty}><Text style={s.btnOT}>Svuota</Text></Pressable>
      </View>
      <Text style={s.h}>Registro errori ({log.length})</Text>
      <Text style={s.mut}>Se qualcosa non va fai uno screenshot di questa pagina e mandalo a Lù. Qui non ci sono email, password né la tua posizione.</Text>
      {log.length === 0 && <Text style={s.mut}>Nessun evento registrato</Text>}
      {log.map((e, i) => (
        <View key={i} style={[s.ev, { borderLeftColor: COL[e.level] }]}>
          <Text style={s.evT}>{new Date(e.at).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })} · {e.screen}</Text>
          <Text style={{ fontSize: 13 }}>{e.message}{e.code ? `  (${e.code})` : ''}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

function Row({ k, v, s, ok }) {
  return <View style={s.row}><Text style={s.mut}>{k}</Text><Text style={[{ fontWeight: '600', flexShrink: 1, textAlign: 'right' }, ok === false && { color: '#d7263d' }]}>{v}</Text></View>;
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 4 },
  h: { fontSize: 16, fontWeight: '600', marginTop: 8 },
  mut: { color: c.mut, fontSize: 13 },
  ev: { borderLeftWidth: 4, paddingLeft: 8, paddingVertical: 3 },
  evT: { color: c.mut, fontSize: 11 },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 11, paddingHorizontal: 16 },
  btnT: { color: c.onDeep, fontWeight: '600' },
  btnO: { borderWidth: 1, borderColor: c.deep, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 16 },
  btnOT: { color: c.deep, fontWeight: '600' },
});
