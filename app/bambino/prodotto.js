// Modalità bambino: il verdetto con una faccina. Nessun numero, nessuna percentuale, nessun link.
// La scansione finisce nella cronologia dell'adulto con il segno "Scansionato da bambino".
import { useEffect, useState } from 'react';
import { View, Pressable, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../../src/Text';
import { getProduct, getVersioni } from '../../src/api';
import { useModes } from '../../src/mode';
import { useBambino, esigenzeBambino, facciaBambino, KID } from '../../src/bambino';
import { scorePersona, checkCustom } from '../../src/score';
import { getAvoid, expandAvoid } from '../../src/avoid';
import { trovaMaiPiu } from '../../src/maiPiu';
import { cambioRecente } from '../../src/spesaCheck';
import { addHistory } from '../../src/history';
import Faccina, { FACCE } from '../../src/components/Faccina';
import Peluche from '../../src/components/Peluche';
import AllergenIcon from '../../src/components/AllergenIcon';
import { PELUCHE_FACCIA } from '../../src/peluche';

export default function ProdottoBambino() {
  const { ean } = useLocalSearchParams();
  const { profiles } = useModes();
  const { cfg } = useBambino();
  const { bottom } = useSafeAreaInsets();
  const [st, setSt] = useState({ loading: true });

  useEffect(() => {
    let vivo = true;
    (async () => {
      const es = esigenzeBambino(cfg, profiles);
      const p = await getProduct(String(ean)).catch(() => null);
      const [mp, avoid, versioni] = await Promise.all([trovaMaiPiu(ean), getAvoid().catch(() => []), p ? getVersioni(ean).catch(() => []) : []]);
      const v = facciaBambino(p, es, { maiPiu: !!mp, evitaPersonali: p ? checkCustom(p, expandAvoid(avoid)) : [], ricettaCambiata: !!cambioRecente(versioni) });
      if (p) {
        const livelli = Object.fromEntries(es.modes.map((m) => [m, (scorePersona(p, m, es.tracceDi ? es.tracceDi(m) : es.tracce) || { level: 'X' }).level]));
        addHistory(p, livelli, { bambino: { faccia: v.faccia, nome: cfg?.nome || '' } });
      }
      if (vivo) setSt({ loading: false, p, modes: es.modes || [], ...v });
    })();
    return () => { vivo = false; };
  }, [ean]);

  if (st.loading) return (
    <View style={{ flex: 1, backgroundColor: KID.sfondo, justifyContent: 'center', alignItems: 'center', gap: 16 }}>
      <Peluche tipo="coniglio" umore="pensa" size={110} />
      <ActivityIndicator size="large" color={KID.indaco} />
    </View>
  );
  const f = FACCE[st.faccia];
  const [tipo, umore] = PELUCHE_FACCIA[st.faccia] || PELUCHE_FACCIA.media;
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: KID.sfondo }} contentContainerStyle={[s.wrap, { paddingBottom: bottom + 24 }]}>
      <View style={[s.scheda, { borderColor: f.colore }]}>
        <Faccina faccia={st.faccia} size={170} />
        <Peluche tipo={tipo} umore={umore} size={86} style={s.amico} />
        <Text style={[s.titolo, { color: f.colore }]} accessibilityRole="header">{f.titolo}</Text>
        <Text style={s.frase}>{st.perche}.</Text>
        {!!st.p?.name && <Text style={s.nome} numberOfLines={2}>{st.p.name}</Text>}
        {st.modes?.length > 0 && <View style={s.icone}>{st.modes.map((m) => <AllergenIcon key={m} name={m} size={22} color={KID.mut} />)}</View>}
      </View>
      {st.faccia !== 'contenta' && <Text style={s.adulto}>Fai vedere questo schermo a un adulto.</Text>}
      <Pressable onPress={() => router.replace('/bambino')} style={({ pressed }) => [s.btn, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button">
        <Text style={s.btnT}>Scansiona un'altra cosa</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 16, padding: 20, paddingTop: 24, flexGrow: 1 },
  scheda: { alignSelf: 'stretch', alignItems: 'center', gap: 10, backgroundColor: KID.card, borderRadius: 28, borderWidth: 3, padding: 22, paddingBottom: 26 },
  amico: { position: 'absolute', right: 6, top: 96 },
  titolo: { fontSize: 34, fontWeight: '800', textAlign: 'center', letterSpacing: -0.8 },
  frase: { fontSize: 20, color: KID.ink, textAlign: 'center' },
  icone: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginTop: 4 },
  nome: { fontSize: 17, color: KID.mut, textAlign: 'center' },
  adulto: { fontSize: 18, fontWeight: '700', color: KID.indacoScuro, textAlign: 'center', backgroundColor: KID.indacoChiaro, borderRadius: 18, padding: 16, overflow: 'hidden' },
  btn: { backgroundColor: KID.indaco, borderRadius: 22, paddingVertical: 20, paddingHorizontal: 28, alignSelf: 'stretch', alignItems: 'center', marginTop: 'auto' },
  btnT: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
});
