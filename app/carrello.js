// Modalità carrello (Premium): scansioni un prodotto dopo l'altro e vedi la lista con il semaforo.
import { useRef, useState } from 'react';
import { View, FlatList, Pressable, ScrollView, StyleSheet, Share } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import FontiUfficiali from '../src/components/FontiUfficiali';
import Text from '../src/Text';
import { usePremium } from '../src/purchases';
import { getProduct, normalizeCode, getVersioni } from '../src/api';
import { perProfili, cambioRecente, ETICHETTA } from '../src/spesaCheck';
import { codiceBanco, domandeBanco } from '../src/banco';
import { scorePersona, traccePerModo, levelInfo, MODES } from '../src/score';
import { useModes } from '../src/mode';
import { trovaMaiPiu } from '../src/maiPiu';
import { suonaEsito } from '../src/resultFeedback';
import Icon from '../src/components/Icon';
import { ensurePermission } from '../src/permissions';
import * as Haptics from 'expo-haptics';

const LIGHT = { A: '#0b7a4b', B: '#0b7a4b', C: '#d9a900', D: '#d7263d', E: '#d7263d', X: '#8a8f98' };
const WORD = { A: 'Ok', B: 'Ok', C: 'Verifica', D: 'Evita', E: 'Evita', X: '?' };
const worst = (levels) => ['E', 'D', 'X', 'C', 'B', 'A'].find((l) => levels.includes(l)) || 'X';
const GRUPPO = { A: 'ok', B: 'ok', C: 'verifica', X: 'verifica', D: 'evita', E: 'evita' };
// "Va bene per Marco · Non per Giulia (Intolleranza al lattosio)"
function perChi(persone) {
  if (!persone?.length) return '';
  const nome = (x) => x.nome + (x.bambino ? ' (bambino)' : '');
  const ok = persone.filter((x) => x.esito === 'ok').map(nome);
  const no = persone.filter((x) => x.esito === 'no').map((x) => `${nome(x)}${x.motivo ? ` (${x.motivo.split(':')[0]})` : ''}`);
  const ver = persone.filter((x) => x.esito === 'verifica' || x.esito === 'ignoto').map(nome);
  return [ok.length && `Va bene per ${ok.join(', ')}`, no.length && `Non per ${no.join(', ')}`, ver.length && `Da verificare per ${ver.join(', ')}`].filter(Boolean).join(' · ');
}

// Perché un prodotto va bene o no per un profilo: i motivi che pesano di più, con la parte dell'etichetta che li causa
function spiega(r, gruppo) {
  const rs = (r?.reasons || []).filter((x) => x?.text && !/ricontrollat/i.test(x.text));
  let scelti;
  if (gruppo === 'evita') scelti = rs.filter((x) => x.delta == null || x.delta < 0);
  else if (gruppo === 'ok') scelti = rs.filter((x) => x.delta == null || x.delta > 0);
  else scelti = rs;
  scelti = (scelti.length ? scelti : rs).slice(0, 2);
  return scelti.map((x) => (gruppo === 'evita' && x.quote?.testo ? `${x.text} («${x.quote.testo}»)` : x.text)).join('. ');
}

// Messaggio da mandare a chi fa la spesa con te (WhatsApp, SMS…): solo nomi dei prodotti e motivi
function testoRiepilogo(lista, famiglia) {
  const sez = [['evita', '❌ Da non comprare'], ['verifica', '⚠️ Da controllare sull\'etichetta'], ['ok', '✅ Vanno bene']];
  const righe = ['🛒 Spesa controllata con Celì'];
  for (const [g, titolo] of sez) {
    const xs = lista.filter((x) => GRUPPO[x.level] === g);
    if (!xs.length) continue;
    righe.push('', `${titolo} (${xs.length})`);
    for (const x of xs) {
      let perche;
      if (x.banco) perche = 'prodotto del banco: chiedi ingredienti e come viene affettato';
      else if (!x.trovato) perche = 'non è nel catalogo';
      else perche = (x.perModo || []).filter((pr) => g === 'ok' || GRUPPO[pr.level] === g).map((pr) => `${MODES[pr.m] || pr.m}: ${pr.perche || pr.label}`).join('; ');
      righe.push(`• ${x.name}${x.brand ? ` (${x.brand})` : ''}${perche ? ` – ${perche}` : ''}`);
      if (famiglia && x.persone?.length) righe.push(`  ${perChi(x.persone)}`);
      if (x.cambio) righe.push(`  ${x.cambio}`);
    }
  }
  righe.push('', 'Indicativo: controlla sempre l\'etichetta. https://celiapp.it');
  return righe.join('\n');
}

