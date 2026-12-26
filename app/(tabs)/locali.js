import { useCallback, useEffect, useState } from 'react';
import { View, FlatList, ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../../src/theme';
import Text from '../../src/Text';
import * as Location from 'expo-location';
import { venuesNear } from '../../src/api';
import { router, useFocusEffect } from 'expo-router';
import { ensurePermission } from '../../src/permissions';
import { isOpenNow, cuisineList, cuisineLabel } from '../../src/hours';
import { getLocaliPreferiti } from '../../src/store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { contaEvento } from '../../src/api';

const VIAGGIO = /stazion|aeroport|airport|autogrill|area di servizio|autostrad|porto|terminal/i;

const RADII = [2, 5, 10, 25, 50];   // km: il server arriva fino a 50 e mostra i 350 più vicini

export default function Venues() {
  const { c } = useTheme(); const s = makeS(c);
  const [state, setState] = useState({ loading: true });
  const [km, setKm] = useState(5);
  const [onlyAIC, setOnlyAIC] = useState(false);   // true = solo locali 100% senza glutine
  const [openNow, setOpenNow] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [cuisine, setCuisine] = useState(null);
  const [soloPref, setSoloPref] = useState(false);
  const [viaggio, setViaggio] = useState(false);
  const [zone, setZone] = useState([]);
  const [zona, setZona] = useState(null);
  const [pos, setPos] = useState(null);
  const [msgZona, setMsgZona] = useState('');
  const [info, setInfo] = useState(false);   // spiegazione delle etichette: chiusa, così la lista si vede subito
  useEffect(() => { AsyncStorage.getItem('locali_offline').then((v) => setZone(v ? JSON.parse(v) : [])).catch(() => {}); }, []);
  const [pref, setPref] = useState([]);
  useFocusEffect(useCallback(() => { getLocaliPreferiti().then(setPref); }, []));

  useEffect(() => {
    (async () => {
      setState({ loading: true });
      const status = (await ensurePermission('location')) ? 'granted' : 'denied';
      if (status !== 'granted') return setState({ denied: true });
      // Prima l'ultima posizione nota (immediata), poi quella attuale con un limite di 15 secondi:
      // senza segnale GPS (al chiuso, o nell'emulatore) prima l'errore sembrava un problema dei locali
      let pos = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60e3 }).catch(() => null);
      if (!pos) {
        pos = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise((r) => setTimeout(() => r(null), 15000)),
        ]).catch(() => null);
      }
      if (!pos) return setState({ noPos: true });
      setPos(pos.coords);
      try {
        const rows = await venuesNear(pos.coords.latitude, pos.coords.longitude, km, onlyAIC);
        setState({ rows });
      } catch { setState({ error: true }); }
    })();
  }, [km, onlyAIC]);


  // Filtri (36): aperto ora, consegna a domicilio, tipo di cucina (dati di OpenStreetMap, dove presenti)
  const all = zona ? zona.rows : state.rows || [];
  const cuisines = Object.entries(all.reduce((o, v) => { cuisineList(v.cuisine).forEach((k) => { o[k] = (o[k] || 0) + 1; }); return o; }, {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => k);
  const prefKeys = new Set(pref.map((p) => p.key));
  // Preferiti: quelli vicini con i dati aggiornati, più quelli lontani salvati sul telefono
  const vicini = all.filter((v) => prefKeys.has(v.venue_key));
  const lontani = pref.filter((p) => !vicini.some((v) => v.venue_key === p.key)).map((p) => ({ ...p, venue_key: p.key, id: `pref-${p.key}`, lat: Number(p.lat), lng: Number(p.lng), distance_km: null }));
  const rows = (soloPref ? [...vicini, ...lontani] : all).filter((v) => (!viaggio || VIAGGIO.test(`${v.name} ${v.address || ''} ${v.kind || ''}`)) && (!openNow || isOpenNow(v.opening_hours) === true) && (!delivery || v.delivery) && (!cuisine || cuisineList(v.cuisine).includes(cuisine)));

  // Pacchetto offline di una città: i locali di questa ricerca restano sul telefono (max 5 zone)
  const salvaZona = async () => {
    let citta = 'questa zona';
    try { const g = pos && (await Location.reverseGeocodeAsync({ latitude: pos.latitude, longitude: pos.longitude }))[0]; citta = g?.city || g?.subregion || citta; } catch { /* senza nome va bene lo stesso */ }
    const nuove = [{ citta, at: Date.now(), rows: state.rows }, ...zone.filter((z) => z.citta !== citta)].slice(0, 5);
    await AsyncStorage.setItem('locali_offline', JSON.stringify(nuove));
    setZone(nuove); contaEvento('locali_offline');
    setMsgZona(`Salvati ${state.rows.length} locali di ${citta}: li ritrovi qui anche senza rete.`);
  };

  // Tutto ciò che sta sopra la lista scorre insieme ai locali (prima restava fermo e copriva lo schermo)
  const header = (
    <View>
      <View style={s.chips}>
        {RADII.map((r) => (
          <Pressable key={r} onPress={() => setKm(r)} style={[s.chip, km === r && s.on]}>
            <Text style={km === r ? s.onT : null}>{r} km</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setOnlyAIC(!onlyAIC)} style={[s.chip, onlyAIC && s.on]}>
          <Text style={onlyAIC ? s.onT : null}>Solo 100% senza glutine</Text>
        </Pressable>
        {pref.length > 0 && (
          <Pressable onPress={() => setSoloPref(!soloPref)} style={[s.chip, soloPref && s.on]}>
            <Text style={soloPref ? s.onT : null}>{`Preferiti (${pref.length})`}</Text>
          </Pressable>
        )}
        <Pressable onPress={() => setViaggio(!viaggio)} style={[s.chip, viaggio && s.on]}>
          <Text style={viaggio ? s.onT : null}>In viaggio</Text>
        </Pressable>
        <Pressable onPress={() => setOpenNow(!openNow)} style={[s.chip, openNow && s.on]}>
          <Text style={openNow ? s.onT : null}>Aperto ora</Text>
        </Pressable>
        <Pressable onPress={() => setDelivery(!delivery)} style={[s.chip, delivery && s.on]}>
          <Text style={delivery ? s.onT : null}>Consegna</Text>
        </Pressable>
        {cuisines.map((k) => (
          <Pressable key={k} onPress={() => setCuisine(cuisine === k ? null : k)} style={[s.chip, cuisine === k && s.on]}>
            <Text style={cuisine === k ? s.onT : null}>{cuisineLabel(k)}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={[s.mut, { marginBottom: 8 }]}>Locali segnalati su OpenStreetMap con piatti senza glutine: non sono certificati, chiedi sempre al personale come vengono preparati. Celì non è affiliata né certificata da AIC o da AILI.</Text>
      <Pressable onPress={() => setInfo(!info)} style={{ marginBottom: 10 }} accessibilityRole="button" accessibilityState={{ expanded: info }}>
        <Text style={{ color: c.deep, fontWeight: '600' }}>{info ? 'Nascondi il significato delle etichette ▴' : 'Cosa significano le etichette dei locali ▾'}</Text>
      </Pressable>
      {info && (
        <>
        <View style={s.afc}>
          <Text style={{ fontWeight: '600' }}>Locali con il segno "Network AFC – AIC"</Text>
          <Text style={[s.mut, { fontSize: 13 }]}>Li inseriamo perché AIC li ha annunciati pubblicamente come aderenti al network Alimentazione Fuori Casa. L'inserimento è temporaneo: l'adesione ad AIC va rinnovata, e se il locale non la rinnova potrebbe non farne più parte anche se qui compare ancora. Prima di andare, controlla sull'app o sul sito di AIC.</Text>
        </View>
        <View style={[s.afc, { borderColor: '#b26a00' }]}>
          <Text style={{ fontWeight: '600' }}>Locali "Da fonti esterne · non verificato"</Text>
          <Text style={[s.mut, { fontSize: 13 }]}>Vengono da elenchi pubblicati da altri siti, non da elenchi ufficiali, e Celì non li ha verificati. Quando ci vai controlla se all'ingresso c'è l'adesivo AIC e chiedi in cassa se sono registrati AIC. Poi lascia la tua verifica nella scheda del locale.</Text>
        </View>
        </>
      )}
      <Pressable style={s.add} onPress={() => router.push('/segnala-locale')}>
        <Text style={{ color: c.deep, fontWeight: '600' }}>+ Manca un locale? Segnalalo</Text>
      </Pressable>
      {!!zona && <Pressable onPress={() => setZona(null)} style={s.add}><Text style={{ color: c.deep, fontWeight: '600' }}>{`Stai guardando i locali salvati di ${zona.citta}. Torna a quelli vicini`}</Text></Pressable>}
      {!zona && state.rows?.length > 0 && (
        <Pressable onPress={salvaZona} style={{ marginBottom: 8 }}><Text style={{ color: c.deep, fontWeight: '600' }}>Salva questa zona per quando non hai rete</Text></Pressable>
      )}
      {!!msgZona && <Text style={[s.mut, { marginBottom: 8 }]}>{msgZona}</Text>}
      {(state.error || state.denied || state.noPos) && zone.length > 0 && !zona && (
        <View style={{ gap: 6, marginBottom: 10 }}>
          <Text style={{ fontWeight: '600' }}>Zone salvate sul telefono</Text>
          {zone.map((z) => <Pressable key={z.at} onPress={() => setZona(z)} style={s.add}><Text style={{ color: c.deep, fontWeight: '600' }}>{`${z.citta} · ${z.rows.length} locali`}</Text></Pressable>)}
        </View>
      )}
      {state.loading && !zona && <ActivityIndicator style={{ marginTop: 40 }} size="large" />}
      {state.denied && <Text style={s.msg}>Per trovare i locali vicini serve la posizione. Puoi attivarla dalle impostazioni del telefono.</Text>}
      {state.noPos && <Text style={s.msg}>Non riesco a trovare la tua posizione: controlla che la localizzazione del telefono sia attiva, oppure usa "In viaggio" per cercare in un'altra città.</Text>}
      {state.error && <Text style={s.msg}>Non riesco a caricare i locali: controlla la connessione e riprova.</Text>}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {(state.rows || soloPref || zona) ? (
        <FlatList keyboardDismissMode="on-drag" data={rows} ListHeaderComponent={header} contentContainerStyle={{ padding: 16 }}
          ListFooterComponent={<Text style={[s.mut, { marginTop: 12 }]}>Dati © contributori OpenStreetMap (licenza ODbL). Tocca un locale per le recensioni e le indicazioni.</Text>} keyExtractor={(v) => String(v.id)}
          ListEmptyComponent={<Text style={s.msg}>{all.length ? 'Nessun locale con questi filtri. Gli orari e la consegna ci sono solo se qualcuno li ha inseriti su OpenStreetMap.' : `Nessun locale entro ${km} km. Prova ad allargare il raggio.`}</Text>}
          renderItem={({ item: v }) => (
            <Pressable style={s.row} onPress={() => router.push({ pathname: '/locale', params: { key: v.venue_key, name: v.name, kind: v.kind || '', address: v.address || '', lat: String(v.lat), lng: String(v.lng), gf: v.gf || '', source: v.source || '', phone: v.phone || '', website: v.website || '', hours: v.opening_hours || '', cuisine: v.cuisine || '', delivery: v.delivery ? '1' : '', takeaway: v.takeaway ? '1' : '' } })}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontWeight: '600', fontSize: 16 }}>{v.name}</Text>
                <Text style={s.mut}>{[v.kind, v.address].filter(Boolean).join(' · ')}</Text>
                {(() => { const o = isOpenNow(v.opening_hours); return o === null ? null : <Text style={{ fontSize: 13, fontWeight: '600', color: o ? '#0b7a4b' : '#d7263d' }}>{o ? 'Aperto ora' : 'Chiuso ora'}{v.delivery ? ' · consegna' : ''}</Text>; })()}
                {v.reviews > 0 && <Text style={{ fontSize: 13, fontWeight: '600' }}>★ {v.rating} · {v.reviews} {v.reviews === 1 ? 'recensione' : 'recensioni'}</Text>}
                {v.problemi >= 2 && <Text style={{ fontSize: 13, fontWeight: '600', color: '#d7263d' }}>{`${v.problemi} persone segnalano di essere state male`}</Text>}
                <View style={[s.tag, { backgroundColor: v.source === 'AIC' ? '#0b7a4b' : v.source === 'esterno' ? '#b26a00' : v.gf === 'only' ? '#2fa866' : '#8a8f98' }]}>
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{v.source === 'AIC' ? 'Network AFC – AIC' : v.source === 'esterno' ? 'Da fonti esterne · non verificato' : v.gf === 'only' ? '100% senza glutine · non certificato' : 'Opzioni senza glutine · non certificato'}{v.source === 'utente' ? ' · segnalato dalla community' : ''}</Text>
                </View>
              </View>
              <Text style={{ fontWeight: '600' }}>{v.distance_km == null ? '' : v.distance_km < 1 ? `${Math.round(v.distance_km * 1000)} m` : `${v.distance_km.toFixed(1)} km`}</Text>
            </Pressable>
          )} />
      ) : (
        <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 16 }}>{header}</ScrollView>
      )}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  afc: { borderLeftWidth: 3, borderColor: '#0b7a4b', backgroundColor: c.card, borderRadius: 12, padding: 12, gap: 4, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep }, onT: { color: '#fff', fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line },
  mut: { color: c.mut, fontSize: 13 },
  add: { borderWidth: 1, borderColor: c.deep, borderRadius: 12, padding: 10, alignItems: 'center', marginBottom: 10 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, marginTop: 4 },
  msg: { color: c.mut, textAlign: 'center', marginTop: 30, paddingHorizontal: 12 },
});
