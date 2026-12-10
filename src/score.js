// Indici di affidabilità per "senza glutine", "senza lattosio" e "vegano".
// Il punteggio NON misura la sostanza: dice quanto i dati disponibili garantiscono il prodotto.

export const MODES = { glutine: 'Senza glutine', lattosio: 'Intolleranza al lattosio', vegano: 'Vegano', zuccheri: 'Zuccheri' };

const NORMAL = { A: '#0b7a4b', B: '#2fa866', C: '#d9a900', D: '#ef7d22', E: '#d7263d', X: '#8a8f98' };
// Modalità daltonici (Okabe-Ito): blu → azzurro → giallo → arancio → vermiglio, distinguibili con tutte le forme di daltonismo
const COLORBLIND = { A: '#0072B2', B: '#56B4E9', C: '#F0E442', D: '#E69F00', E: '#D55E00', X: '#8a8f98' };
let COLORS = NORMAL;
export const setColorblind = (on) => { COLORS = on ? COLORBLIND : NORMAL; };
export const isColorblind = () => COLORS === COLORBLIND;
// Simbolo accanto al colore: il significato non dipende solo dal colore
export const LEVEL_ICON = { A: '✓✓', B: '✓', C: '~', D: '!', E: '✕', X: '?' };
const RANGES = { A: '95–100%', B: '85–94%', C: '60–84%', D: '20–59%', E: '0–19%', X: '—' };

const TEXTS = {
  // Zuccheri: soglie del Reg. CE 1924/2006 ("senza" e "a basso contenuto di zuccheri") e del semaforo nutrizionale (alto)
  zuccheri: {
    A: ['Senza zuccheri', 'Al massimo 0,5 g di zuccheri per 100 g o 100 ml: la soglia di legge per dire "senza zuccheri".'],
    B: ['Pochi zuccheri', 'Al massimo 5 g per 100 g (2,5 g per 100 ml nelle bevande): la soglia di legge per "a basso contenuto di zuccheri".'],
    C: ['Zuccheri moderati', 'Tra 5 e 22,5 g per 100 g (tra 2,5 e 11,25 g per 100 ml nelle bevande).'],
    D: ['Zuccheri moderati', 'Tra 5 e 22,5 g per 100 g (tra 2,5 e 11,25 g per 100 ml nelle bevande).'],
    E: ['Molti zuccheri', 'Oltre 22,5 g per 100 g (oltre 11,25 g per 100 ml nelle bevande).'],
    X: ['Dati mancanti', 'Valori nutrizionali non disponibili: controlla la tabella in etichetta.'],
  },
  glutine: {
    A: ['Certificato', 'Spiga Barrata o Registro nazionale: la massima garanzia.'],
    B: ['Senza glutine', 'Dichiarato in etichetta o nel Prontuario AIC: sotto 20 ppm per legge.'],
    C: ['Probabile', 'Nessun ingrediente con glutine, ma nessuna garanzia del produttore.'],
    D: ['Attenzione', 'Possibili tracce o ingredienti di origine non chiara.'],
    E: ['Contiene glutine', 'Da evitare.'],
    X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'],
  },
  lattosio: {
    A: ['Senza lattosio', 'Dichiarato in etichetta: meno di 0,1 g per 100 g. Adatto agli intolleranti, non agli allergici al latte.'],
    B: ['Naturalmente privo', 'Prodotto che per natura ha lattosio sotto 0,1 g per 100 g, come i formaggi a lunga stagionatura.'],
    C: ['Probabile', 'Nessun ingrediente con lattosio, ma nessuna garanzia del produttore.'],
    D: ['Attenzione', 'Contiene derivati del latte con poco lattosio (es. burro): dipende da quanto ne tolleri.'],
    E: ['Contiene lattosio', 'Da evitare se sei intollerante.'],
    X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'],
  },
  vegano: {
    A: ['Vegan certificato', 'Marchio di certificazione vegan in etichetta (es. V-Label vegan).'],
    B: ['Vegano dichiarato', 'Il produttore lo dichiara vegano o 100% vegetale.'],
    C: ['Probabile', 'Nessun ingrediente di origine animale, ma nessuna dichiarazione del produttore.'],
    D: ['Attenzione', 'Ingredienti che possono essere di origine animale (es. aromi, mono- e digliceridi, vitamina D3).'],
    E: ['Non vegano', 'Contiene ingredienti di origine animale.'],
    X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'],
  },
};

