// "Chiedi al produttore": scegli la domanda, arriva a Celì (non al produttore direttamente). Lù scrive all'azienda
// e, quando risponde, la risposta compare qui e, se utile a tutti, nella scheda del prodotto.
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { chiediProduttore, mieDomandeProduttore } from '../src/api';
import { locale } from '../src/i18n';

export const TIPI = {
  contaminazione: 'C\'è rischio di contaminazione con il glutine?',
  linea: 'È prodotto su una linea separata o in uno stabilimento senza glutine?',
  tracce: 'Cosa vuol dire esattamente l\'avviso sulle tracce?',
  ingrediente: 'Un ingrediente non è chiaro (es. amido, aromi, malto)',
  altro: 'Altra domanda',
};
const STATI = { aperta: 'Ricevuta', inviata: 'Inviata al produttore', risposta: 'Ha risposto', chiusa: 'Chiusa senza risposta' };

export default function Produttore() {
  const { c } = useTheme(); const s = makeS(c);
  const { ean, nome } = useLocalSearchParams();
  const [tipo, setTipo] = useState('contaminazione');
  const [testo, setTesto] = useState('');
  const [stato, setStato] = useState('');
  const [mie, setMie] = useState(null);
  useFocusEffect(useCallback(() => { mieDomandeProduttore().then(setMie).catch(() => setMie([])); }, []));

  const invia = async () => {
    setStato('…');
    try {
      const r = await chiediProduttore(ean, tipo, testo.trim());
      setStato(r.error === 'troppe' ? 'Hai già fatto 5 domande oggi: riprova domani.' : r.error ? 'Non riesco a inviarla adesso.' : r.gia ? 'Questa domanda l\'avevi già fatta: ti avvisiamo appena c\'è la risposta.' : 'ok');
      mieDomandeProduttore().then(setMie).catch(() => {});
    } catch { setStato('Connessione non riuscita: riprova.'); }
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      {!!ean && stato !== 'ok' && (
        <>
          <Text style={s.mut}>{`La domanda arriva a Celì: la scriviamo noi al produttore${nome ? ` di "${nome}"` : ''} e ti avvisiamo quando risponde. I tuoi dati non vengono dati all'azienda.`}</Text>
          {Object.entries(TIPI).map(([k, v]) => (
            <Pressable key={k} onPress={() => setTipo(k)} style={[s.opz, tipo === k && s.on]} accessibilityRole="radio" accessibilityState={{ checked: tipo === k }}>
              <Text style={{ fontWeight: '600', color: tipo === k ? c.onDeep : c.ink }}>{v}</Text>
            </Pressable>
          ))}
          <Input value={testo} onChangeText={(v) => setTesto(v.slice(0, 500))} multiline style={{ minHeight: 90 }} placeholder="Vuoi aggiungere qualcosa? (facoltativo)" maxLength={500} accessibilityLabel="Dettagli della domanda" />
          <Pressable onPress={invia} disabled={stato === '…'} style={s.btn} accessibilityRole="button">
            {stato === '…' ? <ActivityIndicator color={c.onDeep} /> : <Text style={s.btnT}>Invia la domanda</Text>}
          </Pressable>
          {!!stato && stato !== '…' && <Text style={{ fontWeight: '600' }}>{stato}</Text>}
        </>
      )}
      {stato === 'ok' && (
        <View style={s.box}>
          <Text style={{ fontWeight: '800', fontSize: 18 }}>Domanda inviata</Text>
          <Text>La scriviamo noi al produttore. Quando risponde ti arriva una notifica e la trovi qui sotto.</Text>
          <Pressable onPress={() => router.back()}><Text style={{ color: c.deep, fontWeight: '700' }}>Torna al prodotto</Text></Pressable>
        </View>
      )}
      <Text style={s.h}>Le tue domande</Text>
      {mie === null ? <ActivityIndicator color={c.deep} /> : !mie.length ? <Text style={s.mut}>Non hai ancora fatto domande ai produttori.</Text> : mie.map((d) => (
        <Pressable key={d.id} onPress={() => router.push(`/prodotto/${d.ean}`)} style={s.box} accessibilityRole="button">
          <Text style={{ fontWeight: '700' }}>{TIPI[d.tipo]}</Text>
          <Text style={[s.mut, { fontSize: 13 }]}>{`EAN ${d.ean} · ${new Date(d.created_at).toLocaleDateString(locale())} · ${STATI[d.stato]}`}</Text>
          {!!d.testo && <Text style={[s.mut, { fontSize: 13 }]}>{`«${d.testo}»`}</Text>}
          {!!d.risposta && <Text style={{ marginTop: 4 }}>{`Risposta: ${d.risposta}`}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  mut: { color: c.mut },
  h: { fontSize: 18, fontWeight: '800', marginTop: 12 },
  opz: { borderWidth: 1, borderColor: c.line, borderRadius: 13, padding: 14, backgroundColor: c.card },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  btn: { backgroundColor: c.deep, borderRadius: 13, paddingVertical: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '700', fontSize: 16 },
  box: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 4 },
});
