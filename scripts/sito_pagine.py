"""
Pagine del sito celiapp.it (strategia SEO, dic 2026).
Genera docs/<pagina>/index.html con intestazione, menu e piè di pagina comuni,
e aggiorna intestazione e piè di pagina di docs/index.html (tra i segnaposto <!-- celi:... -->).
Esegui dalla cartella celi-data:  python scripts/sito_pagine.py
Testi originali: si modificano qui, poi si rilancia lo script.
"""
import json, os, re, sys, html, datetime

SITE = 'https://celiapp.it'
OUT = 'docs'
OGGI = datetime.date.today().isoformat()
ld_json = lambda x: json.dumps(x, ensure_ascii=False).replace('<', '\\u003c')   # nessun '</script>' dentro i dati
E = html.escape
LINKEDIN = 'https://www.linkedin.com/company/cel%C3%ACapp-it'          # es. 'https://www.linkedin.com/company/celiapp-it/' : compare nel menu e nel piè di pagina quando è compilato
LINKEDIN_PERSONALE = 'https://www.linkedin.com/in/luisa-mele-852062195/'
SITO_FONDATRICE = ''
CAFFE = ''
TURNSTILE_SITEKEY = ''   # chiave pubblica del widget Cloudflare Turnstile (Cloudflare → Turnstile → Add widget): attiva l'antibot del modulo tester             # es. 'https://buymeacoffee.com/celiapp' : compare in homepage, piè di pagina e "Chi sono" quando è compilato   # es. 'https://luisamele.it' : compare nella pagina "Chi sono" quando è online

import sys as _sys, os as _os
_sys.path.insert(0, _os.path.dirname(__file__))
from icone import svg

ESIGENZE = [
    ('celiachia', 'wheat', 'Celiachia', 'Glutine, Registro nazionale e buoni SSN.'),
    ('intolleranza-lattosio', 'milk', 'Intolleranza al lattosio', 'Lattosio dichiarato, nascosto o naturalmente assente.'),
    ('allergie-alimentari', 'nut', 'Allergie alimentari', 'I 14 allergeni, comprese le tracce.'),
    ('alimentazione-vegana', 'leaf', 'Alimentazione vegana', 'Ingredienti di origine animale, anche quelli dal nome poco chiaro.'),
    ('conteggio-carboidrati', 'droplet', 'Diabete, zuccheri e carboidrati', 'Zuccheri per 100 g e conta carboidrati del pasto.'),
    ('famiglia', 'users', 'Famiglia', 'Un profilo per ognuno, una sola spesa.'),
]
SCOPRI = [
    ('scanner-alimentare', 'Scanner alimentare'),
    ('indice-affidabilita', "Indice di affidabilità"),
    ('modalita-bambino', 'Modalità bambino'),
    ('richiami-alimentari', 'Richiami alimentari'),
    ('sicurezza-privacy', 'Sicurezza e privacy'),
    ('faq', 'Domande frequenti'),
    ('chi-sono', 'Chi sono'),
    ('blog', 'Blog'),
    ('collaborazioni', 'Collaborazioni'),
]

IG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>'
TG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M21.5 4.5 2.8 11.7c-.8.3-.8 1.4 0 1.7l4.7 1.6 1.8 5.6c.2.7 1.1.9 1.6.4l2.6-2.5 4.9 3.6c.6.4 1.4.1 1.6-.6l3.3-15.6c.2-.9-.7-1.6-1.6-1.4z"/><path d="m7.5 15 10-7.5"/></svg>'
LI = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>'


