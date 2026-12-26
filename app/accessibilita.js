// Altro → Accessibilità: ogni opzione si attiva con il suo interruttore ed è spenta finché non la accendi.
import { ScrollView, View, Switch, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { useA11y } from '../src/a11y';
import { getVoice, setVoice } from '../src/speech';
import { resultFeedback } from '../src/resultFeedback';

export default function Accessibilita() {
  const { c, big, setBig, xl, setXl, hc, setHc } = useTheme(); const s = makeS(c);
  const a = useA11y();
  const [voice, setVoiceState] = useState(false);
  useEffect(() => { getVoice().then(setVoiceState); }, []);

  const Row = ({ title, desc, value, onChange }) => (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={s.t}>{title}</Text>
        {!!desc && <Text style={s.mut}>{desc}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.deep }} accessibilityLabel={title} />
    </View>
  );
  // Prova subito vibrazione o suono quando li accendi
  const demo = (key) => (v) => { a.set(key, v); if (v) setTimeout(() => resultFeedback({ name: '' }, { glutine: { level: 'A' } }), 200); };

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h}>Leggere meglio</Text>
      <Row title="Caratteri grandi" desc="Testi più grandi in tutta l'app" value={big} onChange={setBig} />
      <Row title="Caratteri molto grandi" desc="Ancora più grandi, per chi fa fatica a leggere" value={xl} onChange={setXl} />
      <Row title="Alto contrasto" desc="Colori più netti, più facili da leggere" value={hc} onChange={setHc} />
      <Row title="Carattere ad alta leggibilità" desc="Atkinson Hyperlegible, studiato per chi vede poco: lettere che non si confondono (I, l, 1)" value={a.font} onChange={(v) => a.set('font', v)} />
      <Row title="Modalità daltonici" desc="Colori distinguibili con ogni tipo di daltonismo, con un simbolo accanto a ogni risultato (✓✓ ✓ ~ ! ✕)" value={a.colorblind} onChange={(v) => a.set('colorblind', v)} />
      <Row title="Facile da leggere" desc="In cima al risultato una frase semplice: Puoi mangiarlo, Meglio di no, Non siamo sicuri" value={a.easyRead} onChange={(v) => a.set('easyRead', v)} />

      <Text style={s.h}>Sentire il risultato</Text>
      <Row title="Lettura vocale" desc="Dopo la scansione l'app legge il risultato ad alta voce" value={voice} onChange={(v) => { setVoiceState(v); setVoice(v); }} />
      <Row title="Annuncio per TalkBack e VoiceOver" desc="Il lettore di schermo annuncia subito il risultato della scansione" value={a.announce} onChange={(v) => a.set('announce', v)} />
      <Row title="Vibrazione al risultato" desc="Una vibrazione breve se è adatto, doppia se è da verificare, lunga se è da evitare" value={a.haptics} onChange={demo('haptics')} />
      <Row title="Suono al risultato" desc="Due note in salita se è adatto, uguali se è da verificare, in discesa se è da evitare" value={a.sound} onChange={demo('sound')} />

      <Text style={s.h}>Muoversi nell'app</Text>
      <Row title="Riduci le animazioni" desc="Niente movimenti, per chi soffre di nausea o si distrae" value={a.reduceMotion} onChange={(v) => a.set('reduceMotion', v)} />
      <Row title="Ricerca vocale" desc="Un microfono nella ricerca dei prodotti. Il riconoscimento avviene sul telefono: l'audio non viene inviato a noi" value={a.voiceSearch} onChange={(v) => a.set('voiceSearch', v)} />

      <Text style={[s.mut, { marginTop: 14 }]}>Celì funziona anche con TalkBack, VoiceOver e con l'ingrandimento del testo del telefono. Hai bisogno di altro? Scrivi a supporto@celiapp.it</Text>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16 },
  h: { fontSize: 13, fontWeight: '600', color: c.deep, textTransform: 'uppercase', marginTop: 18, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line, minHeight: 64 },
  t: { fontWeight: '600', fontSize: 16 },
  mut: { color: c.mut },
});
