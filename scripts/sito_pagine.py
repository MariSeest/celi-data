"""
Pagine del sito celiapp.it (strategia SEO, dic 2026).
Genera docs/<pagina>/index.html con intestazione, menu e piè di pagina comuni,
e aggiorna intestazione e piè di pagina di docs/index.html (tra i segnaposto <!-- celi:... -->).
Esegui dalla cartella celi-data:  python scripts/sito_pagine.py
Testi originali: si modificano qui, poi si rilancia lo script.
"""
import json, os, re, html, datetime

SITE = 'https://celiapp.it'
OUT = 'docs'
OGGI = datetime.date.today().isoformat()
E = html.escape
LINKEDIN = ''          # es. 'https://www.linkedin.com/company/celiapp-it/' : compare nel menu e nel piè di pagina quando è compilato
SITO_FONDATRICE = ''   # es. 'https://luisamele.it' : compare nella pagina "Chi sono" quando è online

ESIGENZE = [
    ('celiachia', '🌾', 'Celiachia', 'Glutine, Registro nazionale e buoni SSN.'),
    ('intolleranza-lattosio', '🥛', 'Intolleranza al lattosio', 'Lattosio dichiarato, nascosto o naturalmente assente.'),
    ('allergie-alimentari', '🥜', 'Allergie alimentari', 'I 14 allergeni, comprese le tracce.'),
    ('alimentazione-vegana', '🌱', 'Alimentazione vegana', 'Ingredienti di origine animale, anche quelli dal nome poco chiaro.'),
    ('conteggio-carboidrati', '🩸', 'Diabete, zuccheri e carboidrati', 'Zuccheri per 100 g e conta carboidrati del pasto.'),
    ('famiglia', '👨‍👩‍👧‍👦', 'Famiglia', 'Un profilo per ognuno, una sola spesa.'),
]
SCOPRI = [
    ('scanner-alimentare', 'Scanner alimentare'),
    ('indice-affidabilita', "Indice di affidabilità"),
    ('richiami-alimentari', 'Richiami alimentari'),
    ('sicurezza-privacy', 'Sicurezza e privacy'),
    ('faq', 'Domande frequenti'),
    ('chi-sono', 'Chi sono'),
]

IG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>'
TG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M21.5 4.5 2.8 11.7c-.8.3-.8 1.4 0 1.7l4.7 1.6 1.8 5.6c.2.7 1.1.9 1.6.4l2.6-2.5 4.9 3.6c.6.4 1.4.1 1.6-.6l3.3-15.6c.2-.9-.7-1.6-1.6-1.4z"/><path d="m7.5 15 10-7.5"/></svg>'
LI = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>'


def header():
    dd = ''.join(f'<a href="/{s}/">{em} {E(n)}</a>' for s, em, n, _ in ESIGENZE)
    mob = ('<a href="/#funzioni">Funzionalità</a><a href="/scanner-alimentare/">Come funziona</a>'
           '<b>Per chi è Celì</b>' + ''.join(f'<a href="/{s}/">{em} {E(n)}</a>' for s, em, n, _ in ESIGENZE) +
           '<b>Scopri</b>' + ''.join(f'<a href="/{s}/">{E(n)}</a>' for s, n in SCOPRI) +
           '<a href="/#prezzi">Prezzi</a><b>Seguici</b><a href="https://www.instagram.com/celiapp.it/" target="_blank" rel="noopener">Instagram</a><a href="https://t.me/celiapp_it" target="_blank" rel="noopener">Community Telegram</a>' +
           (f'<a href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a>' if LINKEDIN else ''))
    li = f'<a class="soc" href="{LINKEDIN}" target="_blank" rel="noopener" aria-label="Celì su LinkedIn">{LI}</a>' if LINKEDIN else ''
    return f'''<!-- celi:header -->
<a class="skip" href="#main">Vai al contenuto</a>
<header>
  <div class="wrap">
    <a class="brand" href="/"><img src="/img/icon.png" alt="" width="36" height="36">Celì</a>
    <nav aria-label="Menu principale">
      <a class="hide-m" href="/#funzioni">Funzionalità</a>
      <details class="dd"><summary>Per chi è Celì</summary><div class="panel">{dd}</div></details>
      <a class="hide-m" href="/scanner-alimentare/">Come funziona</a>
      <a class="hide-m" href="/faq/">FAQ</a>
      <a class="hide-m" href="/chi-sono/">Chi sono</a>
      <a class="soc" href="https://www.instagram.com/celiapp.it/" target="_blank" rel="noopener" aria-label="Celì su Instagram">{IG}</a>
      <a class="soc" href="https://t.me/celiapp_it" target="_blank" rel="noopener" aria-label="Community di Celì su Telegram">{TG}</a>
      {li}
      <a class="btn" href="/#tester">Diventa tester</a>
      <details class="mmenu"><summary aria-label="Apri il menu"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><div class="panel">{mob}</div></details>
    </nav>
  </div>
</header>
<!-- /celi:header -->'''


def footer():
    es = ''.join(f'<a href="/{s}/">{E(n)}</a>' for s, _, n, _ in ESIGENZE)
    sc = ''.join(f'<a href="/{s}/">{E(n)}</a>' for s, n in SCOPRI)
    li = f' · <a href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a>' if LINKEDIN else ''
    return f'''<!-- celi:footer -->
<footer>
  <div class="wrap">
    <div class="cols">
      <div style="max-width:300px">
        <p><strong>Celì</strong> · La libertà di scegliere, la sicurezza di sapere.</p>
        <p><a href="mailto:supporto@celiapp.it">supporto@celiapp.it</a> · <a href="mailto:privacy@celiapp.it">privacy@celiapp.it</a></p>
        <p><a href="https://www.instagram.com/celiapp.it/" target="_blank" rel="noopener">Instagram @celiapp.it</a> · <a href="https://t.me/celiapp_it" target="_blank" rel="noopener">Telegram</a>{li}</p>
        <p><a href="/privacy.html">Privacy</a> · <a href="/termini.html">Termini d'uso</a></p>
      </div>
      <div><p><strong>Per chi è</strong></p><p class="links">{es}</p></div>
      <div><p><strong>Scopri</strong></p><p class="links">{sc}<a href="/locali/">Locali senza glutine</a></p></div>
    </div>
    <div style="margin-top:22px;max-width:900px">
      <p>Informazioni indicative basate sulle etichette e sui dati disponibili: non sono una garanzia né una certificazione, e non sostituiscono il parere del medico o del dietista. Controlla sempre la confezione. Celì non è affiliata né certificata dall'Associazione Italiana Celiachia.</p>
      <p>Dati prodotti: Open Food Facts (ODbL) · Locali: © contributori OpenStreetMap (ODbL) · Registro nazionale e richiami: Ministero della Salute.</p>
      <p>© 2026 Maria Luisa Mele. Nome, logo, grafica, testi e codice protetti dal diritto d'autore.</p>
    </div>
  </div>
</footer>
<!-- /celi:footer -->'''


