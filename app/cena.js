// "Vieni a cena da me": crea un link con la guida per chi ti ospita (pagina gratuita su GitHub Pages).
import { useState } from 'react';
import { ScrollView, View, Pressable, Share, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { useTheme } from '../src/theme';
import { t } from '../src/i18n';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { MODES } from '../src/score';

export default function Cena() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles } = useModes();
  const [who, setWho] = useState(profiles.map((p) => p.id));
  const [name, setName] = useState(profiles[0]?.name === 'Io' ? '' : profiles[0]?.name || '');
  const sel = profiles.filter((p) => who.includes(p.id));
  const modes = [...new Set(sel.flatMap((p) => p.modes))];
  // profili separati da "-" e non da virgole: alcune app di messaggi tagliano il link alla prima virgola
  // e la pagina riceveva solo il primo profilo (di solito "glutine")
  const url = `${Constants.expoConfig.extra.guestUrl}?n=${encodeURIComponent(name.trim())}&m=${modes.join('-')}`;

  const share = () => Share.share({
    message: t(`${name.trim() || 'Ciao'}! Grazie per l'invito. Qui trovi cosa posso mangiare e come prepararlo senza rischi: ${url}`),
  });

  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text>Mandalo a chi ti invita a cena: una pagina semplice con cosa puoi mangiare, cosa evitare e come non contaminare il cibo in cucina.</Text>
      <Text style={{ fontWeight: '600' }}>Il tuo nome</Text>
      <Input value={name} onChangeText={setName} placeholder="Es. Lù" />
      {profiles.length > 1 && (
        <>
          <Text style={{ fontWeight: '600' }}>Chi viene a cena</Text>
          <View style={s.chips}>
            {profiles.map((p) => (
              <Pressable key={p.id} onPress={() => setWho(who.includes(p.id) ? who.filter((x) => x !== p.id) : [...who, p.id])} style={[s.chip, who.includes(p.id) && s.on]}>
                <Text style={who.includes(p.id) ? { color: c.onDeep, fontWeight: '600' } : null}>{p.name}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      <View style={s.card}>
        <Text style={{ fontWeight: '600' }}>La guida conterrà</Text>
        {modes.map((m) => <Text key={m}>• {MODES[m]}</Text>)}
      </View>
      <Pressable style={s.btn} onPress={share} disabled={!modes.length}><Text style={s.btnT}>Condividi il link</Text></Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 4 },
  btn: { backgroundColor: c.deep, borderRadius: 13, padding: 15, alignItems: 'center' },
  btnT: { color: c.onDeep, fontWeight: '600', fontSize: 16 },
});
