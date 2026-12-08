import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { supabase } from '../src/api';
import { initPurchases } from '../src/purchases';
import { ModeProvider } from '../src/mode';
import { ThemeProvider, useTheme } from '../src/theme';
import { DisclaimerGate } from '../src/components/Disclaimer';

const TITLES = {
  'prodotto/[ean]': 'Risultato', contribuisci: 'Aggiungi prodotto', menu: 'Menù', viaggio: 'Card viaggio',
  spesa: 'Lista della spesa', famiglia: 'Profili famiglia', richiami: 'Richiami', feedback: 'Idee e bug', premium: 'Premium', privacy: 'Privacy e dati', cena: 'Vieni a cena da me', scontrino: 'Scontrino', badge: 'I tuoi badge', ricette: 'Ricettario', cucina: 'Cosa cucino?', registro: 'Registro nazionale', associa: 'Associa codice', diario: 'Diario alimentare',
};

function AppStack() {
  const { c, dark } = useTheme();
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: c.bar }, headerTintColor: c.onBar, contentStyle: { backgroundColor: c.bg }, headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {Object.entries(TITLES).map(([name, title]) => <Stack.Screen key={name} name={name} options={{ title }} />)}
      </Stack>
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // Account anonimo all'avvio: si può collegare a email/Apple/Google in seguito.
    (async () => {
      let { data: { session } } = await supabase.auth.getSession();
      if (!session) ({ data: { session } } = await supabase.auth.signInAnonymously());
      if (session) initPurchases(session.user.id);
    })();
  }, []);

  return (
    <ThemeProvider>
      <ModeProvider>
        <AppStack />
        <DisclaimerGate />
      </ModeProvider>
    </ThemeProvider>
  );
}
