// Avvertenza sulla responsabilità: schermata da accettare al primo avvio + avviso fisso in cima alle pagine.
// Se cambi il testo in modo sostanziale, aumenta VERSION: l'avvertenza verrà mostrata di nuovo a tutti.
import { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Modal, Linking, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme';
import Text from '../Text';

const VERSION = '2';   // 2: aggiunta la frase "non è un dispositivo medico" (norme Google Play sulle app per la salute)
export const DISCLAIMER_KEY = 'disclaimer_accepted_v' + VERSION;
const KEY = DISCLAIMER_KEY;

export const DISCLAIMER_POINTS = [
  'Celì fornisce informazioni indicative, basate sulle etichette dei prodotti e su dati pubblici e della community (Open Food Facts). Questi dati possono essere incompleti, non aggiornati o errati, e le ricette dei prodotti possono cambiare senza preavviso.',
  'Bollini, percentuali e indicazioni come "senza glutine", "adatto", "probabile" o "da evitare" non sono una garanzia né una certificazione, e non sostituiscono la lettura dell\'etichetta sulla confezione né il parere del medico.',
  'Celì non è un dispositivo medico e non diagnostica, cura, tratta né previene alcuna malattia. Per consigli medici, diagnosi o terapie rivolgiti sempre al tuo medico o a un professionista sanitario.',
  'La decisione di consumare un prodotto resta tua: controlla sempre l\'etichetta e, in caso di dubbio, non consumarlo.',
  'Nei limiti consentiti dalla legge, la titolare dell\'app non è responsabile di danni derivanti dal consumo di prodotti valutati con Celì.',
  'Celì è un\'app indipendente: non è affiliata, autorizzata né collegata al Ministero della Salute, al Servizio Sanitario Nazionale, alle Regioni, alle ASL o ad altri enti pubblici. Le informazioni pubbliche (Registro nazionale, richiami, norme) riportano il link alla fonte ufficiale, che fa sempre fede.',
  'Celì non è affiliata né certificata dall\'Associazione Italiana Celiachia (AIC) né dall\'Associazione Italiana Latto-Intolleranti (AILI).',
];

function DisclaimerText({ s }) {
  return DISCLAIMER_POINTS.map((t, i) => <Text key={i} style={s.point}>• {t}</Text>);
}

// Da mettere una volta nel layout principale: blocca l'app finché l'avvertenza non viene accettata.
export function DisclaimerGate() {
  const { c } = useTheme(); const s = makeS(c);
  const [show, setShow] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => setShow(v !== '1')).catch(() => setShow(true)); }, []);
  const accept = async () => { await AsyncStorage.setItem(KEY, '1').catch(() => {}); setShow(false); };
  return (
    <Modal visible={show} animationType="slide" onRequestClose={() => {}}>
      <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
        <Text style={s.h1}>Prima di iniziare</Text>
        <Text style={s.lead}>Leggi con attenzione: riguarda la tua salute.</Text>
        <DisclaimerText s={s} />
        <Pressable onPress={() => Linking.openURL(Constants.expoConfig.extra.termsUrl)}>
          <Text style={s.link}>Leggi i termini d'uso completi</Text>
        </Pressable>
        <Pressable style={s.btn} onPress={accept} accessibilityRole="button">
          <Text style={s.btnT}>Ho letto e accetto</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

// Avviso fisso, breve, in cima alle schermate di scansione e risultato. Toccandolo si rilegge tutto.
export function DisclaimerBanner() {
  const { c } = useTheme(); const s = makeS(c);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable style={s.banner} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Leggi l'avvertenza completa">
        <Text style={s.bannerT}>⚠︎ Informazioni indicative, non una garanzia: controlla sempre l'etichetta. La scelta di consumare resta tua. <Text style={[s.bannerT, { textDecorationLine: 'underline' }]}>Leggi</Text></Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={s.overlay}>
          <View style={[s.sheet, { backgroundColor: c.bg }]}>
            <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={{ gap: 10 }}>
              <Text style={s.h2}>Avvertenza</Text>
              <DisclaimerText s={s} />
            </ScrollView>
            <Pressable style={s.btn} onPress={() => setOpen(false)}><Text style={s.btnT}>Chiudi</Text></Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 24, paddingTop: 56, gap: 14 },
  h1: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  lead: { fontSize: 16, fontWeight: '600', color: c.deep },
  point: { fontSize: 16, lineHeight: 23 },
  link: { color: c.deep, textDecorationLine: 'underline', marginTop: 4 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 16, alignItems: 'center', marginTop: 10 },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 17 },
  banner: { backgroundColor: '#fff4d6', borderColor: '#e0b300', borderWidth: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  bannerT: { color: '#4a3b00', fontSize: 13, lineHeight: 18 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: 20, padding: 20, maxHeight: '85%', gap: 12 },
});