def side(img, alt):
    return f'''<aside class="side">
  <div class="phone"><picture><source srcset="/img/{img}.webp" type="image/webp"><img src="/img/{ {'celi-scanner-alimentare':'scan','celi-indice-affidabilita':'risultato','celi-registro-nazionale':'registro'}[img] }.jpg" alt="{E(alt)}" width="780" height="1688" loading="lazy"></picture></div>
  <div class="cardcta"><h3>Prova Celì prima di tutti</h3><p>Sto cercando 40 tester: per loro Premium è gratis per sempre.</p><a class="btn" href="/#tester">Diventa tester</a></div>
</aside>'''


def related(slug):
    items = [(s, n) for s, _, n, _ in ESIGENZE] + list(SCOPRI)
    return '<section><h2>Continua a leggere</h2><p class="related">' + ''.join(
        f'<a href="/{s}/">{E(n)}</a>' for s, n in items if s != slug) + '</p></section>'


def page(slug, title, desc, h1, lead, body, img='celi-scanner-alimentare', alt='Schermata dell\'app Celì', ld_extra=None, crumb=None):
    url = f'{SITE}/{slug}/'
    crumb = crumb or h1
    ld = [{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Celì', 'item': f'{SITE}/'},
            {'@type': 'ListItem', 'position': 2, 'name': crumb, 'item': url}]
    }, {
        '@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'description': desc, 'url': url,
        'inLanguage': 'it-IT', 'dateModified': OGGI, 'isPartOf': {'@id': f'{SITE}/#website'},
        'author': {'@id': f'{SITE}/chi-sono/#persona'}
    }] + (ld_extra or [])
    scripts = ''.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld)
    return f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Celì">
<meta property="og:locale" content="it_IT">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/img/celi-anteprima-social.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#c8102e">
<link rel="icon" href="/img/icon.png">
<link rel="preload" href="/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/sito.css?v=2">
{scripts}
</head>
<body>
{header()}
<main id="main">
<div class="phero"><div class="wrap">
  <p class="crumbs"><a href="/">Celì</a> › {E(crumb)}</p>
  <h1>{E(h1)}</h1>
  <p class="lead">{lead}</p>
</div></div>
<div class="wrap art">
<div>
{body}
{related(slug)}
<p class="meta">Ultimo aggiornamento: {datetime.date.today().strftime('%d/%m/%Y')} · Testo di Maria Luisa Mele</p>
</div>
{side(img, alt)}
</div>
</main>
{footer()}
</body>
</html>
'''


def S(h, inner):
    return f'<section><h2>{h}</h2>{inner}</section>'


def faq_ld(pairs):
    return {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub(r'<[^>]+>', '', a)}} for q, a in pairs]}


def faq_html(pairs):
    return '<div class="faq">' + ''.join(f'<details><summary>{E(q)}</summary><p>{a}</p></details>' for q, a in pairs) + '</div>'


def lv(c, t):
    col = {'A': '#0b7a4b', 'B': '#2fa866', 'C': '#d9a900', 'D': '#ef7d22', 'E': '#d7263d', 'X': '#8a8f98'}[c]
    fg = '#141414' if c == 'C' else '#fff'
    return f'<span class="lv" style="background:{col};color:{fg}">{t}</span>'


CTA_TEST = '<div class="callout"><p>Celì è in fase di test e uscirà su Google Play e App Store. <a href="/#tester">Candidati come tester</a> per provarla prima di tutti.</p></div>'
AVV_SALUTE = '<div class="callout"><p>Celì legge le etichette e i dati disponibili: non fa diagnosi e non sostituisce il medico, il pediatra o il dietista. Per dubbi sulla tua alimentazione rivolgiti a loro.</p></div>'

# ---------------------------------------------------------------------------
PAGES = {}

PAGES['scanner-alimentare'] = dict(
    title='Scanner alimentare gratis per ingredienti e allergeni – Celì',
    desc="Inquadra il codice a barre e scopri ingredienti, allergeni, glutine, lattosio, zuccheri e carboidrati. Come funziona lo scanner alimentare di Celì.",
    h1='Scanner alimentare: inquadra il codice, capisci il prodotto',
    lead="Celì legge il codice a barre, recupera ingredienti e valori nutrizionali e li confronta con le esigenze che hai scelto. In un secondo sai cosa contiene un prodotto, quanto sono solide le informazioni e perché.",
    crumb='Scanner alimentare',
    body=S('Come funziona, in tre passi', '''<ol>