def header():
    dd = ''.join(f'<a href="/{s}/">{svg(em)}{E(n)}</a>' for s, em, n, _ in ESIGENZE)
    mob = ('<a href="/#funzioni">Funzionalità</a><a href="/scanner-alimentare/">Come funziona</a><a href="/locali/">Locali senza glutine</a>'
           '<b>Per chi è Celì</b>' + ''.join(f'<a href="/{s}/">{svg(em)}{E(n)}</a>' for s, em, n, _ in ESIGENZE) +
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
      <a class="hide-m" href="/blog/">Blog</a>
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
        <p><a href="/privacy.html">Privacy</a> · <a href="/cookie/">Cookie</a> · <a href="/termini.html">Termini d'uso</a></p>
        {caffe_btn() if CAFFE else ''}
      </div>
      <div><p><strong>Per chi è</strong></p><p class="links">{es}</p></div>
      <div><p><strong>Scopri</strong></p><p class="links">{sc}<a href="/locali/">Locali senza glutine</a></p></div>
    </div>
    <div style="margin-top:22px;max-width:900px">
      <p>Informazioni indicative basate sulle etichette e sui dati disponibili: non sono una garanzia né una certificazione, e non sostituiscono il parere del medico o del dietista. Controlla sempre la confezione. Celì non è affiliata né certificata dall'Associazione Italiana Celiachia (AIC) né dall'Associazione Italiana Latto-Intolleranti (AILI).</p>
      <p>Celì è un'app indipendente e non rappresenta un ente governativo: non è affiliata al Ministero della Salute, al Servizio sanitario nazionale, alle Regioni o alle ASL.</p>
      <p>Fonti ufficiali: <a href="https://www.salute.gov.it/new/it/tema/alimenti-fini-medici-speciali-ed-integratori/registro-nazionale-alimenti-fini-medici-speciali/" rel="noopener">Registro nazionale (Ministero della Salute)</a> · <a href="https://www.salute.gov.it/new/it/avvisi/avvisi-e-richiami-di-prodotti-alimentari/" rel="noopener">Richiami alimentari (Ministero della Salute)</a> · <a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2005-07-04;123" rel="noopener">Legge 123/2005</a> · <a href="https://www.gazzettaufficiale.it/eli/gu/2018/08/28/199/sg/pdf" rel="noopener">DM 10 agosto 2018 (limiti di spesa)</a> · <a href="https://eur-lex.europa.eu/eli/reg_impl/2014/828/oj" rel="noopener">Reg. UE 828/2014</a></p>
      <p>Dati prodotti: Open Food Facts (ODbL) · Locali: © contributori OpenStreetMap (ODbL).</p>
      <p>Il sito è sottoposto a controlli periodici delle vulnerabilità di sicurezza informatica e il suo codice viene aggiornato regolarmente. Hai trovato un problema di sicurezza? <a href="/sicurezza-privacy/#vulnerabilita">Segnalalo</a> · <a href="/.well-known/security.txt">security.txt</a></p>
      <p>© 2026 Maria Luisa Mele. Nome, logo, grafica, testi e codice protetti dal diritto d'autore.</p>
    </div>
  </div>
</footer>
<!-- /celi:footer -->'''


def caffe_btn():
    return f'<p><a href="{CAFFE}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;background:#ffdd00;color:#141414;font-weight:600;text-decoration:none;border-radius:12px;padding:9px 14px">{svg('cup')}Offrimi un caffè</a></p>'


def caffe_section():
    if not CAFFE: return '<!-- celi:caffe --><!-- /celi:caffe -->'
    return f'''<!-- celi:caffe -->
<section id="sostieni" style="padding-top:0">
  <div class="wrap">
    <div class="panel-box" style="display:flex;gap:24px;align-items:center;justify-content:space-between;flex-wrap:wrap">
      <div style="max-width:720px">
        <h3>Ti piace Celì? Offrimi un caffè</h3>
        <p style="margin:8px 0 0">Celì è gratuita e senza pubblicità, e la sviluppo da sola nel tempo libero. Un caffè aiuta a coprire i costi e a tenerla così. È facoltativo: l'app resta gratis per tutti.</p>
      </div>
      <a class="btn" href="{CAFFE}" target="_blank" rel="noopener" style="background:#ffdd00;color:#141414!important">{svg('cup')}Offrimi un caffè</a>
    </div>
  </div>
</section>
<!-- /celi:caffe -->'''


def side(img, alt):
    return f'''<aside class="side">
  <div class="phone"><picture><source srcset="/img/{img}.webp" type="image/webp"><img src="/img/{ {'celi-scanner-alimentare':'scan','celi-indice-affidabilita':'risultato','celi-registro-nazionale':'registro'}[img] }.jpg" alt="{E(alt)}" width="780" height="1688" loading="lazy"></picture></div>
  <div class="cardcta"><h3>Prova Celì prima di tutti</h3><p>Sto cercando 40 tester: per loro Premium è gratis per sempre.</p><a class="btn" href="/#tester">Diventa tester</a></div>
</aside>'''


def related(slug):
    items = [(s, n) for s, _, n, _ in ESIGENZE] + list(SCOPRI)
    return '<section><h2>Continua a leggere</h2><p class="related">' + ''.join(
        f'<a href="/{s}/">{E(n)}</a>' for s, n in items if s != slug) + '</p></section>'


FIRMA = '<a href="/chi-sono/">Maria Luisa Mele</a>'


def page(slug, title, desc, h1, lead, body, img='celi-scanner-alimentare', alt='Schermata dell\'app Celì', ld_extra=None, crumb=None, parent=None, meta=None):
    url = f'{SITE}/{slug}/'
    crumb = crumb or h1
    ld = [{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Celì', 'item': f'{SITE}/'},
            *([{'@type': 'ListItem', 'position': 2, 'name': parent[1], 'item': f'{SITE}/{parent[0]}/'}] if parent else []),
            {'@type': 'ListItem', 'position': 3 if parent else 2, 'name': crumb, 'item': url}]
    }, {
        '@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'description': desc, 'url': url,
        'inLanguage': 'it-IT', 'dateModified': OGGI, 'isPartOf': {'@id': f'{SITE}/#website'},
        'author': {'@id': f'{SITE}/chi-sono/#persona'}
    }] + (ld_extra or [])
    scripts = ''.join(f'<script type="application/ld+json">{ld_json(x)}</script>' for x in ld)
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
<meta name="theme-color" content="#C6283D">
<link rel="icon" href="/img/icon.png">
<link rel="preload" href="/fonts/manrope-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/sito.css?v=11">
<script src="/js/sito.js?v=4" defer></script>
<script type="module" src="/js/3d/sfondo3d.js?v=1"></script>
{scripts}
</head>
<body>
{header()}
<main id="main">
<div class="phero"><div class="wrap">
  <p class="crumbs"><a href="/">Celì</a> › {f'<a href="/{parent[0]}/">{E(parent[1])}</a> › ' if parent else ''}{E(crumb)}</p>
  <h1>{E(h1)}</h1>
  <p class="lead">{lead}</p>
</div></div>
<div class="wrap art">
<div>
{body}
{dal_blog(slug)}
{related(slug)}
<p class="meta">{meta or 'Ultimo aggiornamento: ' + datetime.date.today().strftime('%d/%m/%Y') + ' · Testo di ' + FIRMA}</p>
</div>
{side(img, alt)}
</div>
</main>
{footer()}
</body>
</html>
'''


BLOG_PER_PAGINA = {
    'scanner-alimentare': ['scanner-alimentare-affidabile'], 'indice-affidabilita': ['scanner-alimentare-affidabile'],
    'allergie-alimentari': ['puo-contenere-tracce'], 'celiachia': ['puo-contenere-tracce'], 'intolleranza-lattosio': ['puo-contenere-tracce'],
    'sicurezza-privacy': ['app-alimentari-privacy'], 'chi-sono': ['app-alimentari-privacy'], 'faq': ['scanner-alimentare-affidabile', 'puo-contenere-tracce', 'app-alimentari-privacy'],
}


def dal_blog(slug):
    arts = {a['slug']: a for a in globals().get('ARTICOLI', [])}
    sel = [arts[s] for s in BLOG_PER_PAGINA.get(slug, []) if s in arts]
    if not sel: return ''
    return '<section><h2>Approfondisci sul blog</h2>' + ''.join(
        f'<div class="callout"><p><a href="/blog/{a["slug"]}/"><strong>{E(a["title"])}</strong></a><br>{E(a["desc"])}</p></div>' for a in sel) + '</section>'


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
<tr><td>{lv('B','✓')}</td><td>85–94</td><td>Dicitura "senza glutine" in etichetta: per legge significa al massimo 20 mg/kg (Reg. UE 828/2014).</td></tr>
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
    body=S('Il glutine, prodotto per prodotto', '''<p>Scansiona il codice a barre e Celì ti dice se il prodotto è certificato, dichiarato senza glutine, probabilmente privo o a rischio, spiegando il perché. Riconosce la dicitura "senza glutine" (che per legge indica al massimo 20 mg/kg), l'iscrizione al Registro nazionale, gli ingredienti con glutine meno evidenti e gli avvisi di tracce. L'avena è considerata adatta solo se certificata.</p>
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
    title='App per intolleranza al lattosio e scanner alimentare – Celì',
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
    title='Lista della spesa condivisa e profili familiari – Celì',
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

PAGES['modalita-bambino'] = dict(
    title='Modalità bambino: il tuo bambino scansiona e vede una faccina – Celì',
    desc="Con la modalità bambino di Celì il bambino scansiona qualsiasi cibo e vede una faccina contenta, media o triste. App azzurra con i peluche, nessuna funzione da adulti, PIN per uscire.",
    h1='Modalità bambino',
    lead="Il tuo bambino ha un'allergia, la celiachia o un'intolleranza e vuole sapere da solo se può mangiare qualcosa? Con la modalità bambino scansiona la confezione e vede una faccina. Tutto il resto dell'app sparisce.",
    crumb='Modalità bambino',
    body='<p class="pelrow" aria-hidden="true"><img src="/img/peluche-coniglio.svg" alt="" width="84" height="98"><img src="/img/peluche-orso.svg" alt="" width="120" height="140"><img src="/img/peluche-elefante.svg" alt="" width="92" height="107"></p>' +
    S('Come funziona', '''<ol>
<li>Da adulto apri <strong>Altro → Impostazioni → Modalità bambino</strong>.</li>
<li>Scegli per chi è: un profilo della famiglia oppure un bambino non registrato, indicando cosa non può mangiare.</li>
<li>Scegli un PIN di 4 cifre e dai il telefono al bambino.</li>
</ol>
<p>Da quel momento tutta l'app diventa azzurra, con i tasti indaco e i peluche: un orsetto, un coniglietto e un elefantino. Il bambino ha un solo grande tasto: <strong>Scansiona</strong>.</p>''') +
    S('Qualsiasi cibo, una faccina', '''<p>Il bambino può scansionare qualsiasi confezione, non solo le merende: pasta, biscotti, succhi, cereali, gelati. Al posto di punteggi e percentuali vede una faccina:</p>
<ul>
<li><strong>Contenta:</strong> va bene per lui, con tutti i dati presenti.</li>
<li><strong>Media:</strong> mancano informazioni, la ricetta è cambiata da poco o non c'è certezza. Il messaggio è sempre "chiedi a un adulto".</li>
<li><strong>Triste:</strong> contiene qualcosa che deve evitare, oppure un adulto lo ha segnato come "mai più".</li>
</ul>
<p>Le cose con la faccina contenta finiscono in "Posso mangiarli", così le ritrova senza scansionarle di nuovo.</p>
<div class="callout"><p>La faccina contenta compare solo quando ogni esigenza del bambino è soddisfatta e i dati ci sono tutti. Nel dubbio Celì sceglie sempre la faccina media. Resta comunque importante che un adulto controlli l'etichetta.</p></div>''') +
    S('Pensata per stare tranquilli', '''<ul>
<li>Acquisti, account, community, foto, prezzi e link esterni spariscono: qualunque altra schermata, anche aperta da una notifica, riporta a quella del bambino.</li>
<li>Per uscire serve il PIN. Se lo dimentichi, puoi usare lo sblocco del telefono.</li>
<li>Nessun dato inviato: in modalità bambino le statistiche anonime sono spente e le scansioni restano sul telefono.</li>
<li>Quando esci vedi un riepilogo, e in cronologia ogni prodotto porta il segno "Scansionato da bambino" per ricontrollarlo e completare i dati.</li>
</ul>''') +
    S('Anche al ristorante', '''<p>Nella card per il ristorante puoi indicare che la persona è un bambino: la card diventa azzurra con l'orsetto, e si apre così anche sul telefono del cameriere quando inquadra il QR.</p>''') +
    S('Con Premium', '''<p>La modalità bambino è inclusa in <a href="/#prezzi">Premium</a>, insieme ai profili per tutta la famiglia. Se Premium scade mentre è attiva, resta attiva finché non esci col PIN: il bambino non resta mai bloccato.</p>'''),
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
    title='Privacy e protezione dei dati alimentari – Celì',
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
<li>Il <strong>backup delle impostazioni</strong>, solo se lo attivi: viene cifrato sul telefono con un codice che conosci solo tu, quindi sul server arriva un blocco illeggibile.</li>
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
        ('Celì è gratuita?', 'Sì. Scansione illimitata, punteggi, allergeni, Registro nazionale, buoni SSN e locali sono gratis per sempre. Premium aggiunge funzioni in più: i primi 200 iscritti lo pagano 0,99 € l\'anno per sempre, poi costerà 19,99 € l\'anno (1,67 € al mese) oppure 2,49 € al mese con l\'abbonamento mensile.'),
        ('È disponibile per Android e iPhone?', 'Sì, uscirà su Google Play e App Store. Durante il test puoi candidarti come tester dal sito.'),
        ('Devo registrarmi?', "No. L'app crea un account anonimo, senza nome né email. Puoi collegare un'email se vuoi ritrovare i tuoi dati su un altro telefono o pubblicare recensioni."),
        ('Funziona senza internet?', "In parte. Le ultime schede aperte, la lettura delle foto delle etichette e le schede viaggio funzionano anche offline. Con Premium puoi scaricare il catalogo per consultarlo senza connessione."),
    ]),
    ('Scanner e informazioni', [
        ('Da dove arrivano le informazioni sui prodotti?', "Da Open Food Facts, dal Registro nazionale degli alimenti senza glutine del Ministero della Salute e dai dati verificati dalla community di Celì."),
        ('Cosa significa la percentuale?', "È l'indice di affidabilità: dice quanto le informazioni disponibili garantiscono che il prodotto sia adatto alla tua esigenza. Non è una probabilità di sicurezza. Trovi tutto nella pagina sull'<a href=\"/indice-affidabilita/\">indice di affidabilità</a> e nell'articolo <a href=\"/blog/scanner-alimentare-affidabile/\">quanto è affidabile uno scanner alimentare</a>."),
        ('E se un prodotto non c\'è?', 'Puoi fotografare la lista degli ingredienti e valutarla subito, oppure aggiungere il prodotto per tutti. Ogni 10 prodotti mancanti aggiunti e verificati ricevi un mese di Premium.'),
        ('Posso segnalare un errore?', 'Sì, da ogni scheda prodotto puoi segnalare un punteggio o un dato sbagliato.'),
    ]),
    ('Esigenze alimentari', [
        ('Posso selezionare più esigenze insieme?', 'Sì: puoi attivare glutine, lattosio, vegano, zuccheri e uno o più dei 14 allergeni, e aggiungere ingredienti da evitare scelti da te.'),
        ('Come vengono gestite le tracce?', 'Gli avvisi "può contenere tracce" vengono sempre mostrati e abbassano l\'indice. Per il lattosio pesano meno, perché l\'intolleranza dipende dalla quantità; per le allergie portano a un livello di attenzione. Approfondisci: <a href="/blog/puo-contenere-tracce/">cosa significa "può contenere tracce di"</a>.'),
        ('Posso calcolare i carboidrati di un pasto?', 'Sì, con il conta carboidrati: aggiungi i prodotti e i grammi e Celì somma carboidrati e zuccheri. Non calcola dosi di insulina.'),
        ('Mio figlio può usare Celì da solo?', 'Sì, con la <a href="/modalita-bambino/">modalità bambino</a> (Premium): scansiona qualsiasi cibo e vede una faccina contenta, media o triste. Le funzioni da adulti spariscono e per uscire serve il tuo PIN.'),
        ('Posso creare profili per la mia famiglia?', 'Sì: il primo profilo è gratis, con Premium ne aggiungi quanti ne servono, anche per bambini divisi per fascia d\'età. Tutto nella pagina <a href="/famiglia/">Famiglia</a>.'),
    ]),
    ('Celiachia', [
        ('Posso consultare il Registro nazionale?', 'Sì, puoi cercarlo per nome o marca e ricevere un avviso se un prodotto salvato esce dal Registro.'),
        ('Come funzionano i buoni SSN su Celì?', 'Imposti il tuo tetto mensile e registri la spesa con i prodotti erogabili, anche fotografando lo scontrino. I dati restano sul telefono.'),
        ('Celì è certificata dall\'AIC?', "No. Celì non è affiliata né certificata dall'Associazione Italiana Celiachia (AIC) né dall'Associazione Italiana Latto-Intolleranti (AILI): riconosce il marchio Spiga Barrata quando è presente sul prodotto."),
    ]),
    ('Sicurezza e privacy', [
        ('Dove vengono conservati i miei dati?', 'Intolleranze, profili familiari, buoni SSN e diario restano sul tuo telefono. Sui server arrivano solo i dati necessari al funzionamento, elencati nell\'informativa privacy.'),
        ('Le foto vengono inviate a un server?', "No: le foto di ingredienti, menù e scontrini vengono lette sul telefono. Solo quando aggiungi un prodotto puoi scegliere di inviare la foto dell'etichetta per la verifica."),
        ('Celì usa i miei dati per la pubblicità?', 'No: niente pubblicità profilata e nessuna vendita di dati. Leggi anche <a href="/blog/app-alimentari-privacy/">app alimentari e privacy: dove finiscono i tuoi dati</a>.'),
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
<img src="/img/maria-luisa-mele-ritratto.webp" alt="Maria Luisa Mele, fondatrice di Celì" width="200" height="200">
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
    S('Contatti', '''<p>Per collaborazioni, stampa e associazioni: <a href="/collaborazioni/">pagina collaborazioni</a> o <a href="mailto:supporto@celiapp.it">supporto@celiapp.it</a>.</p>''' + '__SITO__'),
    ld_extra=[{
        '@context': 'https://schema.org', '@type': 'ProfilePage', 'url': f'{SITE}/chi-sono/',
        'mainEntity': {'@type': 'Person', '@id': f'{SITE}/chi-sono/#persona', 'name': 'Maria Luisa Mele',
                       'jobTitle': 'Fondatrice e sviluppatrice di Celì', 'knowsAbout': ['Cybersecurity', 'Cloud computing', 'Protezione dei dati', 'FoodTech'],
                       'url': f'{SITE}/chi-sono/', 'image': f'{SITE}/img/maria-luisa-mele-founder-celi.webp',
                       'sameAs': ['https://www.linkedin.com/in/luisa-mele-852062195/']}
    }],
)


# ---------------------------------------------------------------------------
# Aggiunte dopo l'audit dell'11/12/2026
FONTI = {
    'off': ('Open Food Facts', 'https://it.openfoodfacts.org/'),
    'min': ('Ministero della Salute, portale (Registro nazionale degli alimenti senza glutine)', 'https://www.salute.gov.it/'),
    'r1169': ('Regolamento (UE) n. 1169/2011 sulle informazioni alimentari ai consumatori', 'https://eur-lex.europa.eu/eli/reg/2011/1169/oj'),
    'r828': ('Regolamento di esecuzione (UE) n. 828/2014 su "senza glutine"', 'https://eur-lex.europa.eu/eli/reg_impl/2014/828/oj'),
    'r1924': ('Regolamento (CE) n. 1924/2006 sulle indicazioni nutrizionali', 'https://eur-lex.europa.eu/eli/reg/2006/1924/oj'),
    'gdpr': ('Regolamento (UE) 2016/679, GDPR', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'),
    'garante': ('Garante per la protezione dei dati personali', 'https://www.garanteprivacy.it/'),
    'osm': ('OpenStreetMap', 'https://www.openstreetmap.org/'),
    'ciqual': ('Tabella CIQUAL (ANSES)', 'https://ciqual.anses.fr/'),
    'richiami': ('Ministero della Salute, avvisi e richiami di prodotti alimentari', 'https://www.salute.gov.it/new/it/avvisi/avvisi-e-richiami-di-prodotti-alimentari/'),
    'gs1': ('GS1, standard dei codici a barre EAN/UPC', 'https://www.gs1.org/standards/barcodes/ean-upc'),
}


def fonti(*keys):
    return '<section><h2>Fonti</h2><ul>' + ''.join(f'<li><a href="{FONTI[k][1]}" target="_blank" rel="noopener">{E(FONTI[k][0])}</a></li>' for k in keys) + '</ul></section>'


_ES = """
<h3>Una crema spalmabile, profilo intolleranza al lattosio</h3>
<p>Ingredienti: zucchero, olio di girasole, nocciole, cacao, latte scremato in polvere. Nessuna dicitura "senza lattosio" e nessun valore di lattosio in tabella. Il latte in polvere contiene lattosio: l'indice scende al livello {E}, "Contiene lattosio", e il motivo indicato è proprio quell'ingrediente.</p>
<h3>Un biscotto, profilo vegano</h3>
<p>Ingredienti: farina di frumento, zucchero, olio di girasole, emulsionante (mono- e digliceridi degli acidi grassi), aromi. Nessun ingrediente è sicuramente di origine animale, ma emulsionante e aromi potrebbero esserlo e il produttore non dichiara il prodotto vegano. Risultato: livello {C} "Probabile", con i due ingredienti ambigui elencati tra i motivi che abbassano l'indice.</p>
<h3>Una barretta, profilo allergia alla frutta a guscio</h3>
<p>Ingredienti: fiocchi d'avena, miele, uvetta, semi di girasole. Sulla confezione: "può contenere tracce di frutta a guscio". Nessun ingrediente contiene frutta a guscio, ma l'avviso di possibile contaminazione porta il prodotto a un livello di attenzione {D}: per chi ha un'allergia è un'informazione da non ignorare.</p>
<p class="meta">Esempi costruiti per spiegare le regole: non riguardano prodotti reali.</p>"""
PAGES['indice-affidabilita']['body'] += S('Tre esempi pratici', _ES.replace('{E}', lv('E', '✕')).replace('{C}', lv('C', '~')).replace('{D}', lv('D', '!'))) + fonti('off', 'min', 'r1169', 'r828', 'r1924', 'ciqual')

INFO = [
    ('smartphone', 'Resta sul telefono', 'Intolleranze e profilo, profili della famiglia, buoni SSN, diario, pasti del conta carboidrati, foto di ingredienti, menù e scontrini (lette sul dispositivo).'),
    ('cloud', 'Arriva ai server di Celì', 'Identificativo anonimo, codici a barre cercati, prodotti salvati, liste condivise, prodotti e recensioni che pubblichi, email solo se la colleghi. Database in Unione Europea.'),
    ('handshake', 'Passa a fornitori esterni', "Notifiche push (Expo), abbonamenti (RevenueCat, Apple, Google), email (Resend), codici a barre non trovati (Open Food Facts), protezione del sito dagli attacchi (Cloudflare). Elenco completo nell'informativa."),
    ('trash', 'Si cancella', 'Da Altro → Privacy e dati → Elimina i miei dati: account e dati collegati vengono eliminati. Restano, senza legame con te, i contenuti pubblici come i prodotti aggiunti.'),
    ('wifi', 'Serve la connessione', 'Per cercare un prodotto nuovo, i locali, le notifiche e la lista condivisa. Offline funzionano le schede già aperte, la lettura delle foto, le schede viaggio e, con Premium, il catalogo scaricato.'),
]
PAGES['sicurezza-privacy']['body'] = (
    S("I tuoi dati in un colpo d'occhio", '<div class="who infog">' + ''.join(
        f'<div class="infob"><span class="em">{svg(e)}</span><h3>{E(h)}</h3><p>{E(d)}</p></div>' for e, h, d in INFO) + '</div>')
    + PAGES['sicurezza-privacy']['body']
    + S('Perché ci tengo così tanto', """<p>Nel mio lavoro mi occupo di cybersecurity e protezione dei dati: valuto rischi, verifico controlli e aiuto le organizzazioni ad adeguarsi a norme come il GDPR. Ho progettato Celì con lo stesso metodo. Prima di raccogliere un dato mi chiedo se serve davvero; se serve, lo tengo sul telefono quando possibile; se deve arrivare al server, lo proteggo con regole di accesso e lo conservo solo per il tempo necessario.</p><p>— Maria Luisa Mele, <a href="/chi-sono/">fondatrice di Celì</a></p>""")
    + fonti('gdpr', 'garante'))

PAGES['chi-sono']['body'] += S('Le tappe di Celì', """<ul>
<li><strong>2026:</strong> l'idea, nata dalle difficoltà di chi fa la spesa con la celiachia, e il primo prototipo dello scanner.</li>
<li><strong>Le prime prove:</strong> Celì si apre al lattosio, al vegano, ai 14 allergeni, agli zuccheri e alla famiglia.</li>
<li><strong>Dicembre 2026:</strong> il sito celiapp.it, la community su Telegram e la ricerca dei primi 40 tester.</li>
<li><strong>Prossima tappa:</strong> l'uscita su Google Play e App Store.</li>
</ul>""")

FAQ.insert(1, ('In generale', [
    ('Posso usare Celì anche se non ho intolleranze alimentari?', 'Sì. Celì serve anche a chi vuole semplicemente sapere cosa compra: zuccheri e carboidrati, additivi, grado di lavorazione, valutazione nutrizionale indicativa e avvisi sui richiami alimentari.'),
    ('Qual è la differenza tra allergia e intolleranza alimentare?', "In un'allergia reagisce il sistema immunitario, anche a quantità minime: per questo contano anche le tracce. In un'intolleranza, come quella al lattosio, il disturbo dipende di solito dalla quantità. Per una diagnosi serve il medico; in Celì i due casi hanno profili e regole separati."),
]))
FAQ[2][1].extend([
    ('Cosa succede quando un produttore modifica gli ingredienti?', "La scheda si aggiorna quando il database riceve i nuovi dati, da Open Food Facts o dalla community. Se il punteggio cambia, nella scheda trovi la cronologia. Fino ad allora fa fede l'etichetta che hai in mano: se è diversa, puoi aggiornare il prodotto dall'app."),
    ('Come vengono aggiornati i valori nutrizionali?', 'Arrivano da Open Food Facts e dalla community; un valore inserito da un utente viene pubblicato quando una seconda persona inserisce lo stesso dato. Il catalogo viene aggiornato ogni settimana.'),
])
FAQ[3][1].extend([
    ('Come vengono riconosciuti gli ingredienti di origine animale?', 'Celì cerca gli ingredienti sicuramente animali, anche con nomi meno evidenti o sigle E, e segnala quelli che possono avere origine animale o vegetale, come aromi o mono- e digliceridi. Una certificazione o una dichiarazione del produttore pesano più della deduzione.'),
    ('Come vengono gestiti i richiami relativi a specifici lotti?', "Celì ti avvisa quando un richiamo riguarda un prodotto che hai salvato, ma non conosce il lotto della tua confezione. Apri l'avviso ufficiale e confronta lotto e scadenza con quelli stampati sul prodotto."),
])
_tutte = [qa for _, g in FAQ for qa in g]
PAGES['faq']['body'] = '<div class="faq">' + ''.join(f'<h2>{E(ti)}</h2>' + ''.join(f'<details><summary>{E(q)}</summary><p>{a}</p></details>' for q, a in g) for ti, g in FAQ) + '</div>'
PAGES['faq']['ld_extra'] = [faq_ld(_tutte)]

PAGES['locali'] = dict(
    title='Ristoranti e locali con opzioni senza glutine – Celì',
    desc="Trova ristoranti, pizzerie, bar e gelaterie con opzioni senza glutine vicino a te, con le recensioni della community e i filtri per aperto ora e consegna.",
    h1='Trova un locale adatto alle tue esigenze',
    lead="Mangiare fuori con la celiachia o un'intolleranza richiede fiducia. Celì ti mostra i locali con opzioni senza glutine vicino a te e le esperienze di chi ci è già stato.",
    crumb='Locali senza glutine',
    body=S('Come funziona la ricerca', """<ul>
<li><strong>Vicino a te:</strong> aprendo la sezione Locali, Celì usa la tua posizione approssimativa per mostrarti i locali intorno. Le coordinate servono solo per la ricerca e non vengono conservate.</li>
<li><strong>Filtri:</strong> tipo di cucina, aperto ora, consegna a domicilio e asporto, quando il locale ha questi dati.</li>
<li><strong>Scheda del locale:</strong> orari, telefono, sito e indicazioni stradali con un tocco.</li>
</ul>""") +
    S('Che locali trovi', """<p>Ristoranti, pizzerie, bar, gelaterie e pasticcerie con opzioni senza glutine, compresi quelli interamente senza glutine. I dati vengono da OpenStreetMap, la mappa libera costruita dai volontari, e dalle segnalazioni della community di Celì, che controllo prima della pubblicazione. Puoi proporre un locale che manca direttamente dall'app.</p>""") +
    S('Le recensioni della community', """<p>Chi ha mangiato in un locale può lasciare una recensione su ciò che conta davvero: attenzione alla contaminazione, preparazione del personale, scelta di piatti. Le recensioni inappropriate si possono segnalare e vengono moderate.</p>""") +
    S('I limiti', """<p>I locali elencati non sono certificati da Celì né dall'Associazione Italiana Celiachia: la presenza di opzioni senza glutine è segnalata da terzi e può cambiare. Prima di ordinare, chiedi sempre al personale come vengono preparati i piatti.</p>""") +
    S('Locali città per città', "<!-- celi:citta --><p>L'elenco delle città viene pubblicato e aggiornato ogni settimana.</p><!-- /celi:citta -->") +
    S('In viaggio', """<p>Fuori dall'Italia usa le <a href="/celiachia/">schede viaggio in 11 lingue</a> per spiegare le tue esigenze al ristorante, anche senza connessione. Altre risposte nelle <a href="/faq/">domande frequenti</a>.</p>""") + fonti('osm'),
)

ARTICOLI = [
    dict(slug='scanner-alimentare-affidabile', data='2026-12-11',
         title='Come funziona uno scanner alimentare e quanto è affidabile?',
         desc="Cosa c'è davvero dietro il codice a barre, da dove arrivano i dati di un'app alimentare e quali limiti conoscere per usarla bene.",
         lead="Inquadri il codice a barre e in un secondo hai ingredienti e valutazioni. Ma da dove arrivano queste informazioni, e quanto puoi fidarti?",
         body=S('Il codice a barre non contiene gli ingredienti', """<p>Il codice EAN stampato sulla confezione è un numero che identifica il prodotto, assegnato secondo gli standard GS1: non contiene ingredienti né valori nutrizionali. Lo scanner legge il numero e lo usa come chiave per cercare il prodotto in un database. La qualità del risultato dipende quindi da una sola domanda: quanto sono completi e aggiornati i dati associati a quel numero?</p>""") +
         S('Da dove arrivano i dati', """<p>Le app alimentari usano di solito una o più di queste fonti:</p><ul>
<li><strong>Database aperti</strong>, come Open Food Facts, alimentati da volontari che fotografano e trascrivono le etichette.</li>
<li><strong>Fonti istituzionali</strong>, come il Registro nazionale degli alimenti senza glutine del Ministero della Salute.</li>
<li><strong>Dati dei produttori</strong> e contributi degli utenti dell'app stessa.</li></ul>
<p>Ognuna ha punti di forza e limiti: un database aperto copre moltissimi prodotti ma può avere schede incomplete; una fonte istituzionale è affidabile ma copre un ambito preciso.</p>""") +
         S('I limiti da conoscere', """<ul>
<li><strong>Le ricette cambiano.</strong> Un produttore può modificare gli ingredienti, e il database se ne accorge solo dopo.</li>
<li><strong>Le schede possono essere incomplete:</strong> un ingrediente trascritto male o una dicitura mancante cambiano la valutazione.</li>
<li><strong>Le contaminazioni non dichiarate</strong> non si vedono in nessuna etichetta, e quindi in nessuna app.</li>
<li><strong>Un algoritmo deduce, non verifica.</strong> Se un prodotto "sembra" privo di un ingrediente, non è detto che il produttore lo garantisca.</li></ul>""") +
         S('Come usarlo bene', """<p>Uno scanner è utile per scartare in fretta i prodotti incompatibili e per orientarti tra quelli possibili. Per l'ultima parola vale l'etichetta che hai in mano. Preferisci le app che ti dicono <em>perché</em> danno un certo risultato e da quale fonte: è il motivo per cui Celì affianca a ogni valutazione un <a href="/indice-affidabilita/">indice di affidabilità</a> con i motivi elencati uno per uno.</p>""") + fonti('gs1', 'off', 'min', 'r1169')),
    dict(slug='puo-contenere-tracce', data='2026-12-11',
         title='Cosa significa "può contenere tracce di"?',
         desc="La dicitura sulle possibili tracce di allergeni: cosa dice la legge, cosa significa per chi ha un'allergia o un'intolleranza e perché la sua assenza non è una garanzia.",
         lead="È una delle frasi più comuni sulle confezioni, e una delle più fraintese. Ecco cosa indica davvero e cosa no.",
         body=S("Un'indicazione volontaria", """<p>Il Regolamento (UE) n. 1169/2011 obbliga a indicare gli allergeni presenti come ingredienti, evidenziandoli nella lista. La dicitura "può contenere tracce di" è diversa: segnala un <strong>rischio di contaminazione</strong> durante la produzione, per esempio perché sulla stessa linea si lavora anche un altro prodotto. Rientra tra le informazioni fornite volontariamente, che per legge non devono essere ingannevoli né ambigue.</p>""") +
         S('Cosa significa, in pratica', """<ul>
<li>Non significa che l'allergene ci sia: significa che il produttore non può escluderlo.</li>
<li>Non indica una quantità: non esiste una soglia europea unica che stabilisca quando usarla.</li>
<li>La sua <strong>assenza</strong> non garantisce l'assenza dell'allergene: alcuni produttori la usano più di altri.</li></ul>""") +
         S('Allergia, intolleranza e celiachia', """<p>Per chi ha un'allergia alimentare anche quantità minime possono essere un problema: le tracce vanno prese sul serio, e il comportamento giusto va concordato con l'allergologo. Nell'intolleranza al lattosio il disturbo dipende di solito dalla quantità, e le tracce da contaminazione sono minime. Per il glutine, la dicitura "senza glutine" ha invece un significato preciso: il Regolamento di esecuzione (UE) n. 828/2014 la consente solo se il prodotto contiene al massimo 20 mg/kg di glutine.</p>""") +
         S('Come la tratta Celì', """<p>Celì mostra sempre gli avvisi di tracce e li considera nell'<a href="/indice-affidabilita/">indice di affidabilità</a>: per gli allergeni portano il prodotto a un livello di attenzione, per il lattosio pesano meno. Trovi i 14 allergeni nella pagina dedicata alle <a href="/allergie-alimentari/">allergie alimentari</a>.</p>
<div class="callout"><p>Questo articolo spiega le norme sull'etichettatura e non è un consiglio medico: per la tua situazione rivolgiti al medico o all'allergologo.</p></div>""") + fonti('r1169', 'r828')),
    dict(slug='app-alimentari-privacy', data='2026-12-11',
         title='App alimentari e privacy: dove finiscono i tuoi dati?',
         desc="Allergie, intolleranze e abitudini alimentari possono rivelare molto sulla tua salute. Cosa controllare prima di installare un'app alimentare.",
         lead="Un'app che conosce le tue allergie e la tua spesa sa molto di te. Ecco perché questi dati meritano attenzione e cosa verificare prima di affidarli a qualcuno.",
         body=S('Dati alimentari, dati delicati', """<p>Un'intolleranza, un'allergia o la celiachia sono informazioni sulla salute. Il GDPR le considera <strong>categorie particolari di dati</strong>, con regole più severe per il loro trattamento. Anche dati in apparenza innocui, come la lista della spesa o i prodotti scansionati, se raccolti nel tempo possono far intuire abitudini, condizioni di salute o la composizione di una famiglia.</p>""") +
         S('Cinque domande da farsi prima di installare', """<ol>
<li><strong>Serve un account con nome ed email?</strong> Se l'app funziona anche senza, è un buon segno.</li>
<li><strong>Dove restano i miei dati?</strong> Le informazioni conservate sul telefono non viaggiano verso server di terzi.</li>
<li><strong>Ci sono pubblicità o strumenti di tracciamento?</strong> La pubblicità profilata vive di dati.</li>
<li><strong>Chi sono i fornitori?</strong> Un'informativa seria li elenca, con il ruolo e il paese.</li>
<li><strong>Posso cancellare tutto da solo?</strong> La cancellazione dovrebbe essere a portata di mano, nell'app.</li></ol>""") +
         S('Come ho risposto io con Celì', """<p>Celì funziona senza registrazione nominativa, tiene sul telefono intolleranze, profili della famiglia e buoni SSN, legge le foto sul dispositivo e non ha pubblicità profilata. Tutto si cancella da <strong>Altro → Privacy e dati</strong>. I dettagli sono nella pagina <a href="/sicurezza-privacy/">sicurezza e privacy</a> e nell'<a href="/privacy.html">informativa</a>.</p>""") + fonti('gdpr', 'garante')),
]


def _fmt(d):
    return datetime.date.fromisoformat(d).strftime('%d/%m/%Y')


PAGES['richiami-alimentari']['body'] += fonti('richiami')
PAGES['sicurezza-privacy']['body'] = PAGES['sicurezza-privacy']['body'].replace('<section><h2>Fonti</h2>', '''<section id="sgsi"><h2>Un sistema di gestione della sicurezza</h2>
<p>La sicurezza di Celì è organizzata secondo i requisiti della norma <strong>ISO/IEC 27001:2022</strong>: politica di sicurezza, valutazione dei rischi, dichiarazione di applicabilità dei controlli, gestione degli incidenti, continuità operativa, controllo dei fornitori, audit e riesame annuali. Celì <strong>non è ancora certificata</strong>: la certificazione richiede la verifica di un ente accreditato.</p>
<p>Celì non rientra oggi nel decreto NIS (D.Lgs. 138/2024, recepimento della direttiva NIS2), ma ne applica volontariamente le misure di gestione del rischio e prepara la procedura di notifica degli incidenti. I controlli tecnici più importanti girano in automatico ogni settimana.</p></section>
<section><h2>Fonti</h2>''', 1)
PAGES['sicurezza-privacy']['body'] = PAGES['sicurezza-privacy']['body'].replace('<section><h2>Fonti</h2>', '''<section id="vulnerabilita"><h2>Hai trovato una vulnerabilità?</h2>
<p>Se scopri un problema di sicurezza nell'app, nel sito o nei servizi di Celì, scrivimi a <a href="mailto:supporto@celiapp.it?subject=Segnalazione%20di%20sicurezza">supporto@celiapp.it</a> con oggetto "Segnalazione di sicurezza". Ti rispondo entro 7 giorni.</p>
<ul>
<li>Descrivi il problema e come riprodurlo; non includere dati personali di altre persone.</li>
<li>Non accedere, modificare o cancellare dati che non sono tuoi, non degradare il servizio e non usare tecniche di ingegneria sociale.</li>
<li>Dammi il tempo di correggere prima di rendere pubblico il problema.</li>
</ul>
<p>Chi segnala in buona fede seguendo queste regole non riceverà da me alcuna azione legale, e se vuoi verrai ringraziato pubblicamente. Le informazioni tecniche sono anche in <a href="/.well-known/security.txt">security.txt</a>.</p></section>
<section><h2>Fonti</h2>''', 1)
if CAFFE:
    PAGES['chi-sono']['body'] += S('Sostieni Celì', f'<p>Celì è gratuita e senza pubblicità. Se ti è utile e vuoi aiutarmi a coprire i costi, puoi offrirmi un caffè: è facoltativo e l\'app resta gratis per tutti.</p>{caffe_btn()}')
PAGES['chi-sono']['body'] += S('Seguimi', f'<p><a href="{LINKEDIN_PERSONALE}" target="_blank" rel="noopener">Il mio profilo LinkedIn</a> · <a href="{LINKEDIN}" target="_blank" rel="noopener">Celì su LinkedIn</a> · <a href="https://www.instagram.com/celiapp.it/" target="_blank" rel="noopener">Instagram @celiapp.it</a> · <a href="https://t.me/celiapp_it" target="_blank" rel="noopener">Community Telegram</a></p>') if LINKEDIN else ''

def _mail(oggetto):
    from urllib.parse import quote
    return f'mailto:supporto@celiapp.it?subject={quote("Collaborazione – " + oggetto)}'


COLLAB = [
    ('handshake', 'Associazioni e community', 'Associazioni di pazienti, gruppi di celiaci, allergici, intolleranti, vegani e persone con diabete: per far conoscere Celì, raccogliere segnalazioni e migliorare insieme le informazioni.', 'Associazione'),
    ('stethoscope', 'Dietisti, nutrizionisti e medici', 'Revisione dei contenuti del blog e delle pagine che parlano di salute, suggerimenti sulle regole di valutazione, materiali per i pazienti.', 'Professionista sanitario'),
    ('utensils', 'Ristoranti e locali', 'Locali con opzioni senza glutine o per altre esigenze: per comparire con dati corretti, orari e contatti aggiornati.', 'Locale'),
    ('factory', 'Produttori e distribuzione', 'Schede prodotto complete e aggiornate: ingredienti, allergeni, certificazioni e valori nutrizionali, direttamente dalla fonte.', 'Produttore'),
    ('news', 'Stampa, blog e creator', 'Articoli, interviste, recensioni dell\'app e contenuti sui social. Puoi usare i materiali qui sotto.', 'Stampa'),
    ('graduation', 'Università e progetti di ricerca', 'Tesi, progetti su alimentazione, accessibilità, privacy e tecnologie inclusive, iniziative sull\'innovazione digitale.', 'Università'),
]
PAGES['cookie'] = dict(
    title='Cookie policy – Celì',
    desc="Celì non usa cookie di profilazione né di statistica: sul sito ci sono solo cookie tecnici di sicurezza, per questo non c'è un banner.",
    h1='Cookie policy',
    lead="In breve: celiapp.it non usa cookie di profilazione, pubblicità o statistiche. Ci sono solo cookie tecnici di sicurezza, che non servono a riconoscerti. Per questo non trovi nessun banner da accettare.",
    crumb='Cookie',
    body=S('Cosa sono i cookie', """<p>I cookie sono piccoli file che un sito salva nel browser. Strumenti simili sono il <em>local storage</em> e gli identificativi dei dispositivi. Le regole sono quelle della direttiva ePrivacy (art. 122 del Codice privacy) e delle <a href="https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876" target="_blank" rel="noopener">Linee guida cookie del Garante privacy (10 giugno 2021)</a>: i cookie tecnici non richiedono consenso, quelli di profilazione e di statistica di terze parti sì.</p>""") +
    S('Cookie che usa celiapp.it', """<table><tr><th>Nome</th><th>Di chi</th><th>A cosa serve</th><th>Durata</th><th>Tipo</th></tr>
<tr><td><code>__cf_bm</code></td><td>Cloudflare</td><td>Distingue le persone dai programmi automatici che attaccano il sito. Non contiene un tuo identificativo e non serve a tracciarti.</td><td>30 minuti</td><td>Tecnico, di sicurezza</td></tr>
<tr><td><code>cf_clearance</code></td><td>Cloudflare</td><td>Ricorda che hai superato una verifica antibot (per esempio nel modulo per diventare tester), così non te la ripropone subito.</td><td>Fino a 24 ore</td><td>Tecnico, di sicurezza</td></tr>
</table>
<p>Questi cookie compaiono solo quando servono per proteggere il sito, e potresti non trovarne nessuno. Sono descritti nella <a href="https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/" target="_blank" rel="noopener">documentazione dei cookie di Cloudflare</a>.</p>""") +
    S('Cosa non usiamo', """<ul>
<li>Nessun cookie di <strong>pubblicità o profilazione</strong>.</li>
<li>Nessuno strumento di <strong>statistica</strong> come Google Analytics, e nessun pixel di social network.</li>
<li>Nessun contenuto incorporato da terze parti (video, mappe, pulsanti social): i link a Instagram, LinkedIn e Telegram sono semplici collegamenti e non caricano nulla finché non ci clicchi.</li>
<li>I caratteri e le librerie sono ospitati su celiapp.it, senza richieste a Google Fonts o ad altri servizi esterni.</li>
</ul>""") +
    S("L'app Celì", """<p>L'app non usa cookie. Sul telefono salva le tue preferenze, i profili e i dati che scegli di tenere sul dispositivo: è memoria tecnica, necessaria a far funzionare l'app. Cosa arriva ai nostri server è spiegato nell'<a href="/privacy.html">informativa privacy</a>.</p>""") +
    S('Area riservata', """<p>Il pannello di amministrazione, usato solo dalla titolare, salva nel browser la sessione di accesso e alcune impostazioni (per esempio il tema chiaro o scuro). Sono strumenti tecnici necessari al servizio richiesto.</p>""") +
    S('Come cancellarli', """<p>Puoi cancellare o bloccare i cookie dalle impostazioni del browser. Se blocchi quelli di Cloudflare, il sito funziona lo stesso ma la verifica antibot potrebbe ripresentarsi più spesso.</p>
<p>Titolare: Maria Luisa Mele. Per domande scrivi a <a href="mailto:supporto@celiapp.it">supporto@celiapp.it</a>. Ultimo aggiornamento: 11 dicembre 2026.</p>"""),
)

PAGES['collaborazioni'] = dict(
    title='Collaborazioni con Celì: associazioni, professionisti, locali e stampa',
    desc="Collabora con Celì: associazioni, dietisti e nutrizionisti, ristoranti, produttori, stampa e università. Le regole di indipendenza e i materiali per la stampa.",
    h1='Collaboriamo?',
    lead="Celì cresce grazie a chi conosce davvero le esigenze alimentari. Se rappresenti un'associazione, sei un professionista, gestisci un locale, produci alimenti o racconti il cibo e la tecnologia, scrivimi.",
    crumb='Collaborazioni',
    body=S('Con chi collaboro', '<div class="who infog">' + ''.join(
        f'<div class="infob"><span class="em">{svg(e)}</span><h3>{E(h)}</h3><p>{E(d)}</p><p style="margin-top:10px"><a class="more" href="{_mail(o)}">Scrivimi</a></p></div>' for e, h, d, o in COLLAB) + '</div>') +
    S('Le regole che non cambiano', """<ul>
<li><strong>I punteggi non si comprano.</strong> Nessuna collaborazione, sponsorizzazione o accordo commerciale può cambiare l'indice di affidabilità di un prodotto o la posizione di un locale. Le regole sono pubbliche nella pagina sull'<a href="/indice-affidabilita/">indice di affidabilità</a>.</li>
<li><strong>I dati dei produttori sono benvenuti, ma verificabili:</strong> valgono le stesse regole di tutte le altre fonti, e l'etichetta resta il riferimento.</li>
<li><strong>Trasparenza:</strong> ogni contenuto realizzato in collaborazione o con un compenso viene dichiarato come tale. Se in futuro Celì userà link di affiliazione, saranno sempre segnalati.</li>
<li><strong>Privacy:</strong> nessuna collaborazione prevede la cessione dei dati di chi usa l'app. Mai.</li>
<li><strong>Nessuna certificazione:</strong> Celì non certifica prodotti né locali e non è affiliata all'Associazione Italiana Celiachia né all'Associazione Italiana Latto-Intolleranti (AILI).</li>
</ul>""") +
    S('Materiali per la stampa', """<p>Puoi usare questi materiali per parlare di Celì, senza modificarli e citando il sito <a href="/">celiapp.it</a>.</p>
<ul>
<li><a href="/img/icon.png" download>Logo dell'app (PNG)</a></li>
<li><a href="/img/celi-anteprima-social.jpg" download>Immagine di presentazione 1200×630 (JPG)</a></li>
<li>Schermate: <a href="/img/scan.jpg" download>scansione</a> · <a href="/img/risultato.jpg" download>risultato</a> · <a href="/img/registro.jpg" download>Registro nazionale</a></li>
<li><a href="/img/maria-luisa-mele-founder-celi.webp" download>Foto della fondatrice</a></li>
</ul>
<h3>Celì in breve</h3>
<p>Celì è un'app italiana gratuita per la spesa consapevole, per Android e iPhone. Inquadrando il codice a barre mostra ingredienti, allergeni, glutine, lattosio, zuccheri e carboidrati, con un indice di affidabilità che spiega su quali informazioni si basa ogni valutazione. È pensata per chi è celiaco, intollerante, allergico, vegano o ha il diabete e per le famiglie con esigenze diverse, e funziona senza registrazione nominativa. È ideata e sviluppata da <a href="/chi-sono/">Maria Luisa Mele</a>, esperta di cybersecurity e protezione dei dati.</p>""") +
    S('Contatti', f"""<p>Scrivi a <a href="mailto:supporto@celiapp.it">supporto@celiapp.it</a> indicando chi sei e che tipo di collaborazione hai in mente: rispondo personalmente. Mi trovi anche su <a href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a> e nel <a href="https://t.me/celiapp_it" target="_blank" rel="noopener">gruppo Telegram</a>.</p>"""),
)

# ---- Articoli aggiunti l'11/12/2026 ----
ARTICOLI += [
    dict(slug='leggere-etichette-alimentari', data='2026-12-11',
         title='Come leggere le etichette alimentari al supermercato',
         desc="Cosa deve esserci per legge su ogni confezione, in che ordine leggere le informazioni e quali dettagli fanno davvero la differenza.",
         lead="Un'etichetta contiene più informazioni di quanto sembri. Sapere dove guardare fa risparmiare tempo e qualche brutta sorpresa.",
         body=S('Cosa deve esserci per legge', """<p>Il Regolamento (UE) n. 1169/2011 elenca le informazioni obbligatorie sui prodotti confezionati. Le principali sono:</p><ul>
<li><strong>Denominazione</strong> dell'alimento: dice cosa è davvero, al di là del nome di fantasia.</li>
<li><strong>Elenco degli ingredienti</strong>, in ordine di peso decrescente: il primo è quello presente in quantità maggiore.</li>
<li><strong>Allergeni</strong> evidenziati nell'elenco degli ingredienti, per esempio in grassetto.</li>
<li><strong>Quantità di alcuni ingredienti</strong>, in percentuale, quando sono nel nome o nelle immagini (per esempio "biscotti al cioccolato").</li>
<li><strong>Quantità netta</strong>, <strong>data di scadenza o termine minimo di conservazione</strong>, condizioni di conservazione e d'uso.</li>
<li><strong>Nome e indirizzo</strong> del responsabile e, quando richiesto, il paese di origine.</li>
<li><strong>Dichiarazione nutrizionale</strong> per 100 g o 100 ml: energia, grassi, grassi saturi, carboidrati, zuccheri, proteine, sale.</li></ul>""") +
         S('In che ordine leggere', """<ol>
<li><strong>Gli allergeni e le diciture che ti riguardano</strong> ("senza glutine", "senza lattosio", "può contenere tracce di").</li>
<li><strong>I primi tre ingredienti</strong>: raccontano di cosa è fatto davvero il prodotto.</li>
<li><strong>La tabella nutrizionale per 100 g</strong>: è l'unico modo per confrontare prodotti diversi, perché le porzioni cambiano da marca a marca.</li>
<li><strong>La data</strong>: "da consumarsi entro" è una scadenza da rispettare; "da consumarsi preferibilmente entro" indica fino a quando il prodotto mantiene le sue qualità, ma spesso resta consumabile anche dopo, se ben conservato.</li></ol>""") +
         S('Gli errori più comuni', """<ul>
<li><strong>Fidarsi del fronte della confezione</strong>: immagini e slogan non sono l'elenco degli ingredienti.</li>
<li><strong>Confrontare le porzioni invece dei 100 g</strong>.</li>
<li><strong>Dare per scontato che la ricetta non cambi</strong>: anche un prodotto comprato da anni va ricontrollato ogni tanto.</li></ul>
<p>Celì legge per te ingredienti, allergeni e tabella nutrizionale e ti dice <a href="/indice-affidabilita/">quanto puoi fidarti</a> del risultato. Per l'ultima parola, vale sempre l'etichetta che hai in mano.</p>""") + fonti('r1169', 'r1924')),
    dict(slug='riconoscere-lattosio-ingredienti', data='2026-12-11',
         title='Come riconoscere il lattosio nella lista degli ingredienti',
         desc="I nomi con cui il lattosio compare in etichetta, il significato di \"senza lattosio\" e \"naturalmente privo\" e le differenze con l'allergia al latte.",
         lead="Il lattosio non si trova solo nei latticini. Ecco come scovarlo nella lista degli ingredienti e come leggere le diciture.",
         body=S('Dove si nasconde', """<p>Il lattosio è lo zucchero del latte, quindi è presente in tutti gli ingredienti che derivano dal latte. In etichetta il latte è un allergene e va sempre evidenziato, ma può comparire con molti nomi:</p><ul>
<li>latte, latte in polvere, latte scremato, latticello;</li>
<li>siero di latte e siero in polvere;</li>
<li>panna, burro, yogurt, formaggi freschi;</li>
<li>lattosio stesso, aggiunto per esempio in salumi, dolci, sughi pronti e prodotti da forno.</li></ul>
<p>Attenzione a non confondere: <strong>lattato</strong> (per esempio lattato di calcio) e <strong>acido lattico</strong> nonostante il nome non contengono lattosio.</p>""") +
         S('Le diciture in etichetta', """<ul>
<li><strong>"Senza lattosio"</strong>: in Italia, secondo le indicazioni del Ministero della Salute, indica un prodotto con meno di 0,1 g di lattosio per 100 g o 100 ml.</li>
<li><strong>"Naturalmente privo di lattosio"</strong>: un prodotto che per sua natura ne contiene pochissimo, come i formaggi a lunga stagionatura (Parmigiano Reggiano, Grana Padano).</li>
<li><strong>"Può contenere tracce di latte"</strong>: per l'intolleranza le quantità da contaminazione sono di solito minime; per l'allergia al latte vanno prese sul serio.</li></ul>""") +
         S('Intolleranza e allergia', """<p>Chi è intollerante reagisce allo zucchero del latte, in base alla quantità. Chi è allergico reagisce alle proteine del latte, anche in tracce: per questo un prodotto "senza lattosio" può non essere adatto a un allergico. In Celì sono due profili diversi, con regole diverse, come spiegato nella pagina sull'<a href="/intolleranza-lattosio/">intolleranza al lattosio</a>.</p>
<div class="callout"><p>Questo articolo spiega come leggere le etichette e non sostituisce il parere del medico o del dietista.</p></div>""") + fonti('r1169', 'min')),
    dict(slug='capire-se-prodotto-vegano', data='2026-12-11',
         title='Come capire se un prodotto è vegano',
         desc="Ingredienti di origine animale poco evidenti, additivi da controllare, dichiarazioni e certificazioni: come leggere un'etichetta da vegani.",
         lead="Non basta che un prodotto non contenga carne o latte. Alcuni ingredienti di origine animale hanno nomi che non lo lasciano intuire.",
         body=S('Cosa dice la legge', """<p>Nell'Unione Europea non esiste ancora una definizione di legge di "vegano" per l'etichettatura degli alimenti: il Regolamento (UE) n. 1169/2011 prevede che la Commissione possa adottarla, ma finora non l'ha fatto. Le diciture "vegano" o "100% vegetale" sono quindi dichiarazioni volontarie del produttore, che non devono essere ingannevoli. Alcuni marchi privati di certificazione applicano regole proprie e controlli.</p>""") +
         S('Ingredienti di origine animale poco evidenti', """<ul>
<li><strong>Gelatina</strong> (caramelle gommose, dolci, alcuni yogurt).</li>
<li><strong>Carminio o cocciniglia</strong>, E120, un colorante rosso ottenuto da insetti.</li>
<li><strong>Lanolina</strong>, da cui spesso si ricava la <strong>vitamina D3</strong>.</li>
<li><strong>Caseina, siero, lattosio</strong>: derivati del latte.</li>
<li><strong>Albumina, lisozima</strong>: derivati dell'uovo.</li>
<li><strong>Gommalacca</strong>, E904, usata per lucidare confetti e frutta.</li></ul>""") +
         S('Gli ingredienti ambigui', """<p>Alcuni ingredienti possono avere origine vegetale o animale, e l'etichetta spesso non lo dice: <strong>mono- e digliceridi degli acidi grassi</strong> (E471), <strong>aromi</strong>, alcuni <strong>emulsionanti</strong>. Senza una dichiarazione del produttore non si può sapere: in questi casi Celì segnala il prodotto come "probabile", non come vegano, e lo spiega nella pagina sull'<a href="/alimentazione-vegana/">alimentazione vegana</a>.</p>
<p>Le tracce di latte o uova dovute alla contaminazione non rendono un prodotto non vegano per ingredienti, ma possono contare per chi ha anche un'allergia.</p>""") + fonti('r1169')),
    dict(slug='zuccheri-carboidrati-differenza', data='2026-12-11',
         title='Zuccheri e carboidrati: qual è la differenza?',
         desc="Cosa indicano le due righe della tabella nutrizionale, perché \"di cui zuccheri\" è dentro i carboidrati e cosa significano le diciture sugli zuccheri.",
         lead="Nella tabella nutrizionale \"carboidrati\" e \"di cui zuccheri\" stanno uno sotto l'altro per un motivo preciso. Ecco come leggerli.",
         body=S('Le definizioni di legge', """<p>Il Regolamento (UE) n. 1169/2011 definisce in modo preciso le voci della tabella nutrizionale:</p><ul>
<li><strong>Carboidrati</strong>: tutti i carboidrati metabolizzati dall'organismo, compresi i polioli. Comprendono amidi e zuccheri.</li>
<li><strong>Zuccheri</strong> ("di cui zuccheri"): tutti i monosaccaridi e disaccaridi presenti, esclusi i polioli. Sono una parte dei carboidrati.</li></ul>
<p>Gli zuccheri in tabella comprendono sia quelli aggiunti sia quelli naturalmente presenti, come il lattosio del latte o il fruttosio della frutta.</p>""") +
         S('Le diciture sugli zuccheri', """<p>Il Regolamento (CE) n. 1924/2006 stabilisce quando si possono usare alcune frasi:</p><ul>
<li><strong>"Senza zuccheri"</strong>: al massimo 0,5 g per 100 g o 100 ml.</li>
<li><strong>"A basso contenuto di zuccheri"</strong>: al massimo 5 g per 100 g, o 2,5 g per 100 ml nelle bevande.</li>
<li><strong>"Senza zuccheri aggiunti"</strong>: nessuno zucchero o alimento usato per il suo potere dolcificante è stato aggiunto; se ci sono zuccheri naturalmente presenti, l'etichetta deve segnalarlo.</li></ul>""") +
         S('Come usarli', """<p>Per confrontare due prodotti guarda sempre i valori per 100 g. Se conti i carboidrati del pasto, il dato che ti serve è la riga dei carboidrati, non solo quella degli zuccheri. Celì mostra entrambi e con il <a href="/conteggio-carboidrati/">conta carboidrati</a> somma i valori dei prodotti che metti nel piatto.</p>
<div class="callout"><p>Le decisioni sulla terapia, come le dosi di insulina, spettano a te e al diabetologo: Celì riporta i valori dell'etichetta e non calcola dosi.</p></div>""") + fonti('r1169', 'r1924')),
    dict(slug='spesa-famiglia-esigenze-diverse', data='2026-12-11',
         title='Come organizzare la spesa per una famiglia con esigenze alimentari diverse',
         desc="Profili, lista condivisa, dispensa separata e qualche regola di casa: come fare una sola spesa quando in famiglia le esigenze sono tante.",
         lead="Un celiaco, un intollerante al lattosio, un bambino piccolo e chi mangia di tutto: con un po' di metodo la spesa resta una sola.",
         body=S('Parti dalle esigenze, non dai prodotti', """<p>Prima di scrivere la lista, metti nero su bianco cosa deve evitare ognuno: allergeni, glutine, lattosio, scelte vegane, attenzioni per i bambini. Quando un prodotto va bene per tutti, sceglilo come "base comune" e compra le alternative solo dove servono: meno doppioni, meno sprechi.</p>""") +
         S('Una lista condivisa', """<ul>
<li>Usa <strong>una sola lista</strong> che tutta la famiglia può aggiornare, così chi va al supermercato sa cosa manca.</li>
<li>Segna accanto ai prodotti <strong>per chi sono</strong>, quando non vanno bene per tutti.</li>
<li>Annota la <strong>marca esatta</strong> dei prodotti che avete già verificato: le alternative "simili" possono avere ingredienti diversi.</li></ul>""") +
         S('In dispensa e in cucina', """<ul>
<li>Riserva uno <strong>scaffale o un contenitore</strong> ai prodotti senza glutine o per allergici, per evitare scambi e contaminazioni.</li>
<li>Tieni d'occhio le <strong>scadenze</strong>: i prodotti speciali costano di più e buttarli fa male due volte.</li>
<li>Usa <strong>utensili e taglieri separati</strong> o ben lavati quando prepari piatti per chi ha la celiachia o un'allergia.</li></ul>""") +
         S('Come aiuta Celì', """<p>In Celì crei un profilo per ogni componente della famiglia e ogni prodotto viene controllato per tutti in una volta. La lista della spesa condivisa, la dispensa con le scadenze e le ricette controllate per i vostri profili sono spiegate nella pagina <a href="/famiglia/">Famiglia</a>.</p>""")),
]
BLOG_PER_PAGINA.update({
    'scanner-alimentare': ['scanner-alimentare-affidabile', 'leggere-etichette-alimentari'],
    'intolleranza-lattosio': ['riconoscere-lattosio-ingredienti', 'puo-contenere-tracce'],
    'alimentazione-vegana': ['capire-se-prodotto-vegano'],
    'conteggio-carboidrati': ['zuccheri-carboidrati-differenza'],
    'famiglia': ['spesa-famiglia-esigenze-diverse'],
})

for _a in ARTICOLI:
    PAGES['blog/' + _a['slug']] = dict(
        title=_a['title'] + ' – Celì', desc=_a['desc'], h1=_a['title'], lead=_a['lead'], crumb=_a['title'], parent=('blog', 'Blog'),
        body=_a['body'], meta=f"Pubblicato il {_fmt(_a['data'])} · Di <a href=\"/chi-sono/\">Maria Luisa Mele</a>, fondatrice di Celì",
        ld_extra=[{'@context': 'https://schema.org', '@type': 'Article', 'headline': _a['title'], 'description': _a['desc'],
                   'datePublished': _a['data'], 'dateModified': _a['data'], 'inLanguage': 'it-IT',
                   'author': {'@type': 'Person', '@id': f'{SITE}/chi-sono/#persona', 'name': 'Maria Luisa Mele'},
                   'image': f'{SITE}/img/celi-anteprima-social.jpg', 'mainEntityOfPage': f"{SITE}/blog/{_a['slug']}/"}])

PAGES['blog'] = dict(
    title='Il blog di Celì: etichette, allergeni e spesa consapevole',
    desc="Articoli per leggere meglio le etichette, capire allergeni e intolleranze, organizzare la spesa e proteggere i tuoi dati.",
    h1='Il blog di Celì', crumb='Blog',
    lead='Etichette, allergeni, spesa di famiglia e privacy, spiegati con fonti verificabili.',
    body=''.join(f'<section><h2><a href="/blog/{a["slug"]}/" style="color:inherit;text-decoration:none">{E(a["title"])}</a></h2><p>{E(a["desc"])}</p><p class="meta">{_fmt(a["data"])} · Maria Luisa Mele</p><a class="more" href="/blog/{a["slug"]}/">Leggi</a></section>' for a in ARTICOLI),
)

# ---------------------------------------------------------------------------
# Honeypot: /area-riservata/ (esca in robots.txt) e, con il guardiano attivo, i percorsi cercati dagli scanner
MIELE_SVG = """<svg viewBox="0 0 240 240" width="220" height="220" role="img" aria-label="Un vasetto di miele con il mestolo">
<defs><linearGradient id="vm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf4d"/><stop offset="1" stop-color="#e89a00"/></linearGradient>
<linearGradient id="vv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8762a"/><stop offset=".5" stop-color="#e3a052"/><stop offset="1" stop-color="#b8661f"/></linearGradient></defs>
<ellipse cx="120" cy="214" rx="78" ry="10" fill="#000" opacity=".08"/>
<path d="M52 92c0-10 8-16 18-16h100c10 0 18 6 18 16 18 18 26 40 26 64 0 34-28 58-94 58S26 190 26 156c0-24 8-46 26-64z" fill="url(#vv)"/>
<path d="M36 140c22 10 52 14 84 14s62-4 84-14c2 6 2 10 2 16 0 30-26 50-86 50S34 186 34 156c0-6 0-10 2-16z" fill="url(#vm)"/>
<rect x="58" y="62" width="124" height="24" rx="12" fill="#8a4a12"/>
<path d="M60 86c4 14 10 22 16 22s8-8 10-14c2 10 6 18 12 18s8-10 10-16c4 12 8 20 14 20s9-9 11-16c3 8 7 13 12 13 6 0 10-12 13-27z" fill="#ffc533"/>
<rect x="150" y="18" width="10" height="70" rx="5" transform="rotate(18 155 53)" fill="#a8641f"/>
<g transform="rotate(18 155 53)"><rect x="140" y="80" width="30" height="22" rx="6" fill="#a8641f"/><path d="M140 86h30M140 94h30" stroke="#7a4512" stroke-width="3"/></g>
<path d="M120 112c-14 0-24 9-24 20s10 20 24 20 24-9 24-20-10-20-24-20z" fill="#fff6dd" opacity=".9"/>
<text x="120" y="138" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="15" fill="#8a4a12">MIELE</text>
<circle cx="196" cy="54" r="7" fill="#ffd23f"/><path d="M190 52h12M190 57h12" stroke="#2a2a2a" stroke-width="2.5"/><ellipse cx="193" cy="46" rx="5" ry="4" fill="#dff3ff" opacity=".9"/><ellipse cx="200" cy="46" rx="5" ry="4" fill="#dff3ff" opacity=".9"/>
</svg>"""


def honeypot_page():
    return f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Bravo, hai trovato l'honeypot – Celì</title>
<link rel="icon" href="/img/icon.png">
<link rel="stylesheet" href="/css/sito.css?v=11">
<style>
.miele{{min-height:calc(100vh - 64px);display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,#fff7df 0%,#fff 60%);padding:40px 20px}}
.miele main{{max-width:620px;text-align:center}}
.miele h1{{font-size:clamp(34px,6vw,54px);margin:10px 0 14px}}
.miele p{{font-size:19px;color:var(--mut);margin:0 0 14px}}
.miele .ironia{{font-size:21px;color:var(--ink);font-weight:600}}
.miele svg{{filter:drop-shadow(0 18px 30px rgba(232,154,0,.25))}}
@media (prefers-reduced-motion:no-preference){{.miele svg{{animation:dondola 3.5s ease-in-out infinite;transform-origin:50% 90%}}}}
@keyframes dondola{{0%,100%{{transform:rotate(-3deg)}}50%{{transform:rotate(3deg)}}}}
</style>
</head>
<body>
<header><div class="wrap"><a class="brand" href="/"><img src="/img/icon.png" alt="" width="36" height="36">Celì</a><nav aria-label="Menu principale"><a class="btn" href="/">Torna al sito</a></nav></div></header>
<div class="miele"><main>
{MIELE_SVG}
<h1>Bravo, hai trovato l'honeypot! 🍯</h1>
<p class="ironia">Qui non c'è nessuna area riservata: solo un vasetto di miele, che almeno è naturalmente senza glutine.</p>
<p>Questa pagina esiste apposta per chi bussa alle porte che non dovrebbe. Se sei arrivato qui per curiosità, nessun problema: torna pure al sito. Se stavi cercando punti deboli, sappi che l'unica cosa che troverai è dolcezza. E un registro.</p>
<p style="font-size:15px">Le visite a questa pagina possono essere registrate per proteggere il sito, come spiegato nell'<a href="/privacy.html#sicurezza-sito">informativa privacy</a>. Hai trovato un problema vero? Segnalalo come spiegato in <a href="/sicurezza-privacy/#vulnerabilita">sicurezza e privacy</a>.</p>
<p><a class="btn" href="/">Torna su celiapp.it</a></p>
</main></div>
</body>
</html>
'''

def build():
    sito = f'<p>Il mio sito personale: <a href="{SITO_FONDATRICE}" target="_blank" rel="noopener">{SITO_FONDATRICE.replace("https://", "")}</a>.</p>' if SITO_FONDATRICE else ''
    for slug, p in PAGES.items():
        p = dict(p); p['body'] = p['body'].replace('__SITO__', sito)
        os.makedirs(f'{OUT}/{slug}', exist_ok=True)
        html_out = page(slug, **p)
        dest = f'{OUT}/{slug}/index.html'
        if slug == 'locali' and os.path.exists(dest):   # mantiene l'elenco delle città scritto da seo_pages.py
            m = re.search(r'<!-- celi:citta -->.*?<!-- /celi:citta -->', open(dest, encoding='utf-8').read(), re.S)
            if m: html_out = re.sub(r'<!-- celi:citta -->.*?<!-- /celi:citta -->', lambda _: m.group(0), html_out, flags=re.S)
        open(dest, 'w', encoding='utf-8').write(html_out)
    # intestazione e piè di pagina della homepage
    hp = f'{OUT}/index.html'
    t = open(hp, encoding='utf-8').read()
    t = re.sub(r'<!-- celi:header -->.*?<!-- /celi:header -->', lambda m: header(), t, flags=re.S)
    t = re.sub(r'<!-- celi:footer -->.*?<!-- /celi:footer -->', lambda m: footer(), t, flags=re.S)
    blog_home = ('<!-- celi:blog -->\n<section id="blog" style="padding-top:0">\n  <div class="wrap">\n    <h2>Dal blog di Celì</h2>\n    <div class="grid">'
                 + ''.join(f'<a class="feat" href="/blog/{a["slug"]}/" style="text-decoration:none;color:inherit"><p class="meta" style="margin:0">{_fmt(a["data"])}</p><h3>{E(a["title"])}</h3><p>{E(a["desc"])}</p></a>' for a in sorted(ARTICOLI, key=lambda x: x['data'], reverse=True)[:3])
                 + '</div>\n    <p style="margin-top:18px"><a class="more" href="/blog/">Tutti gli articoli</a></p>\n  </div>\n</section>\n<!-- /celi:blog -->')
    t = re.sub(r'<!-- celi:blog -->.*?<!-- /celi:blog -->', lambda m: blog_home, t, flags=re.S)
    t = re.sub(r'<!-- celi:caffe -->.*?<!-- /celi:caffe -->', lambda m: caffe_section(), t, flags=re.S)
    ts = (f'<!-- celi:turnstile --><div class="cf-turnstile" data-sitekey="{E(TURNSTILE_SITEKEY)}" data-language="it" data-theme="light" style="grid-column:1/-1"></div>'
          f'<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script><!-- /celi:turnstile -->') if TURNSTILE_SITEKEY else '<!-- celi:turnstile --><!-- /celi:turnstile -->'
    t = re.sub(r'<!-- celi:turnstile -->.*?<!-- /celi:turnstile -->', lambda m: ts, t, flags=re.S)
    open(hp, 'w', encoding='utf-8').write(t)
    # security.txt (RFC 9116): scade dopo un anno, rigenerato a ogni esecuzione
    os.makedirs(f'{OUT}/.well-known', exist_ok=True)
    scad = (datetime.date.today() + datetime.timedelta(days=360)).isoformat()
    open(f'{OUT}/.well-known/security.txt', 'w', encoding='utf-8').write(
        f'Contact: mailto:supporto@celiapp.it\nExpires: {scad}T00:00:00.000Z\nPreferred-Languages: it, en\n'
        f'Canonical: {SITE}/.well-known/security.txt\nPolicy: {SITE}/sicurezza-privacy/#vulnerabilita\n')
    os.makedirs(f'{OUT}/area-riservata', exist_ok=True)
    open(f'{OUT}/area-riservata/index.html', 'w', encoding='utf-8').write(honeypot_page())
    # pagina 404
    p404 = page('404', 'Pagina non trovata – Celì', 'La pagina che cerchi non esiste o è stata spostata.', 'Pagina non trovata',
                'La pagina che cerchi non esiste o è stata spostata. Prova dalla <a href="/">homepage</a>, dalle <a href="/faq/">domande frequenti</a> o dal <a href="/blog/">blog</a>.',
                '', crumb='Pagina non trovata')
    p404 = p404.replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"', 1)
    p404 = re.sub(r'<link rel="canonical"[^>]*>\n', '', p404)
    p404 = re.sub(r'<script type="application/ld\+json">.*?</script>', '', p404, flags=re.S)
    open(f'{OUT}/404.html', 'w', encoding='utf-8').write(p404)
    print(len(PAGES), 'pagine generate')
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from sicurezza import proteggi
    proteggi()


STATIC = [''] + [f'{s}/' for s in PAGES] + ['privacy.html', 'termini.html']

if __name__ == '__main__':
    build()
