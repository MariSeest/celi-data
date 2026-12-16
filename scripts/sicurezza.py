"""
Protezione delle pagine di celiapp.it (GitHub Pages non permette intestazioni HTTP personalizzate,
quindi le regole vanno dentro ogni pagina). Idempotente: si può rilanciare quante volte si vuole.
Lo lanciano sito_pagine.py (alla fine) e il workflow settimanale (dopo seo_pages.py).

Per ogni pagina HTML in docs/:
- Content-Security-Policy: solo script del sito e script in linea con impronta SHA-256 (niente script iniettati),
  connessioni solo verso il sito e Supabase, niente plugin, niente <base> esterni, moduli solo verso il sito.
- Referrer-Policy: nelle pagine con codici nell'indirizzo (approvazioni, consenso) e nel pannello non si invia nulla.
- Blocco dell'incorporamento in altri siti (clickjacking) per pannello e pagine di approvazione.
- Link che aprono una nuova scheda: rel="noopener noreferrer".
"""
import base64, hashlib, os, re, sys

DOCS = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs'))
SUPA = 'https://phwongvzznvsykgkfqym.supabase.co'
RISERVATE = {'admin.html', 'approva-locale.html', 'approva-segnalazione.html', 'premio.html', 'consenso.html', 'firma.html'}
CON_CODICE = {'approva-locale.html', 'approva-segnalazione.html', 'premio.html', 'consenso.html'}
INIZIO, FINE = '<!-- celi:sicurezza -->', '<!-- /celi:sicurezza -->'


def impronta(s):
    return "'sha256-" + base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode() + "'"


# Pagine generate dai dati (prodotti, categorie, città): non hanno script scritti da noi, quindi nessuno script in linea
# viene autorizzato. Se un nome preso da Open Food Facts o OpenStreetMap contenesse codice, il browser non lo esegue.
GENERATE = re.compile(r'^(prodotti|categorie)/|^locali/(?!index\.html$)')

# Card per il ristorante aperta dal QR: i dati sono solo nel "#" dell'indirizzo, quindi la pagina non deve fare
# nessuna richiesta di rete e non deve mandare il referrer. Regole più strette di tutte le altre pagine.
STRETTE = {'c.html'}
POLICY_STRETTA = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; "
                  "connect-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'none'; "
                  "form-action 'none'; upgrade-insecure-requests")


def policy(nome, html, rel=''):
    if nome in STRETTE:
        return POLICY_STRETTA
    script = ["'self'"]
    for attr, corpo in re.findall(r'<script(\s[^>]*)?>(.*?)</script>', html, re.S):
        attr = attr or ''
        if GENERATE.search(rel.replace(os.sep, '/')):
            break
        if 'src=' in attr or 'application/ld+json' in attr or not corpo.strip():
            continue
        script.append(impronta(corpo))
    connect = ["'self'", SUPA]
    img = ["'self'", 'data:', 'blob:', 'https://celiapp.it', SUPA]
    if nome == 'admin.html':
        connect += ['wss://phwongvzznvsykgkfqym.supabase.co', 'https://world.openfoodfacts.org', 'https://nominatim.openstreetmap.org']   # Nominatim: trova le coordinate di un indirizzo (locali aggiunti a mano)
    turnstile = 'challenges.cloudflare.com' in html
    if turnstile:   # antibot Cloudflare Turnstile nel modulo tester
        script.append('https://challenges.cloudflare.com'); connect.append('https://challenges.cloudflare.com')
    regole = [
        "default-src 'self'",
        'script-src ' + ' '.join(dict.fromkeys(script)),
        "style-src 'self' 'unsafe-inline'",
        'img-src ' + ' '.join(img),
        "font-src 'self'",
        'connect-src ' + ' '.join(connect),
        "frame-src 'self'" if nome == 'admin.html' else ("frame-src https://challenges.cloudflare.com" if turnstile else "frame-src 'none'"),
        "worker-src 'self'", "manifest-src 'self'",
        "object-src 'none'", "base-uri 'none'", "form-action 'self'",
        'upgrade-insecure-requests',
    ]
    return '; '.join(regole)


def proteggi_file(path):
    nome = os.path.basename(path)
    html = open(path, encoding='utf-8').read()
    if '<head>' not in html:
        return False
    html = re.sub(re.escape(INIZIO) + r'.*?' + re.escape(FINE) + r'\n?', '', html, flags=re.S)
    # link che aprono una nuova scheda
    def rel(m):
        tag = m.group(0)
        if 'rel=' in tag:
            tag = re.sub(r'rel="([^"]*)"', lambda r: 'rel="' + ' '.join(dict.fromkeys(r.group(1).split() + ['noopener', 'noreferrer'])) + '"', tag)
        else:
            tag = tag.replace('target="_blank"', 'target="_blank" rel="noopener noreferrer"')
        return tag
    html = re.sub(r'<a\s[^>]*target="_blank"[^>]*>', rel, html)
    referrer = 'no-referrer' if nome in RISERVATE or nome in STRETTE else 'strict-origin-when-cross-origin'
    blocco = [INIZIO,
              f'<meta http-equiv="Content-Security-Policy" content="{policy(nome, html, os.path.relpath(path, DOCS))}">',
              f'<meta name="referrer" content="{referrer}">']
    if nome in RISERVATE:
        blocco.append('<script src="/js/no-frame.js"></script>')
    blocco.append(FINE)
    # subito dopo <meta charset>, prima di qualsiasi altra risorsa
    m = re.search(r'<meta charset="utf-8">\s*', html, re.I)
    pos = m.end() if m else html.index('<head>') + len('<head>')
    html = html[:pos] + '\n'.join(blocco) + '\n' + html[pos:]
    open(path, 'w', encoding='utf-8').write(html)
    return True


def proteggi():
    n = 0
    for radice, _, files in os.walk(DOCS):
        if os.sep + '.' in radice[len(DOCS):]:
            continue
        for f in files:
            if f.endswith('.html') and proteggi_file(os.path.join(radice, f)):
                n += 1
    print(n, 'pagine protette')


if __name__ == '__main__':
    proteggi()
