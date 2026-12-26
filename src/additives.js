// Additivi più comuni con un livello di attenzione SEMPLIFICATO (punto 4).
// Il livello riassume le valutazioni pubbliche dell'EFSA (Autorità europea per la sicurezza alimentare) e gli obblighi
// di etichetta UE: NON è un parere medico. Tutti gli additivi autorizzati sono considerati sicuri entro le dosi ammesse.
//   alto      = l'EFSA ha espresso preoccupazioni o l'UE impone avvertenze/divieti
//   moderato  = dose giornaliera ammissibile bassa, dubbi aperti o reazioni in persone sensibili
//   limitato  = sicuro alle dosi d'uso, qualche limite per consumi molto alti
//   nessuno   = nessun problema noto alle dosi d'uso
const A = (name, risk, note) => ({ name, risk, note });

export const ADDITIVES = {
  e100: A('Curcumina', 'nessuno'), e101: A('Riboflavina', 'nessuno'), e120: A('Carminio (cocciniglia)', 'limitato', 'Di origine animale; raramente allergizzante.'),
  e102: A('Tartrazina', 'moderato', 'Colorante azoico: in UE l\'etichetta deve avvertire che può influire su attività e attenzione dei bambini.'),
  e104: A('Giallo di chinolina', 'moderato', 'Colorante: in UE l\'etichetta deve avvertire che può influire su attività e attenzione dei bambini.'),
  e110: A('Giallo tramonto FCF', 'moderato', 'Colorante azoico: in UE l\'etichetta deve avvertire che può influire su attività e attenzione dei bambini.'),
  e122: A('Azorubina', 'moderato', 'Colorante azoico: in UE l\'etichetta deve avvertire che può influire su attività e attenzione dei bambini.'),
  e124: A('Ponceau 4R', 'moderato', 'Colorante azoico: in UE l\'etichetta deve avvertire che può influire su attività e attenzione dei bambini.'),
  e129: A('Rosso allura', 'moderato', 'Colorante azoico: in UE l\'etichetta deve avvertire che può influire su attività e attenzione dei bambini.'),
  e131: A('Blu patentato V', 'limitato'), e133: A('Blu brillante FCF', 'limitato'), e140: A('Clorofille', 'nessuno'), e141: A('Clorofille rameiche', 'nessuno'),
  e150a: A('Caramello semplice', 'nessuno'), e150c: A('Caramello ammoniacale', 'limitato'), e150d: A('Caramello solfito-ammoniacale', 'limitato', 'Può contenere piccole quantità di 4-MEI.'),
  e160a: A('Caroteni', 'nessuno'), e160b: A('Annatto', 'limitato'), e160c: A('Estratto di paprica', 'nessuno'), e162: A('Rosso di barbabietola', 'nessuno'), e163: A('Antociani', 'nessuno'),
  e170: A('Carbonato di calcio', 'nessuno'),
  e171: A('Biossido di titanio', 'alto', 'L\'EFSA nel 2021 non lo considera più sicuro come additivo alimentare: vietato negli alimenti UE dal 2022.'),
  e200: A('Acido sorbico', 'nessuno'), e202: A('Sorbato di potassio', 'nessuno'),
  e210: A('Acido benzoico', 'limitato'), e211: A('Benzoato di sodio', 'limitato', 'Insieme alla vitamina C può formare tracce di benzene.'),
  e220: A('Anidride solforosa', 'moderato', 'Solfiti: possono dare reazioni nelle persone sensibili, specie asmatiche. Allergene da dichiarare.'),
  e221: A('Solfito di sodio', 'moderato', 'Solfiti: possono dare reazioni nelle persone sensibili.'), e222: A('Bisolfito di sodio', 'moderato', 'Solfiti: possono dare reazioni nelle persone sensibili.'),
  e223: A('Metabisolfito di sodio', 'moderato', 'Solfiti: possono dare reazioni nelle persone sensibili.'), e224: A('Metabisolfito di potassio', 'moderato', 'Solfiti: possono dare reazioni nelle persone sensibili.'),
  e228: A('Bisolfito di potassio', 'moderato', 'Solfiti: possono dare reazioni nelle persone sensibili.'),
  e249: A('Nitrito di potassio', 'alto', 'Nella carne può formare nitrosammine: l\'EFSA nel 2023 ha segnalato una possibile preoccupazione per la salute.'),
  e250: A('Nitrito di sodio', 'alto', 'Nella carne può formare nitrosammine: l\'EFSA nel 2023 ha segnalato una possibile preoccupazione per la salute.'),
  e251: A('Nitrato di sodio', 'alto', 'Si trasforma in nitrito: l\'EFSA nel 2023 ha segnalato una possibile preoccupazione per la salute.'),
  e252: A('Nitrato di potassio', 'alto', 'Si trasforma in nitrito: l\'EFSA nel 2023 ha segnalato una possibile preoccupazione per la salute.'),
  e260: A('Acido acetico', 'nessuno'), e270: A('Acido lattico', 'nessuno'), e290: A('Anidride carbonica', 'nessuno'),
  e296: A('Acido malico', 'nessuno'), e300: A('Acido ascorbico (vitamina C)', 'nessuno'), e301: A('Ascorbato di sodio', 'nessuno'),
  e306: A('Tocoferoli (vitamina E)', 'nessuno'), e307: A('Alfa-tocoferolo', 'nessuno'),
  e320: A('BHA (butilidrossianisolo)', 'moderato', 'Classificato dalla IARC come possibile cancerogeno (gruppo 2B); ammesso in UE con limiti.'),
  e321: A('BHT (butilidrossitoluene)', 'limitato'),
  e322: A('Lecitine', 'nessuno'), e325: A('Lattato di sodio', 'nessuno'), e330: A('Acido citrico', 'nessuno'), e331: A('Citrati di sodio', 'nessuno'), e332: A('Citrati di potassio', 'nessuno'), e333: A('Citrati di calcio', 'nessuno'),
  e334: A('Acido tartarico', 'nessuno'),
  e338: A('Acido fosforico', 'limitato', 'Fosfati: l\'EFSA (2019) ha fissato una dose massima di gruppo; con molti cibi processati si può superare.'),
  e339: A('Fosfati di sodio', 'limitato', 'Fosfati: attenzione a consumi elevati.'), e340: A('Fosfati di potassio', 'limitato', 'Fosfati: attenzione a consumi elevati.'),
  e341: A('Fosfati di calcio', 'limitato', 'Fosfati: attenzione a consumi elevati.'),
  e400: A('Acido alginico', 'nessuno'), e401: A('Alginato di sodio', 'nessuno'), e406: A('Agar-agar', 'nessuno'),
  e407: A('Carragenina', 'limitato', 'L\'EFSA (2018) ha chiesto altri studi; sconsigliata negli alimenti per lattanti.'),
  e410: A('Farina di semi di carrube', 'nessuno'), e412: A('Gomma di guar', 'nessuno'), e414: A('Gomma arabica', 'nessuno'), e415: A('Gomma di xantano', 'nessuno'),
  e418: A('Gomma di gellano', 'nessuno'), e420: A('Sorbitolo', 'limitato', 'In grandi quantità può avere effetto lassativo.'), e421: A('Mannitolo', 'limitato', 'In grandi quantità può avere effetto lassativo.'),
  e422: A('Glicerolo', 'nessuno'),
  e433: A('Polisorbato 80', 'limitato', 'Emulsionante: alcuni studi sugli animali indicano effetti sul microbiota intestinale.'),
  e440: A('Pectine', 'nessuno'),
  e450: A('Difosfati', 'limitato', 'Fosfati: attenzione a consumi elevati.'), e451: A('Trifosfati', 'limitato', 'Fosfati: attenzione a consumi elevati.'), e452: A('Polifosfati', 'limitato', 'Fosfati: attenzione a consumi elevati.'),
  e460: A('Cellulosa', 'nessuno'), e461: A('Metilcellulosa', 'nessuno'), e464: A('Idrossipropilmetilcellulosa', 'nessuno'),
  e466: A('Carbossimetilcellulosa', 'limitato', 'Emulsionante: alcuni studi sugli animali indicano effetti sul microbiota intestinale.'),
  e471: A('Mono- e digliceridi degli acidi grassi', 'nessuno', 'Possono essere di origine animale.'), e472e: A('Esteri dell\'acido diacetiltartarico', 'nessuno'),
  e475: A('Esteri poliglicerici', 'nessuno'), e476: A('Poliricinoleato di poliglicerolo', 'nessuno'), e481: A('Stearoil-2-lattilato di sodio', 'nessuno'), e491: A('Monostearato di sorbitano', 'nessuno'),
  e500: A('Carbonati di sodio (bicarbonato)', 'nessuno'), e501: A('Carbonati di potassio', 'nessuno'), e503: A('Carbonati di ammonio', 'nessuno'), e504: A('Carbonati di magnesio', 'nessuno'),
  e508: A('Cloruro di potassio', 'nessuno'), e509: A('Cloruro di calcio', 'nessuno'), e516: A('Solfato di calcio', 'nessuno'), e551: A('Biossido di silicio', 'nessuno'),
  e575: A('Glucono-delta-lattone', 'nessuno'),
  e621: A('Glutammato monosodico', 'limitato', 'L\'EFSA (2017) ha fissato una dose giornaliera che con alcune diete si può superare.'),
  e627: A('Guanilato disodico', 'limitato'), e631: A('Inosinato disodico', 'limitato'), e635: A('Ribonucleotidi di sodio', 'limitato'),
  e900: A('Dimetilpolisilossano', 'limitato'), e901: A('Cera d\'api', 'nessuno'), e903: A('Cera carnauba', 'nessuno'), e904: A('Gommalacca', 'nessuno'),
  e920: A('L-cisteina', 'nessuno', 'Può essere di origine animale.'), e941: A('Azoto', 'nessuno'), e948: A('Ossigeno', 'nessuno'),
  e950: A('Acesulfame K', 'limitato', 'Edulcorante.'),
  e951: A('Aspartame', 'moderato', 'Edulcorante: la IARC (2023) lo ha classificato come possibile cancerogeno (2B); l\'EFSA conferma la dose giornaliera di 40 mg/kg. Contiene fenilalanina.'),
  e952: A('Ciclammati', 'limitato', 'Edulcorante.'), e953: A('Isomalto', 'limitato', 'In grandi quantità può avere effetto lassativo.'), e954: A('Saccarina', 'limitato', 'Edulcorante.'),
  e955: A('Sucralosio', 'limitato', 'Edulcorante: non va scaldato ad alte temperature.'), e960: A('Glicosidi steviolici (stevia)', 'nessuno', 'Edulcorante.'),
  e961: A('Neotame', 'limitato', 'Edulcorante.'), e962: A('Sale di aspartame-acesulfame', 'moderato', 'Edulcorante: contiene aspartame.'),
  e965: A('Maltitolo', 'limitato', 'In grandi quantità può avere effetto lassativo.'), e966: A('Lactitolo', 'limitato', 'In grandi quantità può avere effetto lassativo.'),
  e967: A('Xilitolo', 'limitato', 'In grandi quantità può avere effetto lassativo. Tossico per i cani.'), e968: A('Eritritolo', 'limitato'),
  e1404: A('Amido ossidato', 'nessuno'), e1412: A('Fosfato di diamido', 'nessuno'), e1414: A('Fosfato di diamido acetilato', 'nessuno'), e1420: A('Amido acetilato', 'nessuno'),
  e1422: A('Adipato di diamido acetilato', 'nessuno'), e1442: A('Fosfato di diamido idrossipropilato', 'nessuno'), e1450: A('Ottenilsuccinato di amido sodico', 'nessuno'),
  e1520: A('Glicole propilenico', 'limitato'),
};