// ---- I 14 allergeni UE (glutine e latte compresi): stessa scala di colori ----
export const ALLERGENS = {
  latte:     { label: 'Allergia al latte', name: 'latte', tag: 'en:milk', words: ['latte', 'lattosio', 'siero', 'panna', 'yogurt', 'yoghurt', 'formaggi', 'ricotta', 'mozzarella', 'burro', 'caseina', 'caseinat', 'lattoalbumina', 'lattoglobulina', 'proteine del latte', 'latticello', 'kefir', 'mascarpone', 'stracchino', 'crescenza', 'pecorino', 'gorgonzola', 'provolone', 'emmental', 'fontina', 'caciocavallo', 'scamorza', 'ghee', 'quark', 'skyr', 'parmigiano', 'grana padano',
    'milk', 'lactose', 'whey', 'butter', 'buttermilk', 'cheese', 'cream', 'casein', 'lactalbumin', 'lactoglobulin', 'lait', 'beurre', 'fromage', 'crème', 'lactosérum', 'leche', 'queso', 'mantequilla', 'suero', 'milch', 'käse', 'sahne', 'molke', 'quark'] },
  uova:      { label: 'Senza uova', name: 'uova', tag: 'en:eggs', words: ['uovo', 'uova', 'albume', 'tuorlo', 'lisozima', 'egg', 'oeuf', 'œuf', 'huevo', 'eier', 'eigelb', 'eiweiß'] },
  guscio:    { label: 'Senza frutta a guscio', name: 'frutta a guscio', tag: 'en:nuts', words: ['mandorl', 'nocciol', 'noci', 'anacard', 'pistacch', 'pecan', 'macadamia', 'noci del brasile', 'frutta a guscio', 'frutta secca a guscio', 'almond', 'hazelnut', 'walnut', 'cashew', 'pistachio', 'amande', 'noisette', 'noix', 'almendra', 'avellana', 'nuez', 'anacardo', 'pistacho', 'mandel', 'haselnuss', 'walnuss', 'cashew', 'pistazie'] },
  arachidi:  { label: 'Senza arachidi', name: 'arachidi', tag: 'en:peanuts', words: ['arachid', 'noccioline', 'peanut', 'arachide', 'cacahuète', 'cacahuete', 'cacahuate', 'maní', 'erdnuss'] },
  soia:      { label: 'Senza soia', name: 'soia', tag: 'en:soybeans', words: ['soia', 'soja', 'edamame', 'tofu', 'soy', 'soya'] },
  sesamo:    { label: 'Senza sesamo', name: 'sesamo', tag: 'en:sesame-seeds', words: ['sesamo', 'tahin', 'sesame', 'sésame', 'sésamo', 'sesam'] },
  pesce:     { label: 'Senza pesce', name: 'pesce', tag: 'en:fish', words: ['pesce', 'tonno', 'salmone', 'acciugh', 'alici', 'merluzz', 'baccal', 'sgombr', 'sardin', 'olio di pesce', 'fish', 'tuna', 'salmon', 'anchov', 'poisson', 'thon', 'saumon', 'pescado', 'atún', 'salmón', 'fisch', 'thunfisch', 'lachs'] },
  crostacei: { label: 'Senza crostacei', name: 'crostacei', tag: 'en:crustaceans', words: ['gamber', 'scamp', 'aragost', 'granchi', 'crostacei', 'astice', 'mazzancoll', 'shrimp', 'prawn', 'crab', 'lobster', 'crustacean', 'crevette', 'crabe', 'homard', 'crustacé', 'gamba', 'langostino', 'cangrejo', 'garnele', 'krabbe', 'hummer', 'krebstier'] },
  molluschi: { label: 'Senza molluschi', name: 'molluschi', tag: 'en:molluscs', words: ['cozz', 'vongol', 'calamar', 'polpo', 'seppi', 'ostric', 'molluschi', 'lumach', 'mussel', 'clam', 'squid', 'octopus', 'oyster', 'mollusc', 'moule', 'calmar', 'poulpe', 'huître', 'mejillón', 'almeja', 'calamar', 'pulpo', 'ostra', 'muschel', 'tintenfisch', 'auster', 'weichtier'] },
  sedano:    { label: 'Senza sedano', name: 'sedano', tag: 'en:celery', words: ['sedano', 'celery', 'céleri', 'apio', 'sellerie'] },
  senape:    { label: 'Senza senape', name: 'senape', tag: 'en:mustard', words: ['senape', 'mustard', 'moutarde', 'mostaza', 'senf'] },
  lupini:    { label: 'Senza lupini', name: 'lupini', tag: 'en:lupin', words: ['lupin', 'lupine', 'lupino', 'lupine'] },
  solfiti:   { label: 'Senza solfiti', name: 'solfiti', tag: 'en:sulphur-dioxide-and-sulphites', words: ['solfit', 'anidride solforosa', 'e220', 'e221', 'e222', 'e223', 'e224', 'e226', 'e227', 'e228', 'sulphite', 'sulfite', 'sulphur dioxide', 'sulfur dioxide', 'anhydride sulfureux', 'sulfito', 'dióxido de azufre', 'sulfit', 'schwefeldioxid'] },
};
export const MAIN_MODES = ['glutine', 'lattosio', 'latte', 'vegano', 'zuccheri'];
for (const [k, a] of Object.entries(ALLERGENS)) {
  MODES[k] = a.label;
  TEXTS[k] = {
    A: ['Senza ' + a.name, 'Dichiarato dal produttore.'], B: ['Senza ' + a.name, 'Dichiarato dal produttore.'],
    C: ['Probabile', `Nessun ingrediente con ${a.name} né avviso di tracce. Controlla sempre la confezione.`],
    D: ['Tracce possibili', `L'etichetta avvisa che può contenere ${a.name}.`],
    E: ['Contiene ' + a.name, 'Da evitare.'],
    X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'],
  };
}
// Allergia alle proteine del latte: testi specifici (anche il "senza lattosio" può contenere latte)
TEXTS.latte = {
  A: ['Senza latte', 'Dichiarato senza latte né derivati dal produttore.'],
  B: ['Senza latte', 'Dichiarato senza latte né derivati dal produttore.'],
  C: ['Probabile', 'Nessun ingrediente a base di latte né avviso di tracce. Controlla sempre la confezione.'],
  D: ['Tracce possibili', "L'etichetta avvisa che può contenere latte: con un'allergia grave anche le tracce sono un rischio."],
  E: ['Contiene latte', 'Da evitare se sei allergica/o, anche se è "senza lattosio": le proteine del latte restano.'],
  X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'],
};
const MILK_FREE = ['en:no-milk', 'en:milk-free', 'en:dairy-free', 'en:no-dairy', 'en:without-milk', 'en:lactose-and-milk-free'];
export const isMilkFreeClaim = (labels = []) => labels.some((l) => MILK_FREE.includes(l));

