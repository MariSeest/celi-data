// Card viaggio: "Sono celiaco" (e intollerante al lattosio / vegano) in 11 lingue, da mostrare al ristorante. Funziona offline.
// NOTA: far verificare ogni traduzione da un madrelingua prima della pubblicazione.
import { useState } from 'react';
import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../src/theme';
import Text from '../src/Text';
import { useModes } from '../src/mode';
import { router } from 'expo-router';

const CARDS = [
  { k: 'en', flag: 'English', g: 'I have coeliac disease. I cannot eat gluten (wheat, barley, rye, spelt). Even crumbs or traces make me ill. Please cook my food with clean utensils and fresh oil. Thank you!', l: 'I am also lactose intolerant: no milk, cream, butter or soft cheese, please.', v: 'I am vegan: no meat, fish, eggs, milk, butter, cheese or honey, please.' },
  { k: 'fr', flag: 'Français', g: "Je suis cœliaque. Je ne peux pas manger de gluten (blé, orge, seigle, épeautre). Même des miettes ou des traces me rendent malade. Merci de cuisiner mon plat avec des ustensiles propres et une huile neuve. Merci !", l: "Je suis aussi intolérant(e) au lactose : pas de lait, de crème, de beurre ni de fromage frais, s'il vous plaît.", v: "Je suis végan(e) : pas de viande, de poisson, d'œufs, de lait, de beurre, de fromage ni de miel, s'il vous plaît." },
  { k: 'es', flag: 'Español', g: 'Soy celíaco/a. No puedo comer gluten (trigo, cebada, centeno, espelta). Incluso las migas o las trazas me hacen daño. Por favor, cocine mi plato con utensilios limpios y aceite nuevo. ¡Gracias!', l: 'También soy intolerante a la lactosa: sin leche, nata, mantequilla ni queso fresco, por favor.', v: 'Soy vegano/a: sin carne, pescado, huevos, leche, mantequilla, queso ni miel, por favor.' },
  { k: 'de', flag: 'Deutsch', g: 'Ich habe Zöliakie. Ich darf kein Gluten essen (Weizen, Gerste, Roggen, Dinkel). Schon Krümel oder Spuren machen mich krank. Bitte bereiten Sie mein Essen mit sauberen Utensilien und frischem Öl zu. Danke!', l: 'Ich habe auch eine Laktoseintoleranz: bitte keine Milch, Sahne, Butter oder Frischkäse.', v: 'Ich lebe vegan: bitte kein Fleisch, keinen Fisch, keine Eier, keine Milch, keine Butter, keinen Käse und keinen Honig.' },
  { k: 'pt', flag: 'Português', g: 'Sou celíaco/a. Não posso comer glúten (trigo, cevada, centeio, espelta). Até migalhas ou vestígios me fazem mal. Por favor, prepare a minha comida com utensílios limpos e óleo novo. Obrigado/a!', l: 'Também sou intolerante à lactose: sem leite, natas, manteiga nem queijo fresco, por favor.', v: 'Sou vegano/a: sem carne, peixe, ovos, leite, manteiga, queijo nem mel, por favor.' },
  { k: 'nl', flag: 'Nederlands', g: 'Ik heb coeliakie. Ik mag geen gluten eten (tarwe, gerst, rogge, spelt). Zelfs kruimels of sporen maken me ziek. Bereid mijn eten alstublieft met schoon keukengerei en verse olie. Dank u wel!', l: 'Ik ben ook lactose-intolerant: graag geen melk, room, boter of zachte kaas.', v: 'Ik ben veganist: graag geen vlees, vis, eieren, melk, boter, kaas of honing.' },
  { k: 'el', flag: 'Ελληνικά', g: 'Έχω κοιλιοκάκη. Δεν μπορώ να φάω γλουτένη (σιτάρι, κριθάρι, σίκαλη, ζέα). Ακόμα και ψίχουλα ή ίχνη με αρρωσταίνουν. Παρακαλώ μαγειρέψτε το φαγητό μου με καθαρά σκεύη και φρέσκο λάδι. Ευχαριστώ!', l: 'Έχω επίσης δυσανεξία στη λακτόζη: χωρίς γάλα, κρέμα γάλακτος, βούτυρο ή μαλακό τυρί, παρακαλώ.', v: 'Είμαι vegan: χωρίς κρέας, ψάρι, αυγά, γάλα, βούτυρο, τυρί ή μέλι, παρακαλώ.' },
  { k: 'hr', flag: 'Hrvatski', g: 'Imam celijakiju. Ne smijem jesti gluten (pšenica, ječam, raž, pir). Čak i mrvice ili tragovi mi štete. Molim vas, pripremite mi hranu čistim priborom i svježim uljem. Hvala!', l: 'Također ne podnosim laktozu: molim bez mlijeka, vrhnja, maslaca i mekog sira.', v: 'Ja sam vegan: molim bez mesa, ribe, jaja, mlijeka, maslaca, sira i meda.' },
  { k: 'pl', flag: 'Polski', g: 'Mam celiakię. Nie mogę jeść glutenu (pszenica, jęczmień, żyto, orkisz). Nawet okruchy lub śladowe ilości mi szkodzą. Proszę przygotować moje jedzenie czystymi naczyniami i na świeżym oleju. Dziękuję!', l: 'Mam też nietolerancję laktozy: proszę bez mleka, śmietany, masła i miękkiego sera.', v: 'Jestem weganinem/weganką: proszę bez mięsa, ryb, jajek, mleka, masła, sera i miodu.' },
  { k: 'ja', flag: '日本語', g: '私はセリアック病です。グルテン（小麦、大麦、ライ麦、スペルト小麦）を食べられません。パンくずや微量でも体調が悪くなります。清潔な調理器具と新しい油で調理してください。ありがとうございます。', l: '乳糖不耐症もあります。牛乳、生クリーム、バター、ソフトチーズは使わないでください。', v: '私はヴィーガンです。肉、魚、卵、牛乳、バター、チーズ、はちみつは使わないでください。' },
  { k: 'it', flag: 'Italiano', g: 'Sono celiaco/a. Non posso mangiare glutine (frumento, orzo, segale, farro). Anche briciole o tracce mi fanno stare male. Per favore cucinate il mio piatto con utensili puliti e olio nuovo. Grazie!', l: 'Sono anche intollerante al lattosio: niente latte, panna, burro o formaggi freschi, per favore.', v: 'Sono vegano/a: niente carne, pesce, uova, latte, burro, formaggio o miele, per favore.' },
];