<li><strong>Scegli il tuo profilo.</strong> Al primo avvio indichi cosa vuoi controllare: glutine, lattosio, uno o più dei 14 allergeni, alimentazione vegana, zuccheri. Puoi cambiarlo quando vuoi.</li>
<li><strong>Inquadra il codice a barre.</strong> Funziona anche con poca luce (c'è la torcia) e con codici piccoli o curvi. Puoi anche scegliere una foto dalla galleria.</li>
<li><strong>Leggi il risultato.</strong> Per ogni esigenza vedi un indice da 0 a 100, un colore e l'elenco dei motivi che lo hanno determinato, uno per uno.</li>
</ol>''') +
    S('Cosa ti mostra la scheda del prodotto', '''<ul>
<li>L'<a href="/indice-affidabilita/">indice di affidabilità</a> per senza glutine, senza lattosio e vegano, con le fonti che lo sostengono.</li>
<li>I <a href="/allergie-alimentari/">14 allergeni</a> e gli avvisi "può contenere tracce di".</li>
<li>Zuccheri e carboidrati per 100 g, con le soglie di legge per "senza zuccheri" e "a basso contenuto di zuccheri".</li>
<li>Una valutazione nutrizionale indicativa, gli additivi presenti e il grado di lavorazione.</li>
<li>Se il prodotto è nel Registro nazionale ed è quindi erogabile con i buoni SSN per la celiachia.</li>
<li>Gli ingredienti che hai deciso di evitare tu, evidenziati in rosso.</li>
</ul>''') +
    S('Se il codice non c\'è o il prodotto manca', '''<p>Non tutti i prodotti sono nel database, e alcuni non hanno un codice leggibile. Per questi casi Celì offre tre strade:</p>
<ul>
<li><strong>Foto dell'etichetta:</strong> fotografi la lista degli ingredienti e il testo viene letto sul telefono, senza inviare la foto. Poi lo valuti con le stesse regole dello scanner.</li>
<li><strong>Cerca dalla confezione:</strong> fotografi il fronte e Celì cerca nome e marca nel catalogo.</li>
<li><strong>Aggiungi il prodotto:</strong> lo inserisci per tutti. Ogni 10 prodotti mancanti che aggiungi, dopo la verifica, ricevi un mese di Premium gratis.</li>
</ul>
<p>Per frutta, verdura, pane e formaggi al banco c'è la ricerca per nome degli alimenti sfusi.</p>''') +
    S('Da dove arrivano le informazioni', '''<p>Le schede uniscono più fonti: il database aperto <strong>Open Food Facts</strong>, il <strong>Registro nazionale degli alimenti senza glutine</strong> del Ministero della Salute e i dati verificati dalla community di Celì. Un valore inserito da un utente viene pubblicato solo quando una seconda persona inserisce lo stesso dato. Il metodo è spiegato nella pagina sull'<a href="/indice-affidabilita/">indice di affidabilità</a>.</p>
<div class="callout"><p>Le ricette dei prodotti cambiano: l'etichetta che hai in mano è sempre la fonte più aggiornata. Celì ti aiuta a leggerla, non la sostituisce.</p></div>''') + CTA_TEST,
)

PAGES['indice-affidabilita'] = dict(
    title="Come funziona l'indice di affidabilità di Celì",
    desc="Cosa significa la percentuale di Celì, da quali fonti nasce, come vengono gestiti dati mancanti e tracce, e quali sono i limiti di una valutazione automatica.",
    h1="Come funziona l'indice di affidabilità",
    lead="La percentuale che vedi dopo una scansione non è la probabilità che un prodotto ti faccia bene o male. Dice quanto le informazioni disponibili garantiscono che quel prodotto sia adatto all'esigenza che hai scelto.",
    crumb="Indice di affidabilità", img='celi-indice-affidabilita', alt="Risultato di Celì con indice di affidabilità al 97 per cento per il senza glutine",
    body=S('Cosa misura, e cosa no', '''<p>Un prodotto senza glutine certificato e uno che semplicemente non elenca ingredienti con glutine possono sembrare uguali. La differenza sta nella <strong>garanzia</strong>: nel primo caso c'è un controllo, nel secondo una deduzione. L'indice misura proprio questo: quanto è solida l'informazione su cui si basa il giudizio.</p>
<p>Per questo Celì mostra sempre, sotto la percentuale, l'elenco dei motivi con il loro peso, in positivo o in negativo.</p>''') +
    S('La scala', f'''<table>
<tr><th>Livello</th><th>Indice</th><th>Esempio per il senza glutine</th></tr>
<tr><td>{lv('A','✓✓')}</td><td>95–100</td><td>Spiga Barrata o prodotto nel Registro nazionale del Ministero della Salute.</td></tr>
<tr><td>{lv('B','✓')}</td><td>85–94</td><td>Dicitura "senza glutine" in etichetta: per legge significa meno di 20 mg/kg.</td></tr>
<tr><td>{lv('C','~')}</td><td>60–84</td><td>Nessun ingrediente con glutine, ma nessuna dichiarazione del produttore.</td></tr>
<tr><td>{lv('D','!')}</td><td>20–59</td><td>Avviso "può contenere tracce" o ingredienti di origine non chiara.</td></tr>
<tr><td>{lv('E','✕')}</td><td>0–19</td><td>Contiene un ingrediente con glutine.</td></tr>
<tr><td>{lv('X','?')}</td><td>—</td><td>Lista degli ingredienti assente: Celì non dà un numero.</td></tr>
</table>
<p>I colori hanno anche un simbolo, e nell'app c'è una modalità pensata per chi ha difficoltà a distinguere i colori.</p>''') +
    S('Come si calcola', '''<h3>1. Prima le garanzie</h3>
<p>Se esiste una garanzia esplicita (una certificazione, l'iscrizione al Registro nazionale, una dicitura di legge in etichetta) è questa a decidere il livello, perché vale più di qualunque deduzione.</p>
<h3>2. Poi gli ingredienti</h3>
<p>Senza garanzie, Celì legge la lista degli ingredienti. Se trova un ingrediente incompatibile, il prodotto scende al livello più basso. Se non ne trova, parte da una stima prudente, che può salire un po' per alimenti naturalmente privi o con pochi ingredienti semplici, e scendere per ingredienti ambigui o avvisi di tracce.</p>
<h3>3. Un tetto senza dichiarazione</h3>
<p>Senza una dichiarazione del produttore l'indice non supera mai 84, anche quando gli ingredienti sembrano perfetti. Una deduzione resta una deduzione.</p>''') +
    S('Esigenze diverse, regole diverse', '''<ul>
<li><strong>Lattosio:</strong> conta la soglia di 0,1 g per 100 g usata in Italia per il "senza lattosio", e i formaggi DOP a lunga stagionatura sono riconosciuti come naturalmente privi. Un prodotto senza lattosio può contenere comunque proteine del latte: Celì lo segnala, perché non è adatto a chi è allergico.</li>
<li><strong>Vegano:</strong> pesano le certificazioni e le dichiarazioni del produttore; ingredienti come aromi, mono- e digliceridi o vitamina D3 abbassano l'indice perché possono avere origine animale.</li>
<li><strong>Allergeni:</strong> la presenza dichiarata porta al livello più basso, le tracce a un livello di attenzione.</li>
<li><strong>Zuccheri:</strong> qui il numero non è un'affidabilità ma i grammi di zucchero per 100 g, confrontati con le soglie di legge.</li>
</ul>''') +
    S('Dati mancanti, contrastanti e aggiornamenti', '''<ul>
<li><strong>Dati mancanti:</strong> senza lista degli ingredienti Celì non inventa un punteggio e te lo dice.</li>
<li><strong>Dati contrastanti:</strong> prevale la fonte con la garanzia più forte, e la scheda mostra da dove arriva ogni informazione.</li>
<li><strong>Aggiornamenti:</strong> il catalogo e il Registro nazionale vengono controllati ogni settimana. Se un punteggio cambia, nella scheda trovi la cronologia delle variazioni.</li>
<li><strong>Prodotti della community:</strong> restano segnati "da verificare" finché non vengono controllati.</li>
<li><strong>Errori:</strong> da ogni scheda puoi segnalare un punteggio che non ti convince. Ogni segnalazione viene letta.</li>
</ul>''') +
    S('I limiti', '''<p>Una valutazione automatica dipende dalla qualità dei dati. Un'etichetta può cambiare prima che il database se ne accorga, un ingrediente può essere scritto in modo insolito, una contaminazione può non essere dichiarata. Per questo l'indice è uno strumento per orientarsi, non una certificazione: davanti a un dubbio, vale la confezione che hai in mano.</p>'''),
)

