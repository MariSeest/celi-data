// Associa un codice a barre a un prodotto del Registro nazionale (serve la conferma di 2 utenti diversi).
import { useRef, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { linkRegistro, normalizeCode } from '../src/api';

export default function Associa() {
  const { c } = useTheme(); const s = makeS(c);
  const { id, nome } = useLocalSearchParams();
  const [perm, ask] = useCameraPermissions();
  const [ean, setEan] = useState('');
  const [manual, setManual] = useState('');
  const [esito, setEsito] = useState(null);
  const lock = useRef(false);

  const read = (raw) => {
    const code = normalizeCode(raw);
    if (!code || lock.current) return;
    lock.current = true;
    setEan(code);
  };

  const conferma = async () => {
    try {
      const r = await linkRegistro(id, ean);
      setEsito(r === 'confermato'
        ? 'Confermato! Da ora chi scansiona questo codice vede il prodotto come nel Registro nazionale.'
        : "Grazie! Diventa ufficiale appena un'altra persona conferma lo stesso codice.");
    } catch (e) {
      setEsito('Non è stato possibile salvare: ' + (e.message || 'riprova più tardi.'));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, padding: 16, gap: 12 }}>
      <Text style={{ fontWeight: '700', fontSize: 16 }}>{nome}</Text>
      {esito ? (
        <>
          <Text>{esito}</Text>
          <Pressable style={s.btn} onPress={() => router.back()}><Text style={s.btnT}>Torna al Registro</Text></Pressable>
        </>
      ) : ean ? (
        <>
          <Text>Codice letto: <Text style={{ fontWeight: '700' }}>{ean}</Text></Text>
          <Text style={s.mut}>Controlla che la confezione che hai in mano sia proprio questo prodotto (nome, gusto e marca). Un'associazione sbagliata potrebbe ingannare un celiaco.</Text>
          <Pressable style={s.btn} onPress={conferma}><Text style={s.btnT}>Sì, è questo prodotto</Text></Pressable>
          <Pressable onPress={() => { setEan(''); lock.current = false; }}><Text style={{ color: c.deep, textAlign: 'center' }}>Scansiona di nuovo</Text></Pressable>
        </>
      ) : (
        <>
          {perm?.granted ? (
            <CameraView style={s.cam} facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'qr'] }}
              onBarcodeScanned={({ data }) => read(data)} />
          ) : (
            <Pressable style={s.btn} onPress={ask}><Text style={s.btnT}>Attiva la fotocamera</Text></Pressable>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input style={{ flex: 1 }} value={manual} onChangeText={setManual} keyboardType="number-pad" placeholder="Oppure scrivi il codice" />
            <Pressable style={s.small} onPress={() => read(manual)}><Text style={{ fontWeight: '600' }}>OK</Text></Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  mut: { color: c.mut },
  cam: { height: 320, borderRadius: 16, overflow: 'hidden' },
  btn: { backgroundColor: c.deep, padding: 14, borderRadius: 12, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '700' },
  small: { paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: c.line },
});