// Falsi positivi per allergene: parole che contengono quelle cercate ma non sono l'allergene
const FALSE_POS = {
  latte: ['latte di cocco', 'latte di mandorla', 'latte di soia', "latte d'avena", 'latte di riso', 'burro di cacao', 'burro di arachidi', 'acido lattico', 'lattato',
    'coconut milk', 'almond milk', 'soy milk', 'oat milk', 'cocoa butter', 'peanut butter', 'lait de coco', 'beurre de cacao', 'leche de coco', 'manteca de cacao', 'kokosmilch', 'kakaobutter', 'lactic acid', 'milchsäure', 'laitue', 'butternut', 'cream of tartar', 'cremor tartaro'],
  guscio: ['noce moscata', 'noce di cocco', 'nutmeg', 'coconut', 'noix de muscade', 'noix de coco', 'nuez moscada', 'muskatnuss'],
  arachidi: ['peanut oil refined'],
  uova: ['eggplant', 'veggie', 'reggiano'],
  sedano: ['céleri-rave'],
};
function scoreAllergen(p, key) {
  const a = ALLERGENS[key];
  if (!p.ingredients?.length && !p.allergensTags?.length) return { score: null, level: 'X', reasons: [{ text: 'Lista ingredienti assente', delta: null }] };
  let t = (p.ingredients || []).join(', ').toLowerCase();
  (FALSE_POS[key] || []).forEach((w) => { t = t.split(w).join(' '); });
  const hit = (p.allergensTags || []).includes(a.tag) ? a.name : a.words.find((w) => t.includes(w));
  if (hit) {
    const rs = [{ text: `Contiene ${hit}`, delta: -100 }];
    if (key === 'latte' && (p.claimLF || p.naturallyLF)) rs.push({ text: '"Senza lattosio" non vuol dire senza latte: le proteine del latte, che causano l\'allergia, ci sono ancora', delta: null });
    return { score: 0, level: 'E', reasons: rs };
  }
  const tr = (p.tracesTags || []).includes(a.tag) || a.words.some((w) => (p.traces || '').toLowerCase().includes(w));
  if (tr) return { score: 25, level: 'D', reasons: [{ text: `Può contenere tracce di ${a.name}`, delta: -55 }] };
  if (key === 'latte' && p.claimMilkFree) return { score: 92, level: 'B', reasons: [{ text: 'Dichiarato senza latte dal produttore', delta: 92 }, { text: 'Gli allergeni vanno sempre ricontrollati sulla confezione', delta: null }] };
  return { score: 80, level: 'C', reasons: [{ text: `Nessun ingrediente con ${a.name}`, delta: 80 }, { text: 'Gli allergeni vanno sempre ricontrollati sulla confezione', delta: null }] };
}

export const levelInfo = (mode, lv) => ({ label: TEXTS[mode][lv][0], text: TEXTS[mode][lv][1], color: COLORS[lv], range: RANGES[lv] });
export const LEVEL_KEYS = ['A', 'B', 'C', 'D', 'E', 'X'];
export const levelOf = (s) => (s == null ? 'X' : s >= 95 ? 'A' : s >= 85 ? 'B' : s >= 60 ? 'C' : s >= 20 ? 'D' : 'E');

const SAFE = ['laitue', 'butternut', 'cream of tartar', 'cremor tartaro', 'grano saraceno', 'semola di riso', 'semola di mais', 'sciroppo di glucosio', 'senza glutine', 'senza lattosio', 'latte di cocco', 'latte di mandorla', 'latte di soia', "latte d'avena", 'latte di riso', 'burro di cacao', 'burro di arachidi', 'acido lattico', 'lattato', 'carnaroli', 'lecitina di soia', 'lecitina di girasole',
  // etichette straniere (EN, FR, ES, DE): falsi positivi
  'buckwheat', 'sarrasin', 'trigo sarraceno', 'alforfón', 'buchweizen', 'gluten free', 'gluten-free', 'sans gluten', 'sin gluten', 'glutenfrei',
  'lactose free', 'lactose-free', 'sans lactose', 'sin lactosa', 'laktosefrei', 'coconut milk', 'lait de coco', 'leche de coco', 'kokosmilch',
  'almond milk', 'soy milk', 'oat milk', 'rice milk', 'cocoa butter', 'beurre de cacao', 'manteca de cacao', 'kakaobutter', 'peanut butter',
  'beurre de cacahuète', 'lactic acid', 'acide lactique', 'ácido láctico', 'milchsäure'];
const clean = (t) => SAFE.reduce((s, w) => s.split(w).join(' '.repeat(w.length)), t).replace(/maltode[sx]trin\w*/g, ' ');

const RULES = {
  glutine: {
    contains: ['frumento', 'grano', 'orzo', 'segale', 'farro', 'kamut', 'spelta', 'triticale', 'seitan', 'bulgur', 'cuscus', 'cous cous', 'semola', 'glutine', 'wheat', 'barley', 'rye', 'spelt', 'malt',
      'blé', 'froment', 'orge', 'seigle', 'épeautre', 'trigo', 'cebada', 'centeno', 'espelta', 'malta', 'weizen', 'gerste', 'roggen', 'dinkel', 'malz', 'grünkern'],
    low: [],
    ambiguous: ['amido modificato', 'aromi', 'fibre vegetali', 'proteine vegetali', 'addensanti', 'spezie'],
    traces: /glutine|gluten|frumento|wheat|grano|orzo|barley|blé|trigo|weizen|gerste|orge|cebada/i,
    natural: ['en:milks', 'en:yogurts', 'en:rices', 'en:fresh-fruits', 'en:fresh-vegetables', 'en:eggs', 'en:legumes', 'en:waters'],
  },
  lattosio: {
    contains: ['latte', 'lattosio', 'siero', 'panna', 'yogurt', 'formaggio', 'ricotta', 'mozzarella', 'crema di latte', 'milk', 'lactose', 'whey', 'cream', 'cheese', 'yoghurt',
      'lait', 'lactosérum', 'fromage', 'leche', 'lactosa', 'lactosuero', 'queso', 'milch', 'laktose', 'molke', 'sahne', 'käse', 'joghurt'],
    low: ['burro', 'caseinat', 'proteine del latte', 'butter', 'beurre', 'mantequilla', 'casein'],
    ambiguous: ['aromi', 'margarina'],
    traces: /latte|milk|lattosio|lactose|lait|leche|milch/i,
    natural: ['en:fresh-fruits', 'en:fresh-vegetables', 'en:meats', 'en:fishes', 'en:eggs', 'en:legumes', 'en:waters', 'en:rices', 'en:pastas', 'en:olive-oils'],
  },
  vegano: {
    contains: ['latte', 'lattosio', 'siero', 'panna', 'yogurt', 'formaggio', 'ricotta', 'mozzarella', 'parmigiano', 'grana padano', 'burro', 'caseina', 'caseinat',
      'uovo', 'uova', 'albume', 'tuorlo', 'lisozima', 'miele', 'pappa reale', "cera d'api", 'carne', 'manzo', 'suino', 'maiale', 'pollo', 'tacchino',
      'prosciutto', 'pancetta', 'salame', 'strutto', 'lardo', 'grasso animale', 'gelatina animale', 'gelatina', 'collagene', 'pesce', 'tonno',
      'acciugh', 'alici', 'gamber', 'molluschi', 'crostacei', 'olio di pesce', 'cocciniglia', 'carminio', 'e120', 'gommalacca', 'e904', 'lanolina',
      'milk', 'egg', 'honey', 'gelatin', 'meat', 'fish', 'butter', 'cheese', 'cream', 'whey', 'beef', 'pork', 'chicken', 'bacon', 'lard',
      'lait', 'oeuf', 'œuf', 'miel', 'gélatine', 'viande', 'poisson', 'beurre', 'fromage', 'leche', 'huevo', 'gelatina', 'carne', 'pescado', 'mantequilla', 'queso',
      'milch', 'ei,', 'eier', 'eigelb', 'honig', 'fleisch', 'fisch', 'käse', 'sahne', 'molke'],
    low: [],
    ambiguous: ['aromi', 'digliceridi', 'e471', 'vitamina d3', 'l-cisteina', 'e920', 'zucchero di canna raffinato'],
    traces: /^$/, // per i vegani le tracce da contaminazione non cambiano il punteggio: le segnaliamo e basta
    natural: ['en:fresh-fruits', 'en:fresh-vegetables', 'en:legumes', 'en:waters', 'en:rices', 'en:olive-oils', 'en:nuts', 'en:cereals-and-potatoes'],
  },
};