export const RISK = {
  alto: { label: 'Attenzione alta', color: '#d7263d', points: 60 },
  moderato: { label: 'Attenzione moderata', color: '#ef7d22', points: 30 },
  limitato: { label: 'Attenzione limitata', color: '#d9a900', points: 10 },
  nessuno: { label: 'Nessun rischio noto', color: '#0b7a4b', points: 0 },
};

// "en:e322i" → "e322"; "en:e150d" resta "e150d"
export function additiveInfo(tag) {
  const code = String(tag).replace(/^[a-z]{2}:/, '').toLowerCase();
  const base = ADDITIVES[code] ? code : ADDITIVES[code.replace(/[ivx]+$/, '')] ? code.replace(/[ivx]+$/, '') : code.replace(/[a-z]+$/, '');
  const a = ADDITIVES[code] || ADDITIVES[base];
  return { code: code.toUpperCase(), ...(a || { name: 'Additivo', risk: 'nessuno', unknown: true }) };
}

export const SWEETENERS = ['e950', 'e951', 'e952', 'e954', 'e955', 'e960', 'e961', 'e962', 'e965', 'e966', 'e967', 'e968', 'e953', 'e420', 'e421'];
export const NITRITES = ['e249', 'e250', 'e251', 'e252'];

// F092: funzione tecnologica dalla numerazione UE degli additivi (classificazione del Reg. CE 1333/2008, indicativa per gruppi)
export function funzioneAdditivo(code) {
  const n = parseInt(String(code).replace(/\D/g, ''), 10);
  if (!n) return '';
  if (n < 200) return 'Colorante';
  if (n < 300) return 'Conservante';
  if (n < 400) return 'Antiossidante o correttore di acidità';
  if (n < 500) return 'Addensante, gelificante, emulsionante o stabilizzante';
  if (n < 600) return 'Correttore di acidità o antiagglomerante';
  if (n < 700) return 'Esaltatore di sapidità';
  if (n >= 950 && n < 970) return 'Edulcorante';
  if (n >= 900 && n < 910) return 'Agente di rivestimento';
  if (n >= 938 && n < 950) return 'Gas d\'imballaggio o propellente';
  if (n < 1000) return 'Altro uso tecnologico';
  if (n >= 1400 && n < 1500) return 'Amido modificato (addensante)';
  return 'Altro uso tecnologico';
}

