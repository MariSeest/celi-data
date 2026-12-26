// Centro notifiche (99): le notifiche ricevute, anche quelle chiuse per sbaglio.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { getInbox, markRead, clearInbox } from '../src/inbox';
import { locale } from '../src/i18n';

export default function Notifiche() {
  const { c } = useTheme(); const s = makeS(c);
  const [list, setList] = useState([]);
  useFocusEffect(useCallback(() => { getInbox().then(setList); }, []));
  const open = async (n) => {
    await markRead(n.id); setList(await getInbox());
    const url = n.data?.url, ean = n.data?.ean;
    if (typeof url === 'string' && url.startsWith('/')) router.push(url);
    else if (ean) router.push(`/prodotto/${ean}`);
  };
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      {list.length > 0 && (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 16 }}>
          <Pressable onPress={async () => { await markRead(); setList(await getInbox()); }}><Text style={s.link}>Segna tutte come lette</Text></Pressable>
          <Pressable onPress={async () => { await clearInbox(); setList([]); }}><Text style={s.link}>Svuota</Text></Pressable>
        </View>
      )}
      {list.length === 0 && <Text style={[s.mut, { textAlign: 'center', marginTop: 40 }]}>Nessuna notifica. Qui trovi richiami, "Ora c'è!", locali approvati e messaggi di Celì.</Text>}
      {list.map((n) => (
        <Pressable key={n.id} style={[s.card, !n.read && { borderColor: c.deep, borderWidth: 2 }]} onPress={() => open(n)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ fontWeight: '600', flex: 1 }}>{n.title}</Text>
            {!n.read && <View style={s.dot} />}
          </View>
          {!!n.body && <Text>{n.body}</Text>}
          <Text style={s.mut}>{new Date(n.at).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
        </Pressable>
      ))}
      <FontiUfficiali chiavi={['richiami', 'registro']} />
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 4 },
  mut: { color: c.mut, fontSize: 12 },
  link: { color: c.deep, fontWeight: '600' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.deep, marginTop: 5 },
});