/**
 * p = { ingredients[], traces, categories[],
 *       spiga, registro, aic, claimSG, oatsCertified,      // glutine
 *       claimLF, naturallyLF,                               // lattosio
 *       veganCert, claimVegan }                             // vegano
 */
// Livello degli zuccheri (g per 100 g, o per 100 ml se è una bevanda)
export function sugarLevel(sugars, liquid) {
  if (sugars == null || Number.isNaN(Number(sugars))) return 'X';
  const g = Number(sugars);
  if (g <= 0.5) return 'A';
  if (g <= (liquid ? 2.5 : 5)) return 'B';
  if (g <= (liquid ? 11.25 : 22.5)) return 'C';
  return 'E';
}
const fmt = (n) => String(Math.round(Number(n) * 10) / 10).replace('.', ',');

// Zuccheri: il "punteggio" è la percentuale di zucchero (g per 100 g), non un'affidabilità
function scoreSugar(p) {
  const unit = p.liquid ? 'ml' : 'g';
  if (p.sugars == null) return { score: null, level: 'X', reasons: [{ text: 'Valori nutrizionali non disponibili', delta: null }] };
  const reasons = p.sugarsEstimated
    ? [{ text: 'Zuccheri: circa 0 g, stima', delta: null }, { text: 'Tè o infuso senza zuccheri aggiunti: l\'etichetta non riporta la tabella nutrizionale (per questi prodotti non è obbligatoria)', delta: null }]
    : [{ text: `Zuccheri: ${fmt(p.sugars)} g per 100 ${unit}`, delta: null }];
  if (p.carbs != null) reasons.push({ text: `Carboidrati: ${fmt(p.carbs)} g per 100 ${unit}`, delta: null });
  if (p.fiber != null) reasons.push({ text: `Fibre: ${fmt(p.fiber)} g per 100 ${unit}`, delta: null });
  if (p.noAddedSugar) reasons.push({ text: 'Dicitura "senza zuccheri aggiunti": possono esserci zuccheri naturalmente presenti', delta: null });
  return { score: Math.round(Number(p.sugars) * 10) / 10, level: sugarLevel(p.sugars, p.liquid), reasons, sugar: true };
}