import { ADDITIVI_UE } from './additiviUE';
const sa = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Ricerca per sigla ("E330", "e 330", "330") o per nome ("acido citrico", "citrico")
export function cercaAdditivi(q) {
  const t = sa(q).trim();
  if (t.length < 2) return [];
  const sigla = t.replace(/\s+/g, '').replace(/^e?(\d{3,4}[a-z]?)$/, 'e$1');
  const base = Object.entries(ADDITIVES)
    .filter(([code, a]) => code === sigla || code.startsWith(sigla) && /^e\d/.test(sigla) || sa(a.name).includes(t))
    .slice(0, 30)
    .map(([code, a]) => ({ code: code.toUpperCase(), ...a, funzione: funzioneAdditivo(code), ...dietaUE(code) }));
  const gia = new Set(base.map((a) => a.code.toLowerCase()));
  const extra = Object.entries(ADDITIVI_UE)
    .filter(([code, u]) => !gia.has(code) && !ADDITIVES[code] && (code === sigla || code.startsWith(sigla) && /^e\d/.test(sigla) || sa(u[0]).includes(t)))
    .slice(0, Math.max(0, 30 - base.length))
    .map(([code, u]) => ({ code: code.toUpperCase(), name: u[0], risk: 'nd', funzione: funzioneAdditivo(code), verificaUE: u[1], note: u[2] }));
  return [...base, ...extra];
}
// Nota su origine animale o nome ambiguo, dall'indice UE (solo per la ricerca)
function dietaUE(code) {
  const u = ADDITIVI_UE[code];
  return u && u[1] ? { verificaUE: u[1], notaUE: u[2] } : {};
}

// Additivi scritti nel testo di un'etichetta, per sigla o per nome (per le foto, che non hanno i dati strutturati)
export function additiviNelTesto(testo) {
  const t = sa(testo);
  const out = new Set();
  for (const m of t.matchAll(/\be\s?-?(\d{3,4}[a-z]?)\b/g)) out.add(`e${m[1]}`);
  for (const [code, a] of Object.entries(ADDITIVES)) if (a.name.length >= 8 && t.includes(sa(a.name))) out.add(code);
  return [...out].map(additiveInfo);
}