PAGES['celiachia'] = dict(
    title='App per celiaci gratis: glutine, Registro nazionale e buoni SSN – Celì',
    desc="Controlla il glutine con il codice a barre, consulta il Registro nazionale degli alimenti senza glutine, gestisci i buoni SSN e trova locali con opzioni senza glutine.",
    h1='Celiachia: meno dubbi davanti allo scaffale',
    lead="Celì è nata pensando a chi è celiaco: controlla il glutine prodotto per prodotto, tiene sotto mano il Registro nazionale e ti aiuta con i buoni SSN, in Italia e in viaggio.",
    crumb='Celiachia', img='celi-registro-nazionale', alt='Ricerca nel Registro nazionale degli alimenti senza glutine su Celì',
    body=S('Il glutine, prodotto per prodotto', '''<p>Scansiona il codice a barre e Celì ti dice se il prodotto è certificato, dichiarato senza glutine, probabilmente privo o a rischio, spiegando il perché. Riconosce la dicitura "senza glutine" (che per legge indica meno di 20 mg/kg), l'iscrizione al Registro nazionale, gli ingredienti con glutine meno evidenti e gli avvisi di tracce. L'avena è considerata adatta solo se certificata.</p>
<p>La scala completa è spiegata nella pagina sull'<a href="/indice-affidabilita/">indice di affidabilità</a>.</p>''') +
    S('Registro nazionale degli alimenti senza glutine', '''<p>Il Registro del Ministero della Salute elenca i prodotti senza glutine che si possono acquistare con i buoni del Servizio sanitario nazionale. Cambia nel corso dell'anno, con prodotti che entrano ed escono. In Celì puoi cercarlo per nome o marca, vedere le novità e ricevere un avviso se un prodotto che hai salvato non è più erogabile.</p>
<p>Ogni settimana Celì pubblica anche le <a href="/locali/">pagine dei locali</a> e le schede dei prodotti del Registro sul sito.</p>''') +
    S('Buoni celiachia SSN', '''<p>Con la sezione Buoni tieni il conto del tetto mensile e di quanto hai già speso con i prodotti erogabili. Puoi fotografare lo scontrino: le righe vengono lette sul telefono e scegli tu quelle pagate con i buoni. Le informazioni sui buoni restano sul tuo telefono.</p>''') +
    S('Fuori casa e in viaggio', '''<ul>
<li><strong>Locali:</strong> ristoranti, pizzerie e bar con opzioni senza glutine vicino a te, con le recensioni della community su contaminazione e preparazione del personale. Puoi segnalare un locale che manca.</li>
<li><strong>Schede viaggio:</strong> "Sono celiaco" in 11 lingue da mostrare al ristorante, anche senza connessione.</li>
<li><strong>Menù ed etichette in altre lingue:</strong> con Premium puoi fotografare un menù e vedere i piatti su cui fare domande.</li>
<li><strong>A cena da amici:</strong> un link con una guida semplice per chi ti ospita.</li>
</ul>''') +
    S('Appena diagnosticato?', '''<p>Nell'app c'è un percorso di sette giorni, con un promemoria al giorno, per prendere confidenza con etichette, Registro e buoni. Non sostituisce il gastroenterologo e il dietista che ti seguono, ma ti aiuta a orientarti nelle prime settimane.</p>''') + AVV_SALUTE,
)

PAGES['intolleranza-lattosio'] = dict(
    title='App per intolleranza al lattosio: controlla i prodotti con il codice a barre – Celì',
    desc="Scopri se un prodotto è senza lattosio, naturalmente privo o se contiene derivati del latte. Celì spiega soglie, diciture e differenza tra intolleranza e allergia.",
    h1='Intolleranza al lattosio: sapere cosa c\'è davvero',
    lead="Il lattosio si nasconde in molti prodotti che non sembrano latticini. Celì lo cerca per te nella lista degli ingredienti e nelle diciture, e ti dice quanto puoi fidarti del risultato.",
    crumb='Intolleranza al lattosio', img='celi-indice-affidabilita', alt='Scheda di un prodotto con indice per il senza lattosio',
    body=S('Cosa controlla Celì', '''<ul>
<li>La dicitura <strong>"senza lattosio"</strong>, che in Italia indica meno di 0,1 g di lattosio per 100 g, e i marchi di certificazione dedicati.</li>
<li>La dicitura "naturalmente privo di lattosio" e i formaggi DOP a lunga stagionatura come Parmigiano Reggiano, Grana Padano e Pecorino Romano.</li>
<li>Il lattosio indicato in tabella nutrizionale, quando c'è, confrontato con la soglia di 0,1 g.</li>
<li>Gli ingredienti che contengono lattosio (latte, siero, panna, latte in polvere e altri) anche quando sono in fondo alla lista.</li>
<li>I derivati che ne contengono poco, come il burro, segnalati come "attenzione": dipende da quanto ne tolleri.</li>
</ul>''') +
    S('Intolleranza e allergia non sono la stessa cosa', '''<p>Chi è intollerante al lattosio reagisce allo zucchero del latte, in base alla quantità. Chi è allergico al latte reagisce alle sue proteine, anche in tracce. Per questo un prodotto senza lattosio può essere adatto a un intollerante e pericoloso per un allergico. In Celì sono due profili separati: <em>Intolleranza al lattosio</em> e <em>Allergia al latte</em>, con regole diverse sulle tracce.</p>''') +
    S('Al banco e al ristorante', '''<p>Per i formaggi e gli alimenti senza codice puoi usare la ricerca degli alimenti sfusi. In viaggio, le schede in 11 lingue includono la frase per l'intolleranza al lattosio da mostrare al personale.</p>''') + AVV_SALUTE,
)