export function scoreProduct(p, mode = 'glutine') {
  if (mode === 'zuccheri') return scoreSugar(p);
  if (CULTURAL[mode]) return scoreCultural(p, mode);
  if (SPECIAL[mode]) return scoreSpecial(p, mode);
  if (ALLERGENS[mode]) return scoreAllergen(p, mode);
  const R = RULES[mode], reasons = [];
  if (!p.ingredients?.length) return { score: null, level: 'X', reasons: [{ text: 'Lista ingredienti assente', delta: null }] };
  const t = clean(p.ingredients.join(', ').toLowerCase());

  // 1. Garanzie esplicite
  if (mode === 'glutine') {
    if (p.spiga) return done(99, [{ text: 'Spiga Barrata (certificazione AIC)', delta: 99 }]);
    if (p.registro) return done(97, [{ text: 'Nel Registro nazionale del Ministero della Salute', delta: 97 }]);
    if (p.spigaCommunity) return done(97, [{ text: 'Spiga Barrata (segnalata dalla community): due persone l\'hanno vista sulla confezione', delta: 97 }, { text: 'Non è la verifica di AIC: controlla il simbolo sulla confezione', delta: null }]);
    if (p.aic) return done(94, [{ text: 'Nel Prontuario AIC', delta: 94 }]);
    if (p.claimSG) return done(92, [{ text: 'Dicitura "senza glutine" in etichetta', delta: 92 }]);
  } else if (mode === 'lattosio') {
    const milk = scoreAllergen(p, 'latte').level === 'E';
    const allergyNote = milk ? [{ text: 'Contiene comunque proteine del latte: non adatto a chi è allergico al latte', delta: null }] : [];
    // Marchio di certificazione "senza lattosio" (es. LFree): controlli di laboratorio sul lattosio residuo
    if ((p.labels || []).some((l) => /lfree|l-free|aili/i.test(l))) return done(98, [{ text: 'Marchio di certificazione senza lattosio in etichetta', delta: 98 }, ...allergyNote]);
    if (p.claimLF) return done(96, [{ text: 'Dicitura "senza lattosio" in etichetta (sotto 0,1 g per 100 g)', delta: 96 }, ...allergyNote]);
    // Formaggi DOP a lunga stagionatura: il lattosio sparisce con la stagionatura (lo dichiarano i Consorzi di tutela)
    const nm = `${p.name || ''} ${(p.categories || []).join(' ')}`.toLowerCase();
    const aged = /parmigiano[ -]reggiano|grana[ -]padano|pecorino[ -]romano/.test(nm);
    const onlyCheese = (p.ingredients || []).every((x) => /latte|sale|caglio|lisozima|uovo|conservante|parmigiano|grana|pecorino|formaggio/i.test(x));
    if (aged && onlyCheese && !/grattugiat.*mix|preparato|snack|crema|salsa/.test(nm))
      return done(90, [{ text: 'Formaggio DOP stagionato (Parmigiano Reggiano, Grana Padano o Pecorino Romano): naturalmente privo di lattosio', delta: 90 }, ...allergyNote]);
    if (p.naturallyLF) return done(90, [{ text: 'Dicitura "naturalmente privo di lattosio"', delta: 90 }, ...allergyNote]);
    if (p.claimMilkFree && !milk) return done(94, [{ text: 'Dichiarato senza latte: quindi anche senza lattosio', delta: 94 }]);
    // Lattosio indicato in tabella nutrizionale: la soglia di legge del "senza lattosio" è 0,1 g per 100 g
    if (p.lactose100 != null && !Number.isNaN(Number(p.lactose100))) {
      const g = Number(p.lactose100);
      if (g < 0.1) return done(93, [{ text: `Lattosio in tabella: ${String(Math.round(g * 100) / 100).replace('.', ',')} g per 100 g, sotto la soglia di 0,1 g`, delta: 93 }, ...allergyNote]);
      if (g <= 1) return done(45, [{ text: `Lattosio in tabella: ${String(Math.round(g * 100) / 100).replace('.', ',')} g per 100 g, sopra la soglia di 0,1 g del "senza lattosio"`, delta: -55 }, { text: 'Poco lattosio: dipende da quanto ne tolleri', delta: null }]);
      return done(5, [{ text: `Lattosio in tabella: ${fmt(g)} g per 100 g`, delta: -95 }]);
    }
  }
  if (mode === 'vegano') {
    if (p.veganCert) return done(98, [{ text: 'Marchio di certificazione vegan', delta: 98 }]);
    if (p.claimVegan) return done(90, [{ text: 'Dichiarato vegano dal produttore', delta: 90 }]);
  }

  // 2. Ingredienti che lo contengono
  const hit = R.contains.find((w) => t.includes(w));
  if (hit) return done(0, [{ text: `Contiene "${hit}"`, delta: -100 }]);
  if (mode === 'glutine' && t.includes('avena') && !p.oatsCertified)
    return done(15, [{ text: 'Avena non certificata senza glutine', delta: -85 }]);

  // 3. Nessuna garanzia: stima dagli ingredienti
  const NONE = { glutine: 'Nessun ingrediente con glutine', lattosio: 'Nessun ingrediente con lattosio', vegano: 'Nessun ingrediente di origine animale' };
  let s = 75; reasons.push({ text: NONE[mode], delta: 75 });
  if (p.categories?.some((c) => R.natural.includes(c))) { s += 8; reasons.push({ text: 'Alimento naturalmente privo', delta: 8 }); }
  if (p.ingredients.length <= 3) { s += 5; reasons.push({ text: 'Pochi ingredienti semplici', delta: 5 }); }
  R.low.forEach((w) => { if (t.includes(w)) { s -= 30; reasons.push({ text: `Derivato del latte con poco lattosio: ${w}`, delta: -30 }); } });
  R.ambiguous.forEach((w) => { if (t.includes(w)) { s -= 10; reasons.push({ text: `Ingrediente ambiguo: ${w}`, delta: -10 }); } });
  if (mode === 'vegano' && p.traces && /latte|milk|uov|egg|pesce|fish|crostacei|molluschi/i.test(p.traces))
    reasons.push({ text: 'Possibili tracce di latte, uova o pesce da contaminazione', delta: null });
  if (p.traces && R.traces.test(p.traces)) {
    if (mode === 'lattosio') {
      // Intolleranza: dipende dalla quantità, le tracce da contaminazione sono minime (diverso dall'allergia)
      const d = Math.min(s, 62) - s; s += d;
      reasons.push({ text: 'Avviso "può contenere tracce di latte": quantità minime, di solito tollerate da chi è intollerante', delta: d });
    } else {
      const d = Math.min(s, 25) - s; s += d; reasons.push({ text: 'Avviso "può contenere tracce"', delta: d });
    }
  }
  if (s > 84) { reasons.push({ text: 'Tetto senza dichiarazione del produttore', delta: 84 - s }); s = 84; }
  reasons.push({ text: 'Nessuna dichiarazione del produttore', delta: null });
  return done(s, reasons);

  function done(score, rs) { score = Math.max(0, score); return { score, level: levelOf(score), reasons: rs.length ? rs : reasons }; }
}


// ---- Profili religiosi e culturali (sotto "Altri profili +") ----
// Valutati sugli ingredienti dichiarati: halal e kosher richiedono una certificazione che solo l'ente può dare.
const PORK = ['maiale', 'suino', 'suina', 'prosciutto', 'pancetta', 'guanciale', 'lardo', 'strutto', 'salame', 'mortadella', 'speck', 'coppa', 'cotechino', 'zampone', 'ciccioli', 'porchetta',
  'pork', 'ham', 'bacon', 'lard', 'porc', 'jambon', 'lardon', 'cerdo', 'jamón', 'manteca de cerdo', 'schwein', 'schinken', 'speck'];
const ALCOHOL = ['alcol', 'alcool', 'etanolo', 'vino', 'birra', 'liquore', 'rum', 'brandy', 'cognac', 'grappa', 'marsala', 'whisky', 'vodka', 'limoncello',
  'alcohol', 'ethanol', 'wine', 'beer', 'liqueur', 'vin', 'bière', 'cerveza', 'licor', 'wein', 'bier', 'likör'];
const MEAT_FISH = ['carne', 'manzo', 'bovino', 'vitello', 'pollo', 'tacchino', 'agnello', 'coniglio', 'cavallo', 'brodo di carne', 'estratto di carne', 'pesce', 'tonno', 'salmone', 'acciugh', 'alici', 'gamber', 'crostacei', 'molluschi', 'cozz', 'vongol', 'calamar', 'polpo',
  'gelatina animale', 'gelatina', 'colla di pesce', 'caglio animale', 'cocciniglia', 'carminio', 'e120', 'e441', 'olio di pesce',
  'meat', 'beef', 'chicken', 'turkey', 'lamb', 'fish', 'tuna', 'salmon', 'anchov', 'shrimp', 'gelatin', 'rennet', 'viande', 'boeuf', 'poulet', 'poisson', 'gélatine', 'carne de', 'pollo', 'pescado', 'fleisch', 'huhn', 'fisch'];
