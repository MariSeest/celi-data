// Il mio profilo (28): cosa controlla Celì per te. Si sceglie al primo avvio e si cambia da qui o da Altro.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import Text, { Input } from '../src/Text';
import { useModes } from '../src/mode';
import { ModePicker } from '../src/components/ScoreRing';
import Icon from '../src/components/Icon';

export default function Profilo() {
  const { c } = useTheme(); const s = makeS(c);
  const { profiles, setProfiles } = useModes();
  const me = profiles[0];
  // Il campo resta com'è scritto (anche vuoto): "Io" è solo il nome che l'app usa sotto, non viene riscritto nel campo
  const [nome, setNome] = useState(me.name === 'Io' ? '' : me.name);
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <Text style={s.h}>Come ti chiami?</Text>
      <Input value={nome} onChangeText={(v) => { setNome(v); setProfiles([{ ...me, name: v.trim() || 'Io' }, ...profiles.slice(1)]); }} maxLength={24} placeholder="Io" />
      <Text style={s.h}>Cosa devo controllare per te?</Text>
      <Text style={s.mut}>Puoi sceglierne più di uno: ogni prodotto viene valutato per tutti.</Text>
      <ModePicker />
      <View style={{ gap: 8, marginTop: 10 }}>
        <Pressable style={s.row} onPress={() => router.push('/famiglia')}><Icon name="users" style={{ marginRight: 10 }} /><Text style={{ flex: 1, fontWeight: '600' }}>Profili famiglia e bambini</Text><Text style={s.mut}>›</Text></Pressable>
        <Pressable style={s.row} onPress={() => router.push('/avvisi')}><Icon name="alert" style={{ marginRight: 10 }} /><Text style={{ flex: 1, fontWeight: '600' }}>I miei avvisi (palma, edulcoranti…)</Text><Text style={s.mut}>›</Text></Pressable>
        <Pressable style={s.row} onPress={() => router.push('/evitare')}><Icon name="ban" style={{ marginRight: 10 }} /><Text style={{ flex: 1, fontWeight: '600' }}>Ingredienti da evitare</Text><Text style={s.mut}>›</Text></Pressable>
        <Pressable style={s.row} onPress={() => router.push('/backup')}><Icon name="cloud" style={{ marginRight: 10 }} /><Text style={{ flex: 1, fontWeight: '600' }}>Salva le impostazioni nel tuo account</Text><Text style={s.mut}>›</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 40 },
  h: { fontSize: 17, fontWeight: '600', marginTop: 6 },
  mut: { color: c.mut },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14 },
});