PAGES['allergie-alimentari'] = dict(
    title='Scanner allergeni: i 14 allergeni alimentari in etichetta – Celì',
    desc="Quali sono i 14 allergeni da dichiarare in etichetta e come Celì li riconosce negli ingredienti e negli avvisi di tracce. Profili per più allergie insieme.",
    h1='Allergie alimentari: i 14 allergeni, prodotto per prodotto',
    lead="In Europa 14 sostanze devono essere sempre evidenziate in etichetta. Celì le cerca negli ingredienti, anche con i loro nomi meno ovvi, e ti avvisa delle possibili tracce.",
    crumb='Allergie alimentari',
    body=S('I 14 allergeni da dichiarare', '''<p>Il Regolamento UE 1169/2011 obbliga a evidenziare nella lista degli ingredienti queste sostanze e i loro derivati:</p>
<table>
<tr><td>Cereali contenenti glutine</td><td>Crostacei</td></tr>
<tr><td>Uova</td><td>Pesce</td></tr>
<tr><td>Arachidi</td><td>Soia</td></tr>
<tr><td>Latte</td><td>Frutta a guscio</td></tr>
<tr><td>Sedano</td><td>Senape</td></tr>
<tr><td>Semi di sesamo</td><td>Anidride solforosa e solfiti</td></tr>
<tr><td>Lupini</td><td>Molluschi</td></tr>
</table>''') +
    S('Come li riconosce Celì', '''<ul>
<li>Cerca ogni allergene con i suoi nomi più comuni e con i derivati: per il latte, per esempio, anche caseina, siero, burro e molti formaggi.</li>
<li>Riconosce anche gli ingredienti scritti in inglese, francese, spagnolo e tedesco, utile per i prodotti importati.</li>
<li>Usa le informazioni sugli allergeni presenti nel database, oltre alla lista degli ingredienti.</li>
<li>Puoi attivare più allergie insieme e aggiungere ingredienti da evitare scelti da te.</li>
</ul>''') +
    S('Le tracce: cosa significa "può contenere"', '''<p>La dicitura "può contenere tracce di" è un'indicazione volontaria del produttore su una possibile contaminazione durante la produzione. Non significa che l'allergene sia presente, ma che non si può escludere. Per chi ha un'allergia è un'informazione importante: Celì la mostra sempre e porta il prodotto a un livello di attenzione.</p>''') +
    S('Un limite da conoscere', '''<p>Celì legge quello che è scritto. Una contaminazione non dichiarata, una ricetta appena cambiata o un'etichetta incompleta possono sfuggire a qualunque app. Se hai un'allergia grave, la confezione e il parere del tuo allergologo vengono prima di tutto.</p>''') + AVV_SALUTE,
)

PAGES['alimentazione-vegana'] = dict(
    title='Come capire se un prodotto è vegano: scanner degli ingredienti – Celì',
    desc="Celì individua gli ingredienti di origine animale, anche quelli dal nome poco chiaro come aromi, mono- e digliceridi o vitamina D3, e riconosce le certificazioni vegan.",
    h1='Alimentazione vegana: riconoscere gli ingredienti di origine animale',
    lead="Gelatina, carminio, lanolina, caseina: alcuni ingredienti di origine animale non si riconoscono al primo sguardo. Celì li cerca per te e distingue un vegano dichiarato da uno solo probabile.",
    crumb='Alimentazione vegana',
    body=S('Cosa controlla Celì', '''<ul>
<li>I marchi di certificazione vegan in etichetta e le dichiarazioni del produttore.</li>
<li>Gli ingredienti di origine animale evidenti e quelli meno evidenti, compresi additivi con una sigla E.</li>
<li>Gli ingredienti che <strong>possono</strong> avere origine animale o vegetale, come aromi, mono- e digliceridi degli acidi grassi o vitamina D3: senza una dichiarazione del produttore abbassano l'indice.</li>
<li>Le possibili tracce di latte, uova o pesce dovute alla contaminazione, segnalate a parte.</li>
</ul>''') +
    S('Vegano dichiarato e vegano probabile', '''<p>Un prodotto senza ingredienti di origine animale non è automaticamente dichiarato vegano dal produttore. Celì lo mostra con due livelli diversi: <em>vegano dichiarato</em> quando c'è una dichiarazione o una certificazione, <em>probabile</em> quando lo deduce solo dagli ingredienti. Come funziona la scala è spiegato nella pagina sull'<a href="/indice-affidabilita/">indice di affidabilità</a>.</p>''') +
    S('Fuori casa', '''<p>Le schede viaggio in 11 lingue includono la frase per chi è vegano, e il ricettario della community controlla ogni ricetta in base ai profili della tua famiglia.</p>'''),
)