export default function Viaggio() {
  const { c } = useTheme(); const s = makeS(c);
  const { modes } = useModes();
  const [sel, setSel] = useState('en');
  const card = CARDS.find((x) => x.k === sel);
  const text = [modes.includes('glutine') ? card.g : null, modes.includes('lattosio') ? card.l : null, modes.includes('vegano') ? card.v : null].filter(Boolean).join('\n\n');
  return (
    <ScrollView keyboardDismissMode="on-drag" style={{ backgroundColor: c.bg }} contentContainerStyle={s.wrap}>
      <View style={s.chips}>
        {CARDS.map((x) => (
          <Pressable key={x.k} onPress={() => setSel(x.k)} style={[s.chip, sel === x.k && s.on]}>
            <Text style={sel === x.k ? { color: c.onDeep, fontWeight: '600' } : null}>{x.flag}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.card}>
        <Text style={s.cardT}>{text}</Text>
      </View>
      <Text style={s.mut}>Mostra lo schermo al cameriere. Funziona anche senza connessione.</Text>
      <Pressable onPress={() => router.push('/card')} style={{ paddingVertical: 10 }} accessibilityRole="button">
        <Text style={{ color: c.deep, fontWeight: '700', textAlign: 'center' }}>Allergie, gravidanza o una card per un parente? Apri la Card per il ristorante</Text>
      </Pressable>
    </ScrollView>
  );
}

const makeS = (c) => StyleSheet.create({
  wrap: { padding: 16, gap: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.deep, borderColor: c.deep },
  card: { backgroundColor: '#ffffff', borderRadius: 22, padding: 22, borderWidth: 3, borderColor: c.deep },
  cardT: { fontSize: 22, lineHeight: 32, color: '#1a0a0c', fontWeight: '800', letterSpacing: -0.4 },
  mut: { color: c.mut, textAlign: 'center' },
});