const SHELLFISH = ['gamber', 'scamp', 'aragost', 'granchi', 'crostacei', 'astice', 'molluschi', 'cozz', 'vongol', 'calamar', 'polpo', 'seppi', 'ostric', 'shrimp', 'prawn', 'crab', 'lobster', 'mussel', 'squid', 'octopus', 'oyster', 'clam'];
const AMBIG_ANIMAL = ['aromi', 'digliceridi', 'e471', 'e472', 'grassi', 'emulsionanti', 'l-cisteina', 'e920', 'glicerina', 'e422', 'stearato', 'caglio'];
const MILKWORDS = ['latte', 'panna', 'burro', 'formaggi', 'siero', 'yogurt', 'ricotta', 'mozzarella', 'milk', 'cheese', 'butter', 'cream', 'whey'];

export const CULTURAL = {
  senza_maiale: { label: 'Senza maiale' },
  senza_alcol:  { label: 'Senza alcol' },
  vegetariano:  { label: 'Vegetariano' },
  halal:        { label: 'Halal' },
  kosher:       { label: 'Kosher' },
};
TEXTS.senza_maiale = { A: ['Senza maiale', 'Certificato halal o kosher.'], B: ['Senza maiale', 'Dichiarato dal produttore.'], C: ['Probabile', 'Nessun ingrediente di maiale tra quelli dichiarati.'], D: ['Attenzione', 'Ingredienti che possono essere di origine suina (es. gelatina, mono- e digliceridi).'], E: ['Contiene maiale', 'Da evitare.'], X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'] };
TEXTS.senza_alcol = { A: ['Senza alcol', 'Certificato halal.'], B: ['Senza alcol', 'Dichiarato analcolico dal produttore.'], C: ['Probabile', "Nessun ingrediente alcolico tra quelli dichiarati. Gli aromi possono contenere tracce d'alcol come solvente."], D: ['Attenzione', 'Contiene aromi o estratti che possono essere in soluzione alcolica.'], E: ['Contiene alcol', 'Da evitare.'], X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'] };
TEXTS.vegetariano = { A: ['Vegetariano', 'Certificato vegetariano o vegano.'], B: ['Vegetariano', 'Dichiarato vegetariano dal produttore.'], C: ['Probabile', 'Nessun ingrediente di carne o pesce tra quelli dichiarati.'], D: ['Attenzione', 'Ingredienti che possono essere di origine animale (es. gelatina, caglio, E471).'], E: ['Non vegetariano', 'Contiene carne, pesce o derivati della macellazione.'], X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'] };
TEXTS.halal = { A: ['Certificato halal', 'Marchio di certificazione halal in etichetta.'], B: ['Halal', 'Dichiarato halal.'], C: ['Da verificare', 'Niente maiale né alcol tra gli ingredienti. Per carne e derivati serve la certificazione halal.'], D: ['Attenzione', 'Ingredienti di origine incerta (gelatina, E471, aromi) o carne senza certificazione.'], E: ['Non halal', 'Contiene maiale o alcol.'], X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'] };
TEXTS.kosher = { A: ['Certificato kosher', 'Marchio di certificazione kosher in etichetta.'], B: ['Kosher', 'Dichiarato kosher.'], C: ['Da verificare', "Niente maiale, crostacei o molluschi tra gli ingredienti. Solo un'autorità rabbinica può certificarlo."], D: ['Attenzione', 'Carne e latte insieme, o ingredienti di origine incerta.'], E: ['Non kosher', 'Contiene maiale, crostacei o molluschi.'], X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'] };
for (const [k, v] of Object.entries(CULTURAL)) MODES[k] = v.label;

const hasLabel = (p, ...tags) => (p.labels || []).some((l) => tags.includes(l));
function scoreCultural(p, key) {
  if (!p.ingredients?.length) return { score: null, level: 'X', reasons: [{ text: 'Lista ingredienti assente', delta: null }] };
  const raw = p.ingredients.join(', ').toLowerCase();
  const t = clean(raw).replace(/burro di cacao|latte di cocco|aceto di vino|vinaigrette/g, ' ');
  // parole intere; le radici (gamber, acciugh, cozz…) valgono anche come inizio di parola
  const STEMS = ['acciugh', 'gamber', 'cozz', 'vongol', 'calamar', 'anchov', 'scamp', 'aragost', 'granchi', 'seppi', 'ostric', 'formaggi', 'digliceridi', 'stearato'];
  const find = (list) => list.find((w) => new RegExp(`(^|[^a-zà-ÿ])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${STEMS.includes(w) ? '' : '(?![a-zà-ÿ])'}`, 'i').test(t));
  const r = (score, text, extra = []) => ({ score, level: levelOf(score), reasons: [{ text, delta: score >= 60 ? score : score - 100 }, ...extra] });
  const halal = hasLabel(p, 'en:halal'), kosher = hasLabel(p, 'en:kosher');
  const pork = find(PORK), alc = find(ALCOHOL), meat = find(MEAT_FISH), amb = find(AMBIG_ANIMAL);
  if (key === 'senza_maiale') {
    if (pork) return r(0, `Contiene "${pork}"`);
    if (halal || kosher) return r(97, halal ? 'Certificato halal' : 'Certificato kosher');
    if (amb || t.includes('gelatina')) return r(45, `Ingrediente di origine incerta: ${amb || 'gelatina'}`);
    return r(80, 'Nessun ingrediente di maiale', [{ text: 'Nessuna dichiarazione del produttore', delta: null }]);
  }
  if (key === 'senza_alcol') {
    if (alc) return r(0, `Contiene "${alc}"`);
    if (halal) return r(96, 'Certificato halal');
    if (t.includes('aromi') || t.includes('estratto')) return r(55, 'Aromi o estratti: possono contenere alcol come solvente');
    return r(80, 'Nessun ingrediente alcolico');
  }
  if (key === 'vegetariano') {
    if (meat) return r(0, `Contiene "${meat}"`);
    if (p.veganCert || hasLabel(p, 'en:vegetarian', 'en:eu-vegetarian-union-vegetarian', 'en:v-label-vegetarian')) return r(97, 'Certificato o dichiarato vegetariano');
    if (p.claimVegan) return r(92, 'Dichiarato vegano, quindi vegetariano');
    if (amb) return r(50, `Ingrediente di origine incerta: ${amb}`);
    return r(80, 'Nessun ingrediente di carne o pesce');
  }
  if (key === 'halal') {
    if (pork) return r(0, `Contiene "${pork}"`);
    if (alc) return r(0, `Contiene "${alc}"`);
    if (halal) return r(98, 'Certificazione halal in etichetta');
    if (meat && !find(['pesce', 'tonno', 'salmone', 'fish', 'tuna', 'salmon', 'gamber', 'shrimp'])) return r(30, `Contiene "${meat}": serve la certificazione halal`);
    if (amb || t.includes('gelatina')) return r(45, `Ingrediente di origine incerta: ${amb || 'gelatina'}`);
    return r(75, 'Niente maiale né alcol', [{ text: 'Senza certificazione halal: valutazione indicativa', delta: null }]);
  }
  if (key === 'kosher') {
    if (pork) return r(0, `Contiene "${pork}"`);
    const sh = find(SHELLFISH); if (sh) return r(0, `Contiene "${sh}"`);
    if (kosher) return r(98, 'Certificazione kosher in etichetta');
    if (meat && find(MILKWORDS)) return r(20, 'Carne e latte nello stesso prodotto');
    if (meat || amb) return r(40, `Serve la certificazione kosher (${meat || amb})`);
    return r(70, 'Niente maiale, crostacei o molluschi', [{ text: "Senza certificazione kosher: valutazione indicativa", delta: null }]);
  }
}

// ---- Profili di salute: gravidanza (18), low FODMAP (20), bambini per fascia d'età (29) ----
// Valutati sugli ingredienti dichiarati: indicazioni generali, che non sostituiscono il medico o il pediatra.
export const SPECIAL = {
  gravidanza: { label: 'Gravidanza' },
  fodmap: { label: 'Low FODMAP' },
  bimbi_6_12m: { label: 'Bimbo 6–12 mesi', child: true },
  bimbi_1_3: { label: 'Bimbo 1–3 anni', child: true },
  bimbi_4_10: { label: 'Bambino 4–10 anni', child: true },
  bimbi_11_14: { label: 'Ragazzo 11–14 anni', child: true },
};
const gen = (ok, warn, bad) => ({ A: [ok, ''], B: [ok, ''], C: [ok, 'Nessun ingrediente a rischio tra quelli dichiarati: è una valutazione indicativa.'], D: [warn, 'Contiene qualcosa da limitare o da verificare.'], E: [bad, 'Da evitare.'], X: ['Dati mancanti', 'Ingredienti non disponibili: non possiamo valutarlo.'] });
TEXTS.gravidanza = gen('Nessun rischio noto', 'Attenzione in gravidanza', 'Da evitare in gravidanza');
TEXTS.fodmap = { ...gen('Probabilmente low FODMAP', 'Da verificare', 'Alto in FODMAP'), C: ['Probabilmente low FODMAP', 'Nessun ingrediente ricco di FODMAP tra quelli dichiarati. Contano anche le porzioni.'] };
for (const k of ['bimbi_6_12m', 'bimbi_1_3', 'bimbi_4_10', 'bimbi_11_14']) TEXTS[k] = gen('Adatto', 'Con moderazione', 'Non adatto a questa età');
for (const [k, v] of Object.entries(SPECIAL)) MODES[k] = v.label;

const any = (t, words) => words.find((w) => new RegExp(`(^|[^a-zà-ÿ])${w}`, 'i').test(t));
const AZO = ['e102', 'tartrazina', 'e104', 'giallo di chinolina', 'e110', 'giallo tramonto', 'e122', 'azorubina', 'carmoisina', 'e124', 'ponceau', 'e129', 'rosso allura'];
const SWEET = ['aspartam', 'sucralos', 'acesulfam', 'saccarin', 'ciclammat', 'e95[0-5]', 'e96[1-2]'];
const CAFFEINE = ['caffè', 'caffe', 'caffeina', 'guaran', 'tè nero', 'tè verde', 'the nero', 'the verde', 'matcha', 'cola(?![a-zà-ÿ])'];
const ALCOL = ['alcol', 'alcool', 'vino', 'birra', 'liquore', 'rum', 'brandy', 'grappa', 'marsala', 'limoncello', 'vodka', 'whisky'].map((w) => (w === 'rum' ? 'rum(?![a-zà-ÿ])' : w));
const FODMAP_HIGH = ['aglio', 'cipoll', 'scalogn', 'porro(?![a-zà-ÿ])', 'inulina', 'fibra di cicoria', 'frutto-oligosaccaridi', 'fruttooligosaccaridi', 'fos(?![a-zà-ÿ])', 'galatto-oligosaccaridi', 'sciroppo di glucosio-fruttosio', 'sciroppo di fruttosio', 'fruttosio', 'miele', "sciroppo d'agave", 'agave', 'mela(?![a-zà-ÿ])', 'mele(?![a-zà-ÿ])', 'pera(?![a-zà-ÿ])', 'pere(?![a-zà-ÿ])', 'mango', 'anguria', 'ciliegi', 'prugn', 'albicocc', 'fichi', 'ceci', 'lenticchi', 'fagiol', 'piselli', 'anacard', 'pistacchi', 'funghi', 'cavolfior', 'sorbitol', 'mannitol', 'xilitol', 'maltitol', 'isomalt', 'segale', 'orzo'];

function scoreSpecial(p, key) {
  if (!p.ingredients?.length) return { score: null, level: 'X', reasons: [{ text: 'Lista ingredienti assente', delta: null }] };
  const t = clean(p.ingredients.join(', ').toLowerCase()).replace(/aceto di vino|aceto balsamico|vinaigrette|burro di cacao|latte di cocco/g, ' ');
  const name = String(p.name || '').toLowerCase();
  const r = (score, text, extra = []) => ({ score, level: levelOf(score), reasons: [{ text, delta: score >= 60 ? score : score - 100 }, ...extra] });
  const energy = (p.categories || []).some((c) => /energy-drinks/.test(c)) || /energy drink|energetic/.test(name);
  const alc = any(t, ALCOL) || (p.categories || []).some((c) => /alcoholic-beverages|wines|beers/.test(c));
  const salt = Number(p.salt ?? NaN), sug = Number(p.sugars ?? NaN);

  if (key === 'gravidanza') {
    if (alc) return r(0, 'Contiene alcol: in gravidanza va evitato del tutto');
    if (/latte crudo|formaggio a latte crudo/.test(t)) return r(5, 'Latte crudo: rischio Listeria', [{ text: 'Meglio formaggi a latte pastorizzato o cotti', delta: null }]);
    const crudo = any(t, ['prosciutto crudo', 'salame', 'bresaola', 'speck', 'coppa', 'carne cruda', 'carpaccio', 'tartare', 'salmone affumicato', 'pesce crudo', 'sushi']);
    if (crudo) return r(25, `Contiene "${crudo}": salumi crudi, carne e pesce crudi o affumicati sono sconsigliati (toxoplasma, Listeria) se non cotti`);
    const merc = any(t, ['pesce spada', 'squalo', 'palombo', 'verdesca', 'tonno rosso']);
    if (merc) return r(35, `Contiene "${merc}": pesci grandi con più mercurio, da limitare`);
    const fegato = any(t, ['fegato', 'paté', 'pâté', 'patè']);
    if (fegato) return r(35, `Contiene "${fegato}": molto ricco di vitamina A, da limitare`);
    const caf = any(t, CAFFEINE) || energy;
    if (caf) return r(55, 'Contiene caffeina: in gravidanza al massimo circa 200 mg al giorno in totale (EFSA)');
    if (any(t, ['liquirizia', 'glicirrizina'])) return r(55, 'Contiene liquirizia: meglio limitarla in gravidanza');
    return r(75, 'Nessun ingrediente sconsigliato in gravidanza', [{ text: 'Segui sempre le indicazioni del tuo medico o ostetrica', delta: null }]);
  }

  if (key === 'fodmap') {
    if (/senza lattosio|delattosat/.test(t) === false && any(t, ['latte', 'lattosio', 'panna', 'ricotta', 'yogurt']) && !p.claimLF) return r(20, 'Contiene latte o lattosio (FODMAP)');
    const f = any(t, FODMAP_HIGH);
    if (f && !(f === 'orzo' && p.claimSG) && !((f === 'segale') && p.claimSG)) return r(10, `Contiene "${f}": ricco di FODMAP`, [{ text: 'Le soglie dipendono dalla porzione (riferimento: Monash University)', delta: null }]);
    if (!p.claimSG && any(t, ['frumento', 'grano', 'farro', 'kamut'])) return r(30, 'Contiene frumento (fruttani): in piccole porzioni a volte tollerato');
    if (any(t, ['aromi naturali', 'verdure', 'spezie'])) return r(55, 'Aromi o verdure non specificati: potrebbero contenere aglio o cipolla');
    return r(72, 'Nessun ingrediente ricco di FODMAP');
  }

  // Bambini per fascia d'età (29)
  const azo = any(t, AZO), sweet = any(t, SWEET), caf = any(t, CAFFEINE), honey = any(t, ['miele']);
  const added = any(t, ['zucchero', 'sciroppo di glucosio', 'sciroppo di fruttosio', 'destrosio', 'saccarosio']);
  const choke = any(t, ['noci intere', 'nocciole intere', 'arachidi intere', 'mandorle intere', 'caramelle dure', 'gomma da masticare', 'chewing gum', 'popcorn', 'pop corn']);
  if (alc) return r(0, 'Contiene alcol');
  if (key === 'bimbi_6_12m') {
    if (honey) return r(0, 'Contiene miele: vietato sotto i 12 mesi (rischio botulismo infantile)');
    if (caf || energy) return r(0, 'Contiene caffeina');
    if (sweet) return r(10, `Contiene edulcoranti (${sweet}): non adatti sotto i 3 anni`);
    if (choke) return r(15, `"${choke}": rischio di soffocamento`);
    if (azo) return r(30, `Colorante "${azo}": in UE va segnalato perché può influire su attività e attenzione dei bambini`);
    if (added) return r(35, `Zuccheri aggiunti (${added}): sotto l'anno sono sconsigliati`);
    if (any(t, ['sale(?![a-zà-ÿ])']) || salt > 0.1) return r(40, 'Sale aggiunto: sotto l\'anno va evitato');
    return r(75, 'Nessun ingrediente sconsigliato per questa età', [{ text: 'Chiedi sempre al pediatra per lo svezzamento', delta: null }]);
  }
  if (key === 'bimbi_1_3') {
    if (caf || energy) return r(0, 'Contiene caffeina');
    if (sweet) return r(15, `Contiene edulcoranti (${sweet}): non adatti sotto i 3 anni`);
    if (choke) return r(20, `"${choke}": rischio di soffocamento sotto i 4 anni (taglia o evita)`);
    if (azo) return r(30, `Colorante "${azo}": in UE va segnalato perché può influire su attività e attenzione dei bambini`);
    if (salt > 1.5) return r(40, 'Molto sale: da limitare nei più piccoli');
    if (sug > 22.5) return r(45, 'Molti zuccheri: da limitare');
    if (added) return r(62, `Zuccheri aggiunti (${added}): con moderazione`);
    return r(78, 'Nessun ingrediente sconsigliato per questa età');
  }
  if (key === 'bimbi_4_10') {
    if (energy) return r(0, 'Bevanda energetica: non adatta ai bambini');
    if (caf) return r(30, 'Contiene caffeina: meglio evitarla nei bambini');
    if (azo) return r(35, `Colorante "${azo}": in UE va segnalato perché può influire su attività e attenzione dei bambini`);
    if (sweet) return r(55, `Edulcoranti (${sweet}): con moderazione`);
    if (sug > 22.5 || salt > 1.5) return r(50, sug > 22.5 ? 'Molti zuccheri: da limitare' : 'Molto sale: da limitare');
    return r(80, 'Nessun ingrediente sconsigliato per questa età');
  }
  if (key === 'bimbi_11_14') {
    if (energy) return r(20, 'Bevanda energetica: "non raccomandata ai bambini" per legge UE (molta caffeina)');
    if (azo) return r(55, `Colorante "${azo}": può influire su attività e attenzione`);
    if (sug > 22.5) return r(58, 'Molti zuccheri: da limitare');
    return r(82, 'Nessun ingrediente sconsigliato per questa età');
  }
}

// Ingredienti da evitare scelti dall'utente (nichel, sorbitolo, fruttosio…): parole cercate negli ingredienti
export function checkCustom(p, words = []) {
  const t = (p.ingredients || []).join(', ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return words.filter((w) => w.trim().length > 1 && t.includes(w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()));
}
