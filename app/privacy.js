// Privacy e dati: informativa, cosa resta sul telefono, cancellazione completa (richiesta da Apple e Google).
import { useState } from 'react';
import { ScrollView, View, Pressable, Linking, Alert, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import { t } from '../src/i18n';
import Text from '../src/Text';
import { supabase, exportMyData, deleteMyData, deleteMyImages, segnaUscitaVoluta } from '../src/api';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useHidden } from '../src/hidden';

// Cancellazione parziale: [chiave per il server, titolo, spiegazione]
const PARTI = [
  ['recensioni', 'Recensioni di prodotti e locali', 'Comprese le segnalazioni "sono stata/o male"'],
  ['ricette', 'Ricette pubblicate', ''],
  ['prezzi', 'Negozi e prezzi in "Dove trovarlo"', ''],
  ['locali', 'Locali che hai proposto', 'Anche la posizione inviata'],
  ['contributi', 'Dati di prodotto che hai completato', 'Quelli già confermati da altri restano nel database comune'],
  ['foto', 'Foto dei prodotti che hai inviato', 'Quelle in attesa vengono cancellate; quelle pubblicate restano senza legame con te'],
  ['nickname', 'Nickname', ''],
  ['avvisi', 'Avvisi e notifiche', 'Avvisi di prezzo, novità vicino a te, token delle notifiche'],
];

export default function Privacy() {
  const { c } = useTheme(); const s = makeS(c);
  const [busy, setBusy] = useState(false);
  const { hidden, unhideAll } = useHidden();

  const download = async () => {
    setBusy(true);
    try {
      const data = await exportMyData();
      const { data: foto } = await supabase.from('product_images').select('ean,status,created_at');
      data.foto_prodotti = foto || [];
      const local = Object.fromEntries((await AsyncStorage.multiGet(await AsyncStorage.getAllKeys())).map(([k, v]) => { try { return [k, JSON.parse(v)]; } catch { return [k, v]; } }));
      const f = new File(Paths.cache, `celi-i-miei-dati-${new Date().toISOString().slice(0, 10)}.json`);
      if (f.exists) f.delete();
      f.create(); f.write(JSON.stringify({ server: data, solo_sul_telefono: local }, null, 2));
      await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: t('I miei dati di Celì') });
    } catch { Alert.alert(t('Non riuscito'), t('Controlla la connessione e riprova.')); }
    setBusy(false);
  };
  const partial = (key, title) => Alert.alert(t('Cancellare questi dati?'), `${t(title)}. ${t('Non si può annullare.')}`,
    [{ text: t('Annulla'), style: 'cancel' }, { text: t('Cancella'), style: 'destructive', onPress: async () => {
      try { await (key === 'foto' ? deleteMyImages() : deleteMyData(key)); Alert.alert(t('Fatto'), t('Dati cancellati.')); } catch { Alert.alert(t('Non riuscito'), t('Controlla la connessione e riprova.')); }
    } }]);

  const erase = () => Alert.alert(t('Eliminare tutti i tuoi dati?'), t('Cancelliamo account, prodotti salvati, liste, segnalazioni e i dati salvati su questo telefono. Recensioni e prodotti aggiunti restano anonimi. Un abbonamento attivo va disdetto dalle impostazioni dello store. Non si può annullare.'),
    [{ text: t('Annulla'), style: 'cancel' }, {
      text: t('Elimina'), style: 'destructive', onPress: async () => {
        setBusy(true);
        try {
          const { error } = await supabase.rpc('delete_my_account');
          if (error) throw error;
          segnaUscitaVoluta();
          await supabase.auth.signOut();
          await AsyncStorage.clear();
          await supabase.auth.signInAnonymously();   // l'app resta usabile con un nuovo account anonimo
          Alert.alert(t('Fatto'), t('I tuoi dati sono stati eliminati.'));
          router.replace('/');
        } catch { Alert.alert(t('Non riuscito'), t('Controlla la connessione e riprova.')); }
        setBusy(false);
      },
    }],
  );

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.card}>
        <Text style={{ fontWeight: '600' }}>Restano solo sul tuo telefono</Text>
        <Text>Intolleranze, profili famiglia, buoni SSN, lista della spesa non condivisa, tema. Le foto di ingredienti e menù vengono lette sul telefono; la foto dell'etichetta viene inviata solo se scegli di allegarla.</Text>
      </View>
      <View style={s.card}>
        <Text style={{ fontWeight: '600' }}>Sul nostro server, legati al tuo account</Text>
        <Text>Prodotti salvati per gli avvisi di richiamo, lista condivisa, segnalazioni di bug, token delle notifiche, l'email (o l'account Google/Apple) se la colleghi, l'anno di nascita. Recensioni, proposte e prodotti aggiunti sono pubblici e senza nome.</Text>
      </View>
      <Pressable style={[s.btnO, busy && { opacity: 0.6 }]} disabled={busy} onPress={download}>
        <Text style={s.btnOT}>Scarica i miei dati</Text>
      </Pressable>
      <Text style={s.h}>Cancella solo una parte</Text>
      {PARTI.map(([k, title, desc]) => (
        <Pressable key={k} style={s.row} onPress={() => partial(k, title)} accessibilityRole="button">
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{title}</Text>{!!desc && <Text style={{ color: c.mut, fontSize: 13 }}>{desc}</Text>}</View>
          <Text style={{ color: c.deep }}>Cancella</Text>
        </Pressable>
      ))}
      <Text style={{ color: c.mut, fontSize: 13 }}>Per scollegare l'email o l'account Google/Apple usa "Elimina i miei dati": il collegamento fa parte dell'account e non si può togliere da solo.</Text>
      {hidden.length > 0 && (
        <Pressable style={s.row} onPress={unhideAll}>
          <Text style={{ flex: 1 }}>{`Persone nascoste: ${hidden.length}`}</Text><Text style={{ color: c.deep }}>Mostra di nuovo</Text>
        </Pressable>
      )}
      <Pressable style={s.btnO} onPress={() => Linking.openURL(Constants.expoConfig.extra.privacyUrl)}>
        <Text style={s.btnOT}>Leggi l'informativa completa</Text>
      </Pressable>
      <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={erase}>
        <Text style={s.btnT}>Elimina i miei dati</Text>
      </Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 6 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 1, borderColor: c.deep, borderRadius: 14, padding: 15, alignItems: 'center' },
  btnOT: { color: c.deep, fontWeight: '600', fontSize: 16 },
  h: { fontWeight: '600', fontSize: 16, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line },
});
