// Dove trovarlo vicino a te (15, 33): negozi intorno a te da OpenStreetMap, con quelli dove la community
// ha già visto il prodotto in evidenza, e le indicazioni per arrivarci.
import { useEffect, useState } from 'react';
import { FlatList, View, Pressable, ActivityIndicator, Linking, Platform, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { shopsNear, getSightings, buonoNegozi, segnalaBuono } from '../src/api';
import { ensurePermission } from '../src/permissions';
import { isOpenNow } from '../src/hours';

const KIND = { supermarket: 'Supermercato', convenience: 'Alimentari', health_food: 'Negozio bio', organic: 'Negozio bio', deli: 'Gastronomia', pharmacy: 'Farmacia', chemist: 'Drogheria' };
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-zà-ù0-9]/g, '');

export default function Dove() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean, name, buono: soloBuono } = useLocalSearchParams();
  const [st, setSt] = useState({ loading: true });
  const [km, setKm] = useState(3);
  const [buono, setBuono] = useState({});          // segnalazioni "accetta il buono SSN"
  const [filtro, setFiltro] = useState(soloBuono === '1');

  useEffect(() => {
    (async () => {
      setSt({ loading: true });
      if (!(await ensurePermission('location'))) return setSt({ denied: true });
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const [shops, seen] = await Promise.all([shopsNear(pos.coords.latitude, pos.coords.longitude, km * 1000), ean ? getSightings(ean).catch(() => []) : []]);
        const names = seen.map((x) => norm(x.store)).filter((x) => x.length > 2);
        setSt({ rows: shops.map((x) => ({ ...x, seen: names.some((n) => norm(x.name).includes(n) || n.includes(norm(x.brand || x.name))) }))
          .sort((a, b) => (b.seen - a.seen) || a.km - b.km) });
        buonoNegozi(shops.map((x) => x.id)).then(setBuono).catch(() => {});
      } catch { setSt({ error: true }); }
    })();
  }, [km, ean]);

  const chiediBuono = (x) => Alert.alert('Buono SSN', `${x.name} accetta il buono per i prodotti senza glutine?`, [
    { text: 'Annulla', style: 'cancel' },
    { text: 'No', onPress: () => segnala(x, false) },
    { text: 'Sì', onPress: () => segnala(x, true) },
  ]);
  const segnala = async (x, si) => {
    try {
      const r = await segnalaBuono(x, si);
      if (r.error) return Alert.alert('Non salvato', r.error === 'troppe' ? 'Hai fatto molte segnalazioni oggi: riprova domani.' : 'Riprova più tardi.');
      setBuono(await buonoNegozi(st.rows.map((y) => y.id)));
    } catch { Alert.alert('Non salvato', 'Controlla la connessione.'); }
  };
  const go = (x) => {
    const label = encodeURIComponent(x.name);
    const url = Platform.OS === 'ios' ? `maps://?q=${label}&ll=${x.lat},${x.lng}` : `geo:${x.lat},${x.lng}?q=${x.lat},${x.lng}(${label})`;
    Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lng}`));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, padding: 16 }}>
      {!!name && <Text style={{ fontWeight: '600', marginBottom: 4 }} numberOfLines={1}>{name}</Text>}
      <View style={s.chips}>
        {[1, 3, 5].map((r) => <Pressable key={r} onPress={() => setKm(r)} style={[s.chip, km === r && s.on]}><Text style={km === r ? s.onT : null}>{`${r} km`}</Text></Pressable>)}
        <Pressable onPress={() => setFiltro((v) => !v)} style={[s.chip, filtro && s.on]} accessibilityRole="switch" accessibilityState={{ checked: filtro }}><Text style={filtro ? s.onT : null}>Accettano il buono SSN</Text></Pressable>
      </View>
      {st.loading && <ActivityIndicator style={{ marginTop: 40 }} color={c.deep} size="large" />}
      {st.denied && <Text style={s.msg}>Per trovare i negozi vicini serve la posizione.</Text>}
      {st.error && <Text style={s.msg}>Non riesco a caricare i negozi: riprova tra poco.</Text>}
      {st.rows && (
        <FlatList keyboardDismissMode="on-drag" data={filtro ? st.rows.filter((x) => (buono[x.id]?.si || 0) > (buono[x.id]?.no || 0)) : st.rows} keyExtractor={(x) => x.id}
          ListEmptyComponent={<Text style={s.msg}>{filtro ? 'Nessun negozio segnalato qui per il buono: se lo sai, segnalalo dalla lista senza filtro.' : 'Nessun negozio trovato: prova ad allargare il raggio.'}</Text>}
          ListFooterComponent={(
            <View style={{ gap: 12, marginTop: 12 }}>
              <Text style={s.mut}>Negozi © contributori OpenStreetMap (ODbL). "Visto qui" e "Accetta il buono SSN" sono segnalazioni della community: possono cambiare. Per il buono chiedi conferma al negozio o alla tua ASL.</Text>
              <FontiUfficiali chiavi={['legge123', 'registro', 'dm2018']} />
            </View>
          )}
          renderItem={({ item: x }) => {
            const o = isOpenNow(x.hours);
            return (
              <Pressable style={s.row} onPress={() => go(x)} accessibilityRole="button" accessibilityLabel={`${x.name}, ${Math.round(x.km * 1000)} metri, indicazioni`}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontWeight: '600' }}>{x.name}</Text>
                  <Text style={s.mut}>{KIND[x.kind] || x.kind}{o === null ? '' : o ? ' · aperto ora' : ' · chiuso ora'}</Text>
                  {x.seen && <Text style={{ color: '#0b7a4b', fontWeight: '600', fontSize: 13 }}>✓ Visto qui dalla community</Text>}
                  {(buono[x.id]?.si || 0) > (buono[x.id]?.no || 0) && <Text style={{ color: c.info, fontWeight: '600', fontSize: 13 }}>{`Accetta il buono SSN · segnalato da ${buono[x.id].si} ${buono[x.id].si === 1 ? 'persona' : 'persone'}`}</Text>}
                  <Text onPress={() => chiediBuono(x)} style={{ color: c.deep, fontSize: 13, fontWeight: '600' }} accessibilityRole="button">{buono[x.id]?.mio == null ? 'Qui accettano il buono?' : buono[x.id].mio ? 'Hai segnalato: accetta il buono' : 'Hai segnalato: non accetta il buono'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontWeight: '600' }}>{x.km < 1 ? `${Math.round(x.km * 1000)} m` : `${x.km.toFixed(1)} km`}</Text>
                  <Text style={{ color: c.deep, fontSize: 13, fontWeight: '600' }}>Indicazioni ›</Text>
                </View>
              </Pressable>
            );
          }} />
      )}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep }, onT: { color: '#fff', fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  mut: { color: c.mut, fontSize: 13 },
  msg: { color: c.mut, textAlign: 'center', marginTop: 30 },
});