export default function Carrello() {
  const { c } = useTheme(); const s = makeS(c);
  const premium = usePremium();
  const { modes, profiles } = useModes();
  const famiglia = profiles.length > 1;
  const [perm, ask] = useCameraPermissions();
  const [items, setItems] = useState([]);   // { ean, name, level, detail, loading }
  const recent = useRef({});
  const [vista, setVista] = useState('scansiona');   // 'scansiona' | 'riepilogo'
  const [suoni, setSuoni] = useState(true);          // scansione in fila: suono diverso per va bene / attenzione / evita

  if (!premium) return (
    <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
      <Text>Al supermercato scansiona un prodotto dopo l'altro senza aprire ogni scheda: vedi subito la lista con il semaforo verde, giallo o rosso.</Text>
      <Pressable style={s.btn} onPress={() => router.push('/premium')}><Text style={s.btnT}>Disponibile con Premium</Text></Pressable>
    </View>
  );

  const onScan = async (raw) => {
    const ean = normalizeCode(raw);
    const now = Date.now();
    if (!ean || (recent.current[ean] && now - recent.current[ean] < 4000)) return;   // stesso codice ancora inquadrato
    recent.current[ean] = now;
    if (items.some((x) => x.ean === ean)) return;
    // Codice del banco (etichetta della bilancia): non si cerca, si spiega cosa chiedere
    if (codiceBanco(ean)) {
      setItems((l) => [{ ean, name: 'Prodotto del banco (codice del negozio)', level: 'X', banco: true, trovato: false,
        detail: 'Chiedi al banco ingredienti e allergeni, e come viene affettato' }, ...l]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }
    setItems((l) => [{ ean, name: 'Cerco il prodotto…', level: 'X', loading: true }, ...l]);
    const p = await getProduct(ean).catch(() => null);
    const res = p ? modes.map((m) => [m, scorePersona(p, m, traccePerModo(profiles, m))]) : [];
    // Lista "mai più": vince sul punteggio
    const mp = p ? await trovaMaiPiu(ean).catch(() => null) : null;
    const level = mp ? 'E' : p ? worst(res.map(([, r]) => r.level)) : 'X';
    const detail = (mp ? 'Mai più: ti ha fatto stare male · ' : '') + (p ? res.map(([m, r]) => `${MODES[m]}: ${r.score == null ? '?' : r.score + '%'} ${levelInfo(m, r.level).label}`).join(' · ') : 'Non lo trovo: aprilo per aggiungerlo');
    // per il riepilogo: per ogni intolleranza, giudizio e motivi; per ogni persona della famiglia, va bene o no
    const perModo = res.map(([m, r]) => ({ m, level: r.level, label: levelInfo(m, r.level).label, perche: spiega(r, GRUPPO[r.level]) }));
    const persone = p && famiglia ? perProfili(p, profiles) : [];
    setItems((l) => l.map((x) => (x.ean === ean ? { ean, name: p?.name || `Codice ${ean}`, brand: p?.brand || '', level, detail, perModo, persone, trovato: !!p } : x)));
    // "La ricetta è cambiata" negli ultimi 90 giorni (dati pubblici delle versioni della composizione)
    if (p) getVersioni(ean).then((v) => {
      const cambio = cambioRecente(v);
      if (cambio) setItems((l) => l.map((x) => (x.ean === ean ? { ...x, cambio } : x)));
    }).catch(() => {});
    // Vibrazione verde/rossa (71): si capisce il risultato senza guardare lo schermo
    const kind = ['A', 'B'].includes(level) ? Haptics.NotificationFeedbackType.Success : ['D', 'E'].includes(level) ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Warning;
    Haptics.notificationAsync(kind).catch(() => {});
    if (suoni) suonaEsito(['A', 'B'].includes(level) ? 'ok' : ['D', 'E'].includes(level) ? 'no' : 'attenzione');
  };

  const counts = items.reduce((o, x) => ({ ...o, [WORD[x.level]]: (o[WORD[x.level]] || 0) + 1 }), {});
  const pronti = items.filter((x) => !x.loading);

  if (vista === 'riepilogo') {
    const SEZ = [
      ['evita', 'Non vanno bene per il tuo profilo', LIGHT.E, 'Lasciali sullo scaffale o scegli un\'alternativa dalla scheda del prodotto.'],
      ['verifica', 'Da controllare sull\'etichetta', LIGHT.C, 'Mancano dati o ci sono avvisi: leggi la confezione prima di metterli nel carrello.'],
      ['ok', 'Vanno bene per il tuo profilo', LIGHT.A, null],
    ];
    return (
      <ScrollView keyboardDismissMode="on-drag" style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.4 }}>Riepilogo del carrello</Text>
          <Pressable onPress={() => setVista('scansiona')} hitSlop={10} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '600' }}>Torna a scansionare</Text></Pressable>
        </View>
        <Text style={s.mut}>{`Profili: ${famiglia ? profiles.map((pr) => pr.name).join(', ') + ' · ' : ''}${modes.map((m) => MODES[m] || m).join(', ')}`}</Text>
        <Pressable style={[s.btn, { paddingVertical: 12 }]} onPress={() => Share.share({ message: testoRiepilogo(pronti, famiglia) })} accessibilityRole="button">
          <Text style={s.btnT}>Manda il riepilogo</Text>
        </Pressable>
        {SEZ.map(([g, titolo, colore, nota]) => {
          const lista = pronti.filter((x) => GRUPPO[x.level] === g);
          if (!lista.length) return null;
          return (
            <View key={g} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colore }} />
                <Text style={{ fontWeight: '600', fontSize: 17 }}>{`${titolo} (${lista.length})`}</Text>
              </View>
              {!!nota && <Text style={[s.mut, { fontSize: 13 }]}>{nota}</Text>}
              {lista.map((x) => (
                <Pressable key={x.ean} style={s.card} onPress={() => router.push(`/prodotto/${x.ean}`)} accessibilityRole="button">
                  <Text style={{ fontWeight: '600' }}>{x.name}{x.brand ? ` · ${x.brand}` : ''}</Text>
                  {!!x.cambio && <Text style={{ color: '#b7791f', fontWeight: '600' }}>{x.cambio}</Text>}
                  {famiglia && !!x.persone?.length && (
                    <View style={{ gap: 2 }}>
                      {x.persone.map((pp) => (
                        <Text key={pp.id} style={{ fontSize: 14 }}>
                          <Text style={{ fontWeight: '600', color: ETICHETTA[pp.esito].colore }}>{`${pp.nome}${pp.bambino ? ' (bambino)' : ''}: ${ETICHETTA[pp.esito].testo.toLowerCase()}`}</Text>
                          {!!pp.motivo && <Text style={s.mut}>{` · ${pp.motivo}`}</Text>}
                        </Text>
                      ))}
                    </View>
                  )}
                  {x.banco ? (
                    <View style={{ gap: 4 }}>
                      <Text style={s.mut}>È un'etichetta della bilancia del negozio: non è in nessun catalogo. Prima di comprarlo chiedi al banco:</Text>
                      {domandeBanco(modes).slice(0, 4).map((q) => <Text key={q} style={{ fontSize: 14 }}>{`• ${q}`}</Text>)}
                    </View>
                  ) : !x.trovato ? <Text style={s.mut}>Non è nel catalogo: aprilo per aggiungerlo, poi controlla l'etichetta.</Text> : (
                    // per chi non va bene si mostrano i profili che lo bloccano; per gli altri tutti i profili
                    (x.perModo || []).filter((pr) => g === 'ok' || GRUPPO[pr.level] === g || (g === 'verifica' && pr.level === 'X')).map((pr) => (
                      <View key={pr.m} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: LIGHT[pr.level] }} />
                        <Text style={{ flex: 1 }}>
                          <Text style={{ fontWeight: '600' }}>{`${MODES[pr.m] || pr.m}: ${pr.label}. `}</Text>
                          <Text style={s.mut}>{pr.perche || 'Nessun dettaglio disponibile.'}</Text>
                        </Text>
                      </View>
                    ))
                  )}
                </Pressable>
              ))}
            </View>
          );
        })}
        <Text style={[s.mut, { fontSize: 12 }]}>Indicativo: le ricette cambiano, controlla sempre l'etichetta. Tocca un prodotto per la scheda completa.</Text>
        <FontiUfficiali chiavi={['registro', 'reg828']} />
    </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, padding: 16, gap: 10 }}>
      {perm?.granted ? (
        <CameraView style={s.cam} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'qr'] }}
          onBarcodeScanned={({ data }) => onScan(data)} />
      ) : <Pressable style={s.btn} onPress={async () => { if (await ensurePermission('camera')) await ask(); }}><Text style={s.btnT}>Attiva la fotocamera</Text></Pressable>}
      <Pressable onPress={() => setSuoni((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }} accessibilityRole="switch" accessibilityState={{ checked: suoni }}>
        <Icon name={suoni ? 'megaphone' : 'stop'} size={16} color={c.deep} />
        <Text style={{ color: c.deep, fontWeight: '600', fontSize: 13 }}>{suoni ? 'Suoni attivi: tre suoni diversi per va bene, attenzione, evita' : 'Suoni spenti: solo vibrazione'}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontWeight: '600' }}>{items.length} {items.length === 1 ? 'prodotto' : 'prodotti'}{items.length ? ` · ${['Ok', 'Verifica', 'Evita', '?'].filter((k) => counts[k]).map((k) => `${counts[k]} ${k}`).join(' · ')}` : ''}</Text>
        {items.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable onPress={() => setVista('riepilogo')} hitSlop={10} accessibilityRole="button"><Text style={{ color: c.deep, fontWeight: '600' }}>Riepilogo</Text></Pressable>
            <Pressable onPress={() => { setItems([]); recent.current = {}; }} hitSlop={10}><Text style={{ color: c.deep }}>Svuota</Text></Pressable>
          </View>
        )}
      </View>
      <FlatList keyboardDismissMode="on-drag" data={items} keyExtractor={(x, i) => `${x.ean}-${i}`}
        ListEmptyComponent={<Text style={s.mut}>Inquadra i codici a barre uno dopo l'altro. Il semaforo usa i profili che hai scelto ({modes.map((m) => MODES[m]).join(', ')}).</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.row} onPress={() => router.push(`/prodotto/${item.ean}`)}>
            <View style={[s.dot, { backgroundColor: LIGHT[item.level] }]}><Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 12 }}>{WORD[item.level]}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }} numberOfLines={1}>{item.name}</Text>
              {!!item.detail && <Text style={[s.mut, { fontSize: 13 }]} numberOfLines={2}>{item.detail}</Text>}
              {famiglia && !!item.persone?.length && <Text style={{ fontSize: 13 }} numberOfLines={2}>{perChi(item.persone)}</Text>}
              {!!item.cambio && <Text style={{ fontSize: 13, color: '#b7791f', fontWeight: '600' }} numberOfLines={2}>{item.cambio}</Text>}
            </View>
          </Pressable>
        )} />
      <Text style={[s.mut, { fontSize: 12 }]}>Indicativo: controlla sempre l'etichetta. Celì non è un'app governativa: <Text style={{ textDecorationLine: 'underline', fontSize: 12 }} onPress={() => router.push('/fonti')} accessibilityRole="link">fonti ufficiali</Text></Text>
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  mut: { color: c.mut },
  cam: { height: 220, borderRadius: 18, overflow: 'hidden' },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 12, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
  dot: { width: 62, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
