import { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet, Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { getSeats, redeemPromo } from '../src/api';
import { getPackages, buy, restore, isPremium, serverPremium, descriviPacchetti } from '../src/purchases';
import { downloadCatalog, offlineInfo } from '../src/offline';
import { locale } from '../src/i18n';

// Solo vantaggi che esistono davvero (norme Google Play sugli abbonamenti). Celì non ha pubblicità: non va scritto "senza pubblicità".
const PERKS = [
  'Catalogo offline: funziona anche senza campo',
  'Profili famiglia illimitati',
  'Modalità bambino con faccine e peluche',
  'Modalità carrello, dispensa e diario alimentare',
  'Scansione del menù al ristorante',
  'Lista della spesa condivisa',
  'Avvisi quando un prodotto salvato costa meno',
];

export default function Premium() {
  const { c } = useTheme(); const s = makeS(c);
  const [seats, setSeats] = useState({ testers: 0, founders: 0 });
  const [pkgs, setPkgs] = useState([]);
  const [premium, setPremium] = useState(false);
  const [msg, setMsg] = useState('');
  const [srv, setSrv] = useState(null);   // tester a vita, mese regalato, prodotti nuovi aggiunti
  const [code, setCode] = useState('');
  const [codeMsg, setCodeMsg] = useState('');
  const active = premium || !!srv?.lifetime || !!srv?.until;
  const attivaCodice = async () => {
    if (code.trim().length < 6) { setCodeMsg('Scrivi il codice completo.'); return; }
    setCodeMsg('');
    try {
      const r = await redeemPromo(code);
      if (r.ok) {
        setCode('');
        setCodeMsg(r.kind === 'tester' ? (r.limitato ? `Benvenuta/o tra i tester: Premium attivo fino al ${new Date(r.fino).toLocaleDateString('it-IT')}, la fine del test.` : 'Benvenuta/o tra i tester: Premium è tuo per sempre.') : `Codice attivato: Premium per ${r.days} giorni.`);
        serverPremium().then(setSrv).catch(() => {});
      } else setCodeMsg(r.err === 'non_tuo' ? 'Questo codice è personale e non è associato alla tua email.' : r.err === 'usato' ? 'Hai già usato questo codice.' : r.err === 'esauriti' ? 'I posti tester sono esauriti.' : 'Codice non valido o scaduto.');
    } catch { setCodeMsg('Non riesco a verificare il codice. Controlla la connessione.'); }
  };

  useEffect(() => {
    serverPremium().then(setSrv).catch(() => {});
    (async () => {
      try {
        const st = await getSeats(); setSeats(st);
        setPremium(await isPremium());
        setPkgs(await getPackages(st.founders > 0));
      } catch { setMsg('Abbonamenti non disponibili al momento.'); }
    })();
  }, []);

  const purchase = async (p) => {
    try { await buy(p); setPremium(await isPremium()); setMsg('Benvenuta in Premium!'); }
    catch (e) { if (!e.userCancelled) setMsg('Acquisto non riuscito.'); }
  };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h1}>Celì Premium</Text>
      <Text style={s.mut}>Celì è e resterà gratuita: scansione, punteggio e lista prodotti sono per tutti. Premium aggiunge funzioni in più.</Text>
      {PERKS.map((t) => <Text key={t} style={s.perk}>✓ {t}</Text>)}

      <View style={s.gift}>
        <Text style={{ fontWeight: '600' }}>Aggiungi 10 prodotti mancanti = 1 mese di Premium gratis</Text>
        <Text style={s.mut}>Quando scansioni un prodotto che non c'è, fotografa l'etichetta e aggiungilo. Ogni 10 prodotti nuovi controlliamo che siano corretti e ti regaliamo un mese.</Text>
        {srv && <Text style={{ fontWeight: '600' }}>Hai aggiunto {srv.nuovi} {srv.nuovi === 1 ? 'prodotto nuovo' : 'prodotti nuovi'}: {10 - (srv.nuovi % 10)} al prossimo mese gratis.</Text>}
        {srv?.in_attesa && <Text style={s.mut}>La tua richiesta è in verifica: ti avvisiamo appena è approvata.</Text>}
      </View>

      <Pressable style={s.gift} onPress={() => router.push('/invita')}>
        <Text style={{ fontWeight: '600' }}>Invita chi conosci = 7 giorni di Premium a testa</Text>
        <Text style={s.mut}>Condividi il tuo codice: quando una persona si iscrive e lo inserisce, ricevete 7 giorni di Premium a testa.</Text>
      </Pressable>

      {srv?.lifetime ? <Text style={s.ok}>Sei tra i tester: Premium è tuo per sempre. Grazie!</Text>
        : srv?.until && !premium ? <Text style={s.ok}>{`Premium gratuito attivo fino al ${new Date(srv.until).toLocaleDateString(locale())}.`}</Text> : null}
      {active ? <Text style={s.ok}>Il tuo Premium è attivo.</Text> : (
        <>
          {seats.founders > 0 && <Text style={s.seats}>Restano {seats.founders} posti Fondatori a 0,99 €/anno, finché mantieni l'abbonamento attivo</Text>}
          {descriviPacchetti(pkgs).map(({ p, titolo, nota, consigliato }) => (
            <Pressable key={p.identifier} style={consigliato || pkgs.length === 1 ? s.buy : s.buyO} onPress={() => purchase(p)} accessibilityRole="button" accessibilityLabel={`${titolo}. ${nota}`}>
              <Text style={consigliato || pkgs.length === 1 ? s.buyT : s.buyOT}>{titolo}</Text>
              {!!nota && <Text style={consigliato || pkgs.length === 1 ? s.buyN : s.buyON}>{nota}</Text>}
            </Pressable>
          ))}
          {/* Condizioni dell'abbonamento accanto ai pulsanti, come chiedono le norme di Google Play e App Store */}
          {pkgs.length > 0 && (
            <Text style={[s.mut, { fontSize: 12 }]}>
              {`L'abbonamento si rinnova in automatico alla fine di ogni periodo allo stesso prezzo, finché non lo disdici. Puoi disdirlo quando vuoi da ${Platform.OS === 'ios' ? 'Impostazioni → il tuo nome → Abbonamenti' : 'Google Play → Pagamenti e abbonamenti → Abbonamenti'}, almeno 24 ore prima del rinnovo: resta attivo fino alla fine del periodo già pagato. Il pagamento è gestito dallo store.`}
            </Text>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
            <Pressable onPress={() => Linking.openURL(Constants.expoConfig.extra.termsUrl)} accessibilityRole="link"><Text style={[s.mut, { fontSize: 12, textDecorationLine: 'underline' }]}>Termini d'uso</Text></Pressable>
            <Pressable onPress={() => Linking.openURL(Constants.expoConfig.extra.privacyUrl)} accessibilityRole="link"><Text style={[s.mut, { fontSize: 12, textDecorationLine: 'underline' }]}>Privacy</Text></Pressable>
          </View>
        </>
      )}
      {active && <Offline s={s} />}
      {active && !srv?.lifetime && !srv?.until && <GestisciAbbonamento s={s} />}

      <View style={[s.gift, { marginTop: 12 }]}>
        <Text style={{ fontWeight: '600' }}>Hai un codice?</Text>
        <Text style={s.mut}>Per i tester e per chi ha ricevuto un codice promozionale.</Text>
        <Input value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Es. TESTER-XXXXXXXX" autoCapitalize="characters" autoCorrect={false} maxLength={32} />
        <Pressable style={s.buy} onPress={attivaCodice}><Text style={s.buyT}>Attiva il codice</Text></Pressable>
        {!!codeMsg && <Text style={{ fontWeight: '600' }}>{codeMsg}</Text>}
      </View>
      <Pressable onPress={async () => { await restore(); setPremium(await isPremium()); }}>
        <Text style={s.link}>Ripristina acquisti</Text>
      </Pressable>
      {!!msg && <Text style={s.mut}>{msg}</Text>}
    </ScrollView>
  );
}

// Norme Google Play: link al Centro abbonamenti per gestire o disdire
export function GestisciAbbonamento({ s }) {
  const url = Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions?package=it.celiapp.app';
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text style={s.link}>Gestisci o disdici l'abbonamento</Text>
    </Pressable>
  );
}

function Offline({ s }) {
  const [info, setInfo] = useState(null);
  const [st, setSt] = useState('');
  useEffect(() => { offlineInfo().then(setInfo); }, []);
  const dl = async () => {
    setSt('Download in corso…');
    try { const i = await downloadCatalog(); setInfo(i); setSt('Catalogo pronto ✓'); } catch { setSt('Download non riuscito. Usa il Wi-Fi e riprova.'); }
  };
  return (
    <View style={{ gap: 8, marginTop: 14 }}>
      <Text style={{ fontWeight: '600', fontSize: 17 }}>Catalogo offline</Text>
      <Text style={s.mut}>{info ? `Scaricato il ${info.date}: ${info.count.toLocaleString(locale())} prodotti.` : 'Non ancora scaricato. Meglio con il Wi-Fi.'}</Text>
      <Pressable style={s.buy} onPress={dl}><Text style={s.buyT}>{info ? 'Aggiorna il catalogo' : 'Scarica il catalogo'}</Text></Pressable>
      {!!st && <Text style={s.mut}>{st}</Text>}
    </View>
  );
}

const makeS = (c) => StyleSheet.create({
  gift: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 16, padding: 14, gap: 6 },
  wrap: { padding: 20, gap: 10 },
  h1: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut },
  perk: { fontSize: 16 },
  seats: { marginTop: 14, fontWeight: '600', color: c.deep },
  buy: { backgroundColor: c.deep, borderRadius: 14, padding: 16, alignItems: 'center' },
  buyT: { color: '#fff', fontWeight: '600', fontSize: 16 },
  buyN: { color: '#fff', fontSize: 14, marginTop: 2 },
  buyO: { borderWidth: 2, borderColor: c.deep, borderRadius: 14, padding: 14, alignItems: 'center' },
  buyOT: { color: c.deep, fontWeight: '600', fontSize: 16 },
  buyON: { color: c.mut, fontSize: 14, marginTop: 2 },
  ok: { marginTop: 14, fontWeight: '600', color: '#0b7a4b' },
  link: { textAlign: 'center', textDecorationLine: 'underline', marginTop: 8 },
});