PAGES['conteggio-carboidrati'] = dict(
    title='App conta carboidrati e zuccheri negli alimenti – Celì',
    desc="Consulta zuccheri e carboidrati per 100 g con il codice a barre e componi il pasto con il conta carboidrati. Pensato anche per chi ha il diabete.",
    h1='Zuccheri e carboidrati: i numeri che ti servono, subito',
    lead="Per chi ha il diabete o vuole tenere d'occhio zuccheri e carboidrati, Celì mostra i valori di ogni prodotto e ti aiuta a sommare quelli di un pasto.",
    crumb='Zuccheri e carboidrati',
    body=S('Zuccheri per 100 g, con le soglie di legge', '''<p>Nel profilo Zuccheri il numero che vedi non è un'affidabilità, ma i grammi di zucchero per 100 g o 100 ml. Il colore segue le soglie del Regolamento CE 1924/2006:</p>
<ul>
<li><strong>Senza zuccheri:</strong> al massimo 0,5 g per 100 g o 100 ml.</li>
<li><strong>A basso contenuto di zuccheri:</strong> al massimo 5 g per 100 g (2,5 g per 100 ml nelle bevande).</li>
<li><strong>Molti zuccheri:</strong> oltre 22,5 g per 100 g (11,25 g per 100 ml nelle bevande).</li>
</ul>''') +
    S('Il conta carboidrati del pasto', '''<p>Componi il pasto scansionando i prodotti, cercandoli per nome o inserendoli a mano, indica i grammi di ognuno e Celì somma carboidrati e zuccheri. Per pane, frutta e alimenti al banco ci sono i valori degli alimenti sfusi. I pasti salvati restano sul tuo telefono.</p>
<div class="callout"><p>Celì non calcola dosi di insulina e non sostituisce il diabetologo: ti dà i numeri dell'etichetta, le decisioni sulla terapia restano a te e a chi ti segue.</p></div>''') +
    S('Confrontare due prodotti', '''<p>Con Premium puoi mettere due prodotti uno accanto all'altro e confrontare zuccheri, carboidrati e punteggi per i tuoi profili. Nella sezione Diabete trovi anche prodotti con pochi zuccheri. Il tipo di diabete che indichi resta solo sul telefono.</p>''') + AVV_SALUTE,
)

PAGES['famiglia'] = dict(
    title='App per la spesa di famiglia: profili, lista condivisa e dispensa – Celì',
    desc="Un profilo per ogni componente della famiglia, lista della spesa condivisa controllata per tutti, dispensa con scadenze e ricette con quello che hai in casa.",
    h1='Una sola spesa per tutta la famiglia',
    lead="Una persona celiaca, un bambino intollerante, qualcuno che segue un'alimentazione vegana: in molte case le esigenze sono diverse. Celì controlla ogni prodotto per tutti, in una volta.",
    crumb='Famiglia',
    body=S('Profili per ognuno', '''<p>Crea un profilo per ogni componente della famiglia, ciascuno con le sue esigenze. Quando scansioni un prodotto vedi subito per chi va bene e per chi no. Il primo profilo è gratis; con Premium ne aggiungi quanti ne servono.</p>
<p>Per i bambini ci sono profili per fascia d'età, con le attenzioni tipiche di ogni età, come miele e sale nel primo anno o i cibi a rischio di soffocamento. I profili restano sul tuo telefono.</p>''') +
    S('Lista della spesa condivisa', '''<p>Ogni prodotto aggiunto alla lista viene controllato per i profili della famiglia. Con Premium la lista si condivide con un codice: chi è al supermercato vede cosa manca e cosa è già stato preso. Con la modalità carrello scansioni un prodotto dopo l'altro e vedi il semaforo per tutti.</p>''') +
    S('Dispensa, scadenze e ricette', '''<p>Con Premium tieni in dispensa i prodotti con la data di scadenza e ricevi un avviso prima che scadano. Il ricettario della community controlla ogni ricetta per i profili della famiglia, e "Cosa cucino?" ti suggerisce ricette partendo da quello che hai comprato. Meno sprechi, meno pensieri.</p>''') +
    S('Richiami e ospiti', '''<p>Se un prodotto che hai salvato viene <a href="/richiami-alimentari/">richiamato dal Ministero della Salute</a>, ricevi un avviso. E quando vai a cena da qualcuno puoi mandargli una guida semplice su cosa preparare.</p>'''),
)

PAGES['richiami-alimentari'] = dict(
    title='Notifiche sui richiami alimentari del Ministero della Salute – Celì',
    desc="Celì controlla ogni giorno i richiami alimentari pubblicati dal Ministero della Salute e ti avvisa se riguardano un prodotto che hai salvato.",
    h1='Richiami alimentari: ti avvisiamo noi',
    lead="Quando un prodotto viene ritirato dal mercato per un rischio per la salute, il Ministero della Salute pubblica un avviso. Celì li controlla ogni giorno e ti avvisa se riguardano i prodotti che hai salvato.",
    crumb='Richiami alimentari',
    body=S('Come funziona', '''<ol>
<li>Salvi i prodotti che compri abitualmente.</li>
<li>Attivi le notifiche.</li>
<li>Ogni giorno Celì confronta i nuovi richiami con i tuoi prodotti salvati e, se c'è una corrispondenza, ti manda una notifica con il link all'avviso ufficiale.</li>
</ol>
<p>Nella sezione Richiami trovi anche l'elenco degli avvisi recenti.</p>''') +
    S('Anche i prodotti che escono dal Registro', '''<p>Per chi è celiaco c'è un avviso in più: se un prodotto salvato esce dal Registro nazionale e non è più erogabile con i buoni SSN, Celì te lo segnala.</p>''') +
    S('Cosa fare se un tuo prodotto è richiamato', '''<p>Leggi l'avviso ufficiale: indica lotto, scadenza e motivo del richiamo. Se il prodotto corrisponde, non consumarlo e segui le indicazioni dell'avviso, che di solito prevedono la restituzione al punto vendita.</p>
<div class="callout"><p>Le notifiche sono un aiuto in più, non sostituiscono i canali ufficiali del Ministero della Salute.</p></div>'''),
)

