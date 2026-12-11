"""
Controllo di sicurezza settimanale di celiapp.it (workflow "Controllo sicurezza").
Verifica: HTTPS e reindirizzamento, scadenza del certificato, regole di sicurezza su ogni pagina della sitemap,
intestazioni del guardiano, security.txt, honeypot, chiavi segrete nel codice del sito.
Manda l'esito su Telegram (segreti TELEGRAM_TOKEN, TELEGRAM_CHAT) ed esce con errore se c'è un problema grave.
"""
import datetime, html, os, re, socket, ssl, sys, glob
import requests

SITE = 'https://celiapp.it'
HDR = {'user-agent': 'celi-controllo-sicurezza/1.0'}
if os.environ.get('SCAN_KEY'):
    HDR['x-celi-scan'] = os.environ['SCAN_KEY']   # il guardiano non registra né blocca il controllo
ok, avvisi, gravi = [], [], []

def get(url, **kw):
    return requests.get(url, headers=HDR, timeout=30, **kw)

# 1. HTTPS e reindirizzamento da http
try:
    r = get('http://celiapp.it/', allow_redirects=False)
    (ok if r.status_code in (301, 308) and r.headers.get('location', '').startswith('https://') else avvisi).append(f'Reindirizzamento da http a https ({r.status_code})')
except Exception as e:
    avvisi.append(f'http://celiapp.it non risponde: {e}')

# 2. Certificato
try:
    ctx = ssl.create_default_context()
    with socket.create_connection(('celiapp.it', 443), timeout=20) as s, ctx.wrap_socket(s, server_hostname='celiapp.it') as t:
        fino = datetime.datetime.strptime(t.getpeercert()['notAfter'], '%b %d %H:%M:%S %Y %Z')
    giorni = (fino - datetime.datetime.utcnow()).days
    (ok if giorni >= 20 else gravi if giorni < 7 else avvisi).append(f'Certificato valido ancora {giorni} giorni')
except Exception as e:
    gravi.append(f'Certificato non verificabile: {e}')

# 3. Pagine della sitemap: rispondono e hanno le regole di sicurezza
try:
    urls = re.findall(r'<loc>([^<]+)</loc>', get(SITE + '/sitemap.xml').text)
    pagine = [u for u in urls if '/prodotti/' not in u][:80]
    senza, rotte = [], []
    for u in pagine:
        r = get(u)
        if r.status_code != 200: rotte.append(f'{u} ({r.status_code})')
        elif 'Content-Security-Policy' not in r.text: senza.append(u)
    (ok if not rotte else gravi).append(f'Pagine raggiungibili: {len(pagine) - len(rotte)}/{len(pagine)}' + (' · non raggiungibili: ' + ', '.join(rotte[:5]) if rotte else ''))
    (ok if not senza else gravi).append('Regole di sicurezza su tutte le pagine' if not senza else 'Pagine senza regole di sicurezza: ' + ', '.join(senza[:5]))
except Exception as e:
    gravi.append(f'Sitemap non leggibile: {e}')

# 4. Intestazioni (le aggiunge il guardiano su Cloudflare)
try:
    h = get(SITE + '/').headers
    mancano = [k for k in ('Strict-Transport-Security', 'X-Frame-Options', 'X-Content-Type-Options', 'Permissions-Policy') if k not in h]
    (ok if not mancano else avvisi).append('Intestazioni di sicurezza presenti' if not mancano else 'Intestazioni mancanti (il guardiano è attivo?): ' + ', '.join(mancano))
except Exception as e:
    avvisi.append(f'Intestazioni non verificabili: {e}')

# 5. security.txt
try:
    t = get(SITE + '/.well-known/security.txt').text
    m = re.search(r'Expires:\s*(\d{4}-\d{2}-\d{2})', t)
    giorni = (datetime.date.fromisoformat(m.group(1)) - datetime.date.today()).days if m else -1
    (ok if giorni > 30 else avvisi).append(f'security.txt valido ancora {giorni} giorni' if m else 'security.txt senza data di scadenza')
except Exception as e:
    avvisi.append(f'security.txt non leggibile: {e}')

# 6. Honeypot e percorsi sensibili
try:
    r = get(SITE + '/area-riservata/')
    (ok if 'honeypot' in r.text else avvisi).append('Honeypot attivo' if 'honeypot' in r.text else 'Honeypot non trovato')
    r = get(SITE + '/.git/config')
    (ok if '[core]' not in r.text else gravi).append('Cartella .git non esposta' if '[core]' not in r.text else 'La cartella .git è leggibile!')
except Exception as e:
    avvisi.append(f'Honeypot non verificabile: {e}')

# 7. Chiavi segrete nel codice pubblicato
SEGRETI = [r'sb_secret_[A-Za-z0-9_-]{10,}', r'service_role', r're_[A-Za-z0-9]{8,}_[A-Za-z0-9]{8,}', r'gh[pousr]_[A-Za-z0-9]{30,}', r'github_pat_[A-Za-z0-9_]{30,}',
           r'AKIA[0-9A-Z]{16}', r'-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----', r'\b\d{8,10}:AA[A-Za-z0-9_-]{30,}\b', r'expo_[A-Za-z0-9]{20,}', r'hf_[A-Za-z0-9]{30,}']
trovati = []
for f in glob.glob('docs/**/*', recursive=True):
    if os.path.isfile(f) and f.endswith(('.html', '.js', '.mjs', '.json', '.txt', '.xml', '.css')):
        testo = open(f, encoding='utf-8', errors='ignore').read()
        for p in SEGRETI:
            if re.search(p, testo): trovati.append(f'{f} ({p[:14]}…)')
(ok if not trovati else gravi).append('Nessuna chiave segreta nel sito' if not trovati else 'Possibili chiavi segrete: ' + ', '.join(trovati[:5]))

# Esito
stato = '❌ Problemi da risolvere' if gravi else '⚠️ Qualcosa da controllare' if avvisi else '✅ Tutto a posto'
righe = [f'🔎 <b>Controllo sicurezza settimanale di celiapp.it</b>', stato, '']
righe += ['❌ ' + html.escape(x) for x in gravi] + ['⚠️ ' + html.escape(x) for x in avvisi] + ['✅ ' + html.escape(x) for x in ok]
testo = '\n'.join(righe)
print(re.sub(r'<[^>]+>', '', testo))
if os.environ.get('TELEGRAM_TOKEN') and os.environ.get('TELEGRAM_CHAT'):
    requests.post(f"https://api.telegram.org/bot{os.environ['TELEGRAM_TOKEN']}/sendMessage",
                  json={'chat_id': os.environ['TELEGRAM_CHAT'], 'text': testo, 'parse_mode': 'HTML', 'disable_web_page_preview': True}, timeout=30)
sys.exit(1 if gravi else 0)
