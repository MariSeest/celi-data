// Salva le impostazioni nel tuo account (24) e ripristinale su un altro telefono.
// Il backup è cifrato sul telefono: serve il codice di recupero, che conosce solo l'utente.
import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, Switch, StyleSheet, Alert, TextInput, Share } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { backupSettings, lastBackup, restoreSettings, deleteBackup, codiceSalvato } from '../src/backup';
import { useAccount } from '../src/account';
import { locale } from '../src/i18n';

export default function Backup() {
  const { c } = useTheme(); const s = makeS(c);
  const { status } = useAccount();
  const [last, setLast] = useState(null);
  const [kids, setKids] = useState(false);
  const [msg, setMsg] = useState('');
  const [codice, setCodice] = useState(null);      // codice salvato su questo telefono
  const [mostra, setMostra] = useState(false);     // riquadro con il codice visibile
  const [scritto, setScritto] = useState('');      // codice digitato per il ripristino
  const [chiedi, setChiedi] = useState(false);     // serve il codice per ripristinare
  useEffect(() => { lastBackup().then(setLast).catch(() => {}); codiceSalvato().then(setCodice).catch(() => {}); }, []);
  const logged = status?.logged && !status?.anonymous;

  const save = async (rigenera = false) => {
    setMsg('');
    try {
      const r = await backupSettings({ withChildren: kids, rigeneraCodice: rigenera });
      setLast(await lastBackup()); setCodice(r.codice);
      if (r.nuovo) { setMostra(true); setMsg('Backup salvato e cifrato ✓ Conserva il codice di recupero qui sotto.'); }
      else setMsg('Backup salvato e cifrato ✓');
    } catch (e) { setMsg(e.message === 'account' ? 'Prima collega un\'email al tuo account.' : 'Salvataggio non riuscito: riprova.'); }
  };
  const doRestore = async () => {
    try {
      const ok = await restoreSettings(scritto);
      if (ok) { setChiedi(false); setCodice(await codiceSalvato()); setMsg('Ripristinate ✓ Chiudi e riapri Celì per vederle.'); }
      else setMsg('Nessun backup trovato.');
    } catch (e) {
      if (e.message === 'codice') { setChiedi(true); setMsg('Il backup è cifrato: scrivi il codice di recupero.'); }
      else if (e.message === 'codice_errato') { setChiedi(true); setMsg('Codice di recupero non corretto: controllalo e riprova.'); }
      else setMsg('Ripristino non riuscito: riprova.');
    }
  };
  const restore = () => Alert.alert('Ripristinare le impostazioni?', 'Le impostazioni di questo telefono verranno sostituite. Poi chiudi e riapri Celì.', [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Ripristina', onPress: doRestore },
  ]);
  const rigenera = () => Alert.alert('Creare un nuovo codice?', 'Il backup verrà cifrato di nuovo con un codice nuovo. Il codice vecchio non funzionerà più.', [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Nuovo codice', onPress: () => save(true) },
  ]);

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text>Salva nel tuo account profili, avvisi, ingredienti da evitare, accessibilità, lingua e tema: li ritrovi se cambi telefono.</Text>
      <Text style={s.mut}>Il backup viene cifrato sul telefono prima di partire: sul server arriva un blocco illeggibile, che nemmeno Celì può aprire. Per ripristinarlo su un altro telefono serve il codice di recupero. Il diario alimentare non viene mai salvato online.</Text>
      {!logged ? (
        <Pressable style={s.btn} onPress={() => router.push('/account')}><Text style={s.btnT}>Collega un'email per usare il backup</Text></Pressable>
      ) : (
        <>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>Includi i profili dei bambini</Text>
              <Text style={s.mut}>Contengono solo nome e fascia d'età. Spento: restano solo su questo telefono.</Text>
            </View>
            <Switch value={kids} onValueChange={setKids} trackColor={{ true: c.deep }} />
          </View>
          <Pressable style={s.btn} onPress={() => save(false)}><Text style={s.btnT}>Salva le impostazioni</Text></Pressable>
          <Pressable style={s.btnO} onPress={restore}><Text style={s.btnOT}>Ripristina su questo telefono</Text></Pressable>

          {chiedi && (
            <View style={s.box}>
              <Text style={{ fontWeight: '600' }}>Codice di recupero</Text>
              <TextInput value={scritto} onChangeText={setScritto} autoCapitalize="characters" autoCorrect={false} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                placeholderTextColor={c.mut} style={[s.input, { color: c.ink, borderColor: c.line }]} accessibilityLabel="Codice di recupero del backup" />
              <Pressable style={s.btn} onPress={doRestore}><Text style={s.btnT}>Sblocca e ripristina</Text></Pressable>
              <Text style={s.mut}>Hai perso il codice? Il backup non si può aprire: salva di nuovo le impostazioni da questo telefono e conserva il nuovo codice.</Text>
            </View>
          )}

          {codice && (mostra ? (
            <View style={s.box}>
              <Text style={{ fontWeight: '600' }}>Il tuo codice di recupero</Text>
              <Text selectable style={s.codice}>{codice}</Text>
              <Text style={s.mut}>Conservalo in un posto sicuro, per esempio nel gestore delle password. Senza questo codice il backup non si può ripristinare, e Celì non può recuperarlo per te.</Text>
              <Pressable style={s.btnO} onPress={() => Share.share({ message: `Codice di recupero del backup di Celì: ${codice}` })}><Text style={s.btnOT}>Salva o condividi il codice</Text></Pressable>
              <Pressable onPress={() => setMostra(false)}><Text style={{ color: c.deep }}>Nascondi il codice</Text></Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setMostra(true)}><Text style={{ color: c.deep }}>Mostra il codice di recupero</Text></Pressable>
          ))}

          {last && <Text style={s.mut}>{`Ultimo backup: ${new Date(last.at).toLocaleString(locale())}${last.children ? ' · con i profili bambini' : ''}${last.cifrato ? ' · cifrato' : ' · non cifrato: salvalo di nuovo per cifrarlo'}`}</Text>}
          {last && codice && <Pressable onPress={rigenera}><Text style={{ color: c.deep }}>Crea un nuovo codice di recupero</Text></Pressable>}
          {last && <Pressable onPress={async () => { await deleteBackup(); setLast(null); setMsg('Backup cancellato.'); }}><Text style={{ color: c.deep }}>Cancella il backup online</Text></Pressable>}
        </>
      )}
      {!!msg && <Text style={{ fontWeight: '600' }}>{msg}</Text>}
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 40 },
  mut: { color: c.mut },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
  btnO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 13, alignItems: 'center' },
  btnOT: { color: c.deep, fontWeight: '600', fontSize: 16 },
  box: { borderWidth: 1, borderColor: c.line, borderRadius: 20, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16, letterSpacing: 1 },
  codice: { fontSize: 20, fontWeight: '800', letterSpacing: 1.5, color: c.deep },
});
