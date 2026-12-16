"""
Carica data/registro.csv nella tabella `registro` di Supabase (sostituisce l'elenco precedente)
e annota in `registro_variazioni` i prodotti aggiunti e quelli tolti rispetto all'elenco precedente.
"""
import csv, hashlib, os, re, sys
import requests

BASE = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/registro'
KEY = os.environ['SUPABASE_SECRET_KEY']
HEAD = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal'}
if KEY.startswith('eyJ'):
    HEAD['Authorization'] = f'Bearer {KEY}'

def main(path, aggiornato):
    rows = {}
    with open(path, newline='', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            rid = hashlib.sha1(f"{r['codice']}|{r['nome']}".encode()).hexdigest()[:16]
            rows[rid] = {'id': rid, 'nome': r['nome'], 'impresa': r['impresa'], 'codice': r['codice'], 'aggiornato': aggiornato}
    # Confronto con l'elenco attuale per registrare aggiunte e rimozioni
    old = {}
    start = 0
    while True:
        r = requests.get(BASE + '?select=id,nome,impresa,codice', headers={**HEAD, 'Range': f'{start}-{start + 999}'}, timeout=120)
        r.raise_for_status(); page = r.json()
        old.update({x['id']: x for x in page})
        if len(page) < 1000: break
        start += 1000
    # Il Registro non perde un quinto dei prodotti in una settimana: se succede, il PDF è stato letto male.
    # Meglio fermarsi che togliere il badge "erogabile" a migliaia di prodotti e avvisare tutti che sono usciti.
    if old and len(rows) < len(old) * 0.8:
        sys.exit(f'Registro letto: {len(rows)} prodotti contro {len(old)} della volta scorsa. Probabile errore di lettura, non tocco niente.')
    if old:   # al primo caricamento non c'è niente da confrontare
        var = [{'nome': x['nome'], 'impresa': x['impresa'], 'codice': x['codice'], 'tipo': 'aggiunto', 'aggiornato': aggiornato}
               for k, x in rows.items() if k not in old]
        var += [{'nome': x['nome'], 'impresa': x['impresa'], 'codice': x['codice'], 'tipo': 'rimosso', 'aggiornato': aggiornato}
                for k, x in old.items() if k not in rows]
        url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/registro_variazioni'
        for i in range(0, len(var), 1000):
            requests.post(url, headers=HEAD, json=var[i:i + 1000], timeout=120).raise_for_status()
        print('Variazioni:', sum(v['tipo'] == 'aggiunto' for v in var), 'aggiunti,', sum(v['tipo'] == 'rimosso' for v in var), 'rimossi')
        try:
            avvisa_nuovi([v for v in var if v['tipo'] == 'aggiunto'])
        except Exception as e:   # le notifiche non devono bloccare il caricamento
            print('Avvisi novità non inviati:', e)
        try:
            avvisa_rientrati([v for v in var if v['tipo'] == 'aggiunto'])
        except Exception as e:
            print('Avvisi rientro non inviati:', e)
    # toglie i prodotti usciti dal Registro (così perdono anche il badge) e aggiunge/aggiorna gli altri
    tolti = [k for k in old if k not in rows]
    if tolti:
        avvisa_usciti(tolti, old, aggiornato)
    for i in range(0, len(tolti), 200):
        requests.delete(BASE + '?id=in.(' + ','.join(tolti[i:i + 200]) + ')', headers=HEAD, timeout=120).raise_for_status()
    items = list(rows.values())
    for i in range(0, len(items), 1000):
        r = requests.post(BASE + '?on_conflict=id', headers=HEAD, json=items[i:i + 1000], timeout=120)
        if r.status_code >= 300:
            print('Errore', r.status_code, r.text[:300]); sys.exit(1)
    print('Registro caricato:', len(items), 'prodotti')

# Categorie per gli avvisi "nuovi prodotti nel Registro" (le stesse dell'app)
CATEGORIE = {
    'pane': r'\bpan(e|i|ini|ino)\b|pancarr|pan carr|baguette|bauletto',
    'pasta': r'pasta|spaghett|penne|fusilli|maccheron|tagliatell|lasagn|gnocch|raviol|tortellin|rigaton|sedani|linguine|tortiglion|farfalle|orecchiett',
    'pizza': r'pizz|focacc|piadin|schiacciat',
    'dolci': r'biscott|tort[ae]|merendin|plumcake|croissant|cornett|brioche|crostat|wafer|cioccolat|muffin|panetton|pandoro|colomba|frollin|tortin|cake|dolc',
    'farine': r'farin|\bmix\b|miscel|preparat',
    'snack': r'cracker|grissin|taralli|snack|barrett|gallett|chips|salatin',
    'colazione': r'cereal|muesli|granola|fiocchi|fette biscottate|flakes',
    'pronti': r'pront|surgelat|burger|cotolett|bastoncin|nugget|crocchett|arancin|cordon',
}
NOMI_CAT = {'pane': 'pane', 'pasta': 'pasta', 'pizza': 'pizza e focacce', 'dolci': 'dolci e biscotti', 'farine': 'farine e preparati',
            'snack': 'snack e cracker', 'colazione': 'colazione', 'pronti': 'piatti pronti'}

def categorie_di(nome):
    n = nome.lower()
    return {k for k, rx in CATEGORIE.items() if re.search(rx, n)}

def avvisa_nuovi(aggiunti):
    """Notifica chi ha scelto delle categorie: "3 nuovi prodotti nel Registro: pane, pasta"."""
    root = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/'
    per_cat = {}
    for x in aggiunti:
        for k in categorie_di(x['nome']):
            per_cat.setdefault(k, []).append(x['nome'])
    if not per_cat:
        return
    r = requests.get(root + 'registro_alert_prefs?select=user_id,categorie&categorie=ov.{' + ','.join(per_cat) + '}', headers=HEAD, timeout=120)
    r.raise_for_status()
    prefs = r.json()
    users = [p['user_id'] for p in prefs]
    tokens = {}
    for i in range(0, len(users), 200):
        t = requests.get(root + 'push_tokens?select=user_id,token&user_id=in.(' + ','.join(users[i:i + 200]) + ')', headers=HEAD, timeout=120)
        t.raise_for_status()
        for row in t.json():
            tokens.setdefault(row['user_id'], []).append(row['token'])
    msgs = []
    for p in prefs:
        cats = [k for k in p['categorie'] if k in per_cat]
        nomi = sorted({n for k in cats for n in per_cat[k]})
        if not nomi:
            continue
        esempio = nomi[0][:60]
        body = (f"{len(nomi)} nuovi prodotti ({', '.join(NOMI_CAT[k] for k in cats)}), tra cui {esempio}." if len(nomi) > 1 else f"{esempio} ({NOMI_CAT[cats[0]]}).")
        for tk in tokens.get(p['user_id'], []):
            msgs.append({'to': tk, 'title': 'Novità nel Registro senza glutine', 'body': body, 'data': {'url': '/registro'}})
    for i in range(0, len(msgs), 100):
        requests.post('https://exp.host/--/api/v2/push/send', json=msgs[i:i + 100], timeout=60)
    print('Avvisi novità Registro inviati:', len(msgs))

def avvisa_rientrati(aggiunti):
    """Prodotti tornati nel Registro dopo esserne usciti (stesso codice del Ministero): avvisa chi li aveva salvati
    e li toglie dall'elenco degli usciti, così tornano "erogabili" anche nell'app."""
    codici = sorted({str(v['codice']) for v in aggiunti if v.get('codice')})
    if not codici:
        return
    root = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/'
    tornati = []
    for i in range(0, len(codici), 200):
        r = requests.get(root + 'registro_usciti?select=ean,codice,nome&codice=in.(' + ','.join(codici[i:i + 200]) + ')', headers=HEAD, timeout=120)
        r.raise_for_status(); tornati += r.json()
    if not tornati:
        return
    eans = sorted({x['ean'] for x in tornati})
    nomi = {x['ean']: x['nome'] for x in tornati}
    saved = []
    for i in range(0, len(eans), 200):
        r = requests.get(root + 'saved_products?select=user_id,ean,name&ean=in.(' + ','.join(eans[i:i + 200]) + ')', headers=HEAD, timeout=120)
        r.raise_for_status(); saved += r.json()
    users = sorted({x['user_id'] for x in saved})
    tokens = {}
    for i in range(0, len(users), 200):
        r = requests.get(root + 'push_tokens?select=user_id,token&user_id=in.(' + ','.join(users[i:i + 200]) + ')', headers=HEAD, timeout=120)
        r.raise_for_status()
        for t in r.json():
            tokens.setdefault(t['user_id'], []).append(t['token'])
    msgs = []
    for x in saved:
        for tk in tokens.get(x['user_id'], []):
            msgs.append({'to': tk, 'title': 'Di nuovo nel Registro nazionale',
                         'body': f"{x['name'] or nomi[x['ean']]} è tornato nel Registro del Ministero: è di nuovo erogabile con i buoni. Controlla l'etichetta.",
                         'data': {'url': f"/prodotto/{x['ean']}"}, 'channelId': 'richiami'})
    for i in range(0, len(msgs), 100):
        requests.post('https://exp.host/--/api/v2/push/send', json=msgs[i:i + 100], timeout=60)
    for i in range(0, len(codici), 200):
        requests.delete(root + 'registro_usciti?codice=in.(' + ','.join(codici[i:i + 200]) + ')', headers=HEAD, timeout=120).raise_for_status()
    print('Tornati nel Registro con codice a barre:', len(eans), '- notifiche inviate:', len(msgs))

def avvisa_usciti(tolti, old, aggiornato):
    """Annota i codici a barre dei prodotti usciti dal Registro e avvisa con una notifica chi li aveva salvati."""
    root = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/'
    usciti = []
    for i in range(0, len(tolti), 200):
        r = requests.get(root + 'registro_ean?select=registro_id,ean&registro_id=in.(' + ','.join(tolti[i:i + 200]) + ')', headers=HEAD, timeout=120)
        r.raise_for_status()
        usciti += [{'ean': x['ean'], 'nome': old[x['registro_id']]['nome'], 'codice': old[x['registro_id']]['codice'], 'aggiornato': aggiornato} for x in r.json()]
    if not usciti:
        return
    h = {**HEAD, 'Prefer': 'resolution=ignore-duplicates,return=minimal'}
    requests.post(root + 'registro_usciti?on_conflict=ean,codice', headers=h, json=usciti, timeout=120).raise_for_status()
    eans = sorted({u['ean'] for u in usciti})
    nomi = {u['ean']: u['nome'] for u in usciti}
    saved = []
    for i in range(0, len(eans), 200):
        r = requests.get(root + 'saved_products?select=user_id,ean,name&ean=in.(' + ','.join(eans[i:i + 200]) + ')', headers=HEAD, timeout=120)
        r.raise_for_status(); saved += r.json()
    users = sorted({x['user_id'] for x in saved})
    tokens = {}
    for i in range(0, len(users), 200):
        r = requests.get(root + 'push_tokens?select=user_id,token&user_id=in.(' + ','.join(users[i:i + 200]) + ')', headers=HEAD, timeout=120)
        r.raise_for_status()
        for t in r.json():
            tokens.setdefault(t['user_id'], []).append(t['token'])
    msgs = []
    for x in saved:
        for t in tokens.get(x['user_id'], []):
            msgs.append({'to': t, 'title': 'Uscito dal Registro nazionale',
                         'body': f"{x['name'] or nomi[x['ean']]} non è più nel Registro del Ministero: non è più erogabile con i buoni. Controlla l'etichetta.",
                         'data': {'url': f"/prodotto/{x['ean']}"}, 'channelId': 'richiami'})
    for i in range(0, len(msgs), 100):   # l'API di Expo accetta al massimo 100 notifiche per richiesta
        requests.post('https://exp.host/--/api/v2/push/send', json=msgs[i:i + 100], timeout=60)
    print('Usciti dal Registro con codice a barre:', len(eans), '- notifiche inviate:', len(msgs))

def upload_links(path):
    """Codici a barre trovati abbinando per nome il Registro a Open Food Facts (fonte 'nome').
    Le associazioni fatte dagli utenti (fonte 'community') non vengono toccate."""
    if not os.path.exists(path):
        return
    url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/registro_ean'
    with open(path, newline='', encoding='utf-8') as f:
        links = {(r['registro_id'], r['ean']) for r in csv.DictReader(f)}
    # Se l'abbinamento è venuto male (file vuoto o quasi, per esempio un download fallito) non si tocca niente:
    # prima si cancellavano comunque tutti i codici e i prodotti non risultavano più erogabili per una settimana.
    if len(links) < 100:
        print(f'Solo {len(links)} codici a barre abbinati: probabile errore a monte, tengo quelli della settimana scorsa')
        return
    requests.delete(url + '?fonte=eq.nome', headers=HEAD, timeout=120).raise_for_status()
    items = [{'registro_id': r, 'ean': e, 'fonte': 'nome'} for r, e in links]
    h = {**HEAD, 'Prefer': 'resolution=ignore-duplicates,return=minimal'}
    for i in range(0, len(items), 1000):
        requests.post(url + '?on_conflict=registro_id,ean', headers=h, json=items[i:i + 1000], timeout=120).raise_for_status()
    print('Codici a barre del Registro (abbinamento per nome):', len(items))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'data/registro.csv', sys.argv[2] if len(sys.argv) > 2 else '')
    upload_links(sys.argv[3] if len(sys.argv) > 3 else 'out/registro_ean.csv')