PAGES['sicurezza-privacy'] = dict(
    title='Sicurezza e privacy: le tue esigenze alimentari restano tue – Celì',
    desc="Come Celì protegge i tuoi dati: nessuna registrazione nominativa obbligatoria, intolleranze e profili sul telefono, foto lette sul dispositivo, niente pubblicità profilata.",
    h1='Le tue esigenze alimentari sono personali. Anche i tuoi dati.',
    lead="Le allergie, le intolleranze e le abitudini alimentari raccontano molto di una persona. Per questo Celì raccoglie il meno possibile e, dove si può, fa tutto sul tuo telefono.",
    crumb='Sicurezza e privacy',
    body=S('Cosa resta sul tuo telefono', '''<ul>
<li>Le tue intolleranze e il profilo che scegli.</li>
<li>I profili della famiglia, compresi quelli dei bambini.</li>
<li>Le informazioni sui buoni SSN.</li>
<li>Il diario alimentare e i pasti del conta carboidrati.</li>
<li>Le foto di ingredienti, menù e scontrini: il testo viene letto sul telefono e la foto non viene inviata.</li>
</ul>''') +
    S('Cosa arriva ai nostri server, e perché', '''<ul>
<li>Un <strong>identificativo anonimo</strong> creato dall'app: non serve nome né email per usare Celì.</li>
<li>I <strong>codici a barre</strong> che cerchi, per mostrarti la scheda, senza dati che ti identifichino.</li>
<li>I <strong>prodotti salvati</strong>, per avvisarti dei richiami.</li>
<li>L'<strong>email</strong>, solo se scegli di collegarla per ritrovare i tuoi dati su un altro telefono o per pubblicare recensioni.</li>
<li>Statistiche d'uso essenziali, come il numero di persone che aprono l'app ogni giorno, conservate al massimo 400 giorni.</li>
</ul>
<p>L'elenco completo, con basi giuridiche e tempi di conservazione, è nell'<a href="/privacy.html">informativa privacy</a>.</p>''') +
    S('Cosa non facciamo', '''<ul>
<li>Niente pubblicità profilata.</li>
<li>Nessuna vendita di dati personali.</li>
<li>Nessuna intelligenza artificiale esterna a cui inviare foto o testi.</li>
</ul>''') +
    S('Come è protetta l\'infrastruttura', '''<p>I dati sono su un database con regole di accesso per riga: ogni account vede solo i propri. L'area di gestione richiede l'autenticazione a due fattori, le operazioni più delicate una seconda conferma, e i backup del database sono cifrati. Le foto delle etichette inviate volontariamente per verificare un prodotto sono in un archivio privato.</p>''') +
    S('Puoi cancellare tutto, da sola o da solo', '''<p>Dall'app: <strong>Altro → Privacy e dati → Elimina i miei dati</strong>. Per qualsiasi domanda scrivi a <a href="mailto:privacy@celiapp.it">privacy@celiapp.it</a>.</p>'''),
)

FAQ = [
    ('Domande generali', [
        ('Cos\'è Celì?', "Un'app italiana per la spesa consapevole: inquadri il codice a barre di un prodotto e vedi ingredienti, allergeni, glutine, lattosio, zuccheri e quanto puoi fidarti delle informazioni, in base alle esigenze che hai scelto."),
        ('A chi si rivolge?', 'A chi è celiaco, intollerante al lattosio, allergico, vegano o ha il diabete, alle famiglie con esigenze diverse e a chiunque voglia sapere cosa compra.'),
        ('Celì è gratuita?', 'Sì. Scansione illimitata, punteggi, allergeni, Registro nazionale, buoni SSN e locali sono gratis per sempre. Premium aggiunge funzioni in più: i primi 200 iscritti lo pagano 0,99 € l\'anno per sempre, poi costerà 19,99 € l\'anno.'),
        ('È disponibile per Android e iPhone?', 'Sì, uscirà su Google Play e App Store. Durante il test puoi candidarti come tester dal sito.'),
        ('Devo registrarmi?', "No. L'app crea un account anonimo, senza nome né email. Puoi collegare un'email se vuoi ritrovare i tuoi dati su un altro telefono o pubblicare recensioni."),
        ('Funziona senza internet?', "In parte. Le ultime schede aperte, la lettura delle foto delle etichette e le schede viaggio funzionano anche offline. Con Premium puoi scaricare il catalogo per consultarlo senza connessione."),
    ]),
    ('Scanner e informazioni', [
        ('Da dove arrivano le informazioni sui prodotti?', "Da Open Food Facts, dal Registro nazionale degli alimenti senza glutine del Ministero della Salute e dai dati verificati dalla community di Celì."),
        ('Cosa significa la percentuale?', "È l'indice di affidabilità: dice quanto le informazioni disponibili garantiscono che il prodotto sia adatto alla tua esigenza. Non è una probabilità di sicurezza. Trovi tutto nella pagina sull'indice di affidabilità."),
        ('E se un prodotto non c\'è?', 'Puoi fotografare la lista degli ingredienti e valutarla subito, oppure aggiungere il prodotto per tutti. Ogni 10 prodotti mancanti aggiunti e verificati ricevi un mese di Premium.'),
        ('Posso segnalare un errore?', 'Sì, da ogni scheda prodotto puoi segnalare un punteggio o un dato sbagliato.'),
    ]),
    ('Esigenze alimentari', [
        ('Posso selezionare più esigenze insieme?', 'Sì: puoi attivare glutine, lattosio, vegano, zuccheri e uno o più dei 14 allergeni, e aggiungere ingredienti da evitare scelti da te.'),
        ('Come vengono gestite le tracce?', 'Gli avvisi "può contenere tracce" vengono sempre mostrati e abbassano l\'indice. Per il lattosio pesano meno, perché l\'intolleranza dipende dalla quantità; per le allergie portano a un livello di attenzione.'),
        ('Posso calcolare i carboidrati di un pasto?', 'Sì, con il conta carboidrati: aggiungi i prodotti e i grammi e Celì somma carboidrati e zuccheri. Non calcola dosi di insulina.'),
        ('Posso creare profili per la mia famiglia?', 'Sì: il primo profilo è gratis, con Premium ne aggiungi quanti ne servono, anche per bambini divisi per fascia d\'età.'),
    ]),
    ('Celiachia', [
        ('Posso consultare il Registro nazionale?', 'Sì, puoi cercarlo per nome o marca e ricevere un avviso se un prodotto salvato esce dal Registro.'),
        ('Come funzionano i buoni SSN su Celì?', 'Imposti il tuo tetto mensile e registri la spesa con i prodotti erogabili, anche fotografando lo scontrino. I dati restano sul telefono.'),
        ('Celì è certificata dall\'AIC?', "No. Celì non è affiliata né certificata dall'Associazione Italiana Celiachia: riconosce il marchio Spiga Barrata quando è presente sul prodotto."),
    ]),
    ('Sicurezza e privacy', [
        ('Dove vengono conservati i miei dati?', 'Intolleranze, profili familiari, buoni SSN e diario restano sul tuo telefono. Sui server arrivano solo i dati necessari al funzionamento, elencati nell\'informativa privacy.'),
        ('Le foto vengono inviate a un server?', "No: le foto di ingredienti, menù e scontrini vengono lette sul telefono. Solo quando aggiungi un prodotto puoi scegliere di inviare la foto dell'etichetta per la verifica."),
        ('Celì usa i miei dati per la pubblicità?', 'No: niente pubblicità profilata e nessuna vendita di dati.'),
        ('Come elimino i miei dati?', "Dall'app: Altro → Privacy e dati → Elimina i miei dati."),
    ]),
]
_all = [qa for _, g in FAQ for qa in g]
PAGES['faq'] = dict(
    title='Domande frequenti su Celì, lo scanner alimentare',
    desc="Risposte su Celì: costi, registrazione, fonti dei dati, indice di affidabilità, allergeni, celiachia, buoni SSN, privacy e cancellazione dei dati.",
    h1='Domande frequenti',
    lead='Le risposte alle domande più comuni su Celì. Non trovi la tua? Scrivi a <a href="mailto:supporto@celiapp.it">supporto@celiapp.it</a> o nel <a href="https://t.me/celiapp_it" target="_blank" rel="noopener">gruppo Telegram</a>.',
    crumb='Domande frequenti',
    body='<div class="faq">' + ''.join(f'<h2>{E(t)}</h2>' + ''.join(f'<details><summary>{E(q)}</summary><p>{a}</p></details>' for q, a in g) for t, g in FAQ) + '</div>',
    ld_extra=[faq_ld(_all)],
)

PAGES['chi-sono'] = dict(
    title='Maria Luisa Mele, fondatrice di Celì',
    desc="Chi c'è dietro Celì: Maria Luisa Mele, esperta di cybersecurity, cloud e protezione dei dati, fondatrice e sviluppatrice dell'app.",
    h1='Dietro Celì',
    lead='Maria Luisa Mele · Fondatrice e sviluppatrice',
    crumb='Chi sono',
    body=S('Perché ho creato Celì', '''<div class="founder">
<img src="/img/maria-luisa-mele-founder-celi.webp" alt="Maria Luisa Mele, fondatrice di Celì" width="200" height="200" onerror="this.remove()">
<div>
<p>Mi occupo di cybersecurity, cloud e protezione dei dati. Nel mio lavoro analizzo informazioni, valuto rischi e progetto soluzioni tecnologiche che aiutano le persone a prendere decisioni consapevoli.</p>
<p>Con Celì ho voluto portare questo approccio nella vita di tutti i giorni, partendo da un gesto semplice come fare la spesa. Leggere un'etichetta, riconoscere un ingrediente o scegliere un prodotto per tutta la famiglia può diventare complicato quando si hanno esigenze alimentari specifiche.</p>
<p>Ho sviluppato Celì per rendere queste informazioni più accessibili, comprensibili e trasparenti, con un'attenzione particolare alla protezione dei dati personali. Credo che la tecnologia possa semplificare le piccole decisioni quotidiane e rendere l'alimentazione più inclusiva.</p>
<p><strong>La libertà di scegliere, la sicurezza di sapere.</strong></p>
</div></div>''') +
    S('Come lavoro', '''<ul>
<li><strong>Trasparenza:</strong> ogni punteggio mostra i motivi che lo hanno determinato, e il metodo è pubblico nella pagina sull'<a href="/indice-affidabilita/">indice di affidabilità</a>.</li>
<li><strong>Privacy by design:</strong> raccolgo il minimo indispensabile e, dove possibile, l'app lavora sul telefono. Lo racconto nella pagina <a href="/sicurezza-privacy/">sicurezza e privacy</a>.</li>
<li><strong>Ascolto:</strong> le funzioni nascono dalle proposte di chi usa Celì, nella community su Telegram e dalla sezione dell'app dedicata alle idee.</li>
</ul>''') +
    S('Contatti', '''<p>Per collaborazioni, stampa e associazioni: <a href="mailto:supporto@celiapp.it">supporto@celiapp.it</a>.</p>''' + '__SITO__'),
    ld_extra=[{
        '@context': 'https://schema.org', '@type': 'ProfilePage', 'url': f'{SITE}/chi-sono/',
        'mainEntity': {'@type': 'Person', '@id': f'{SITE}/chi-sono/#persona', 'name': 'Maria Luisa Mele',
                       'jobTitle': 'Fondatrice e sviluppatrice di Celì', 'knowsAbout': ['Cybersecurity', 'Cloud computing', 'Protezione dei dati', 'FoodTech'],
                       'url': f'{SITE}/chi-sono/'}
    }],
)


def build():
    sito = f'<p>Il mio sito personale: <a href="{SITO_FONDATRICE}" target="_blank" rel="noopener">{SITO_FONDATRICE.replace("https://", "")}</a>.</p>' if SITO_FONDATRICE else ''
    for slug, p in PAGES.items():
        p = dict(p); p['body'] = p['body'].replace('__SITO__', sito)
        os.makedirs(f'{OUT}/{slug}', exist_ok=True)
        open(f'{OUT}/{slug}/index.html', 'w', encoding='utf-8').write(page(slug, **p))
    # intestazione e piè di pagina della homepage
    hp = f'{OUT}/index.html'
    t = open(hp, encoding='utf-8').read()
    t = re.sub(r'<!-- celi:header -->.*?<!-- /celi:header -->', lambda m: header(), t, flags=re.S)
    t = re.sub(r'<!-- celi:footer -->.*?<!-- /celi:footer -->', lambda m: footer(), t, flags=re.S)
    open(hp, 'w', encoding='utf-8').write(t)
    print(len(PAGES), 'pagine generate')


STATIC = [''] + [f'{s}/' for s in PAGES] + ['privacy.html', 'termini.html']

if __name__ == '__main__':
    build()
