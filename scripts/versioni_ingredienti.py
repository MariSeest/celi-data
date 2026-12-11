"""
Versioni della composizione (F054, F056): confronta il catalogo offline della settimana scorsa con quello nuovo
e salva su Supabase solo i prodotti la cui lista ingredienti o le tracce sono cambiate.
  - "rettifica": stesso contenuto scritto diversamente (maiuscole, accenti, percentuali, refusi) → nessun allarme
  - "riformulazione": ingredienti aggiunti o tolti, o tracce cambiate → avviso a chi ha salvato il prodotto
Uso: python scripts/versioni_ingredienti.py <db_precedente> <db_nuovo>
Il database resta piccolo: una riga per cambiamento (solo le differenze), cancellata dopo 2 anni.
"""
import difflib, hashlib, json, os, re, sqlite3, sys, time, unicodedata
import requests

MAX_RIGHE = 20000   # oltre questa soglia è quasi certamente un cambio di formato dei dati, non 20.000 ricette nuove

def norm(s):
    s = unicodedata.normalize('NFD', (s or '').lower())
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    s = re.sub(r'\d+([.,]\d+)?\s*%', ' ', s)          # le percentuali cambiano spesso senza cambiare la ricetta
    s = re.sub(r'[^a-z0-9 ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

def carica(path):
    db = sqlite3.connect(path)
    out = {}
    for ean, ingr, tr in db.execute('select ean, ingredients, traces from products'):
        try:
            lista = json.loads(ingr or '[]')
        except ValueError:
            lista = []
        if lista:
            out[ean] = (lista, tr or '')
    db.close()
    return out

def confronta(prima, dopo):
    """Ritorna None se non è cambiato niente, altrimenti (tipo, aggiunti, tolti)."""
    a = {norm(x) for x in prima if norm(x)}
    b = {norm(x) for x in dopo if norm(x)}
    tolti, aggiunti = sorted(a - b), sorted(b - a)
    # refusi: coppie quasi uguali (es. "zuchero" → "zucchero") non contano come cambio di ricetta
    for x in list(tolti):
        simile = max(aggiunti, key=lambda y: difflib.SequenceMatcher(None, x, y).ratio(), default=None)
        if simile and difflib.SequenceMatcher(None, x, simile).ratio() >= 0.88:
            tolti.remove(x); aggiunti.remove(simile)
    return aggiunti, tolti

def main(prev_path, new_path):
    if not os.path.exists(prev_path):
        print('Nessun catalogo precedente: salto il confronto'); return
    prev, new = carica(prev_path), carica(new_path)
    hashf = lambda lista: hashlib.sha1('|'.join(lista).encode()).hexdigest()[:16]
    righe = []
    for ean, (ingr, tr) in new.items():
        if ean not in prev: continue
        p_ingr, p_tr = prev[ean]
        if p_ingr == ingr and p_tr == tr: continue
        aggiunti, tolti = confronta(p_ingr, ingr)
        tr_cambiate = norm(p_tr) != norm(tr)
        tipo = 'riformulazione' if (aggiunti or tolti or tr_cambiate) else 'rettifica'
        righe.append({'ean': ean, 'tipo': tipo, 'aggiunti': [x[:80] for x in aggiunti[:30]], 'tolti': [x[:80] for x in tolti[:30]],
                      'tracce_prima': (p_tr[:300] if tr_cambiate else None), 'tracce_dopo': (tr[:300] if tr_cambiate else None), 'hash_nuovo': hashf(ingr)})
    rif = sum(1 for r in righe if r['tipo'] == 'riformulazione')
    print(f'{len(righe)} prodotti cambiati: {rif} riformulazioni, {len(righe) - rif} rettifiche')
    if len(righe) > MAX_RIGHE:
        print(f'Troppi cambiamenti ({len(righe)}): probabile cambio di formato dei dati, non carico nulla'); return
    url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/ingr_versioni'
    key = os.environ['SUPABASE_SECRET_KEY']
    head = {'apikey': key, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}
    if key.startswith('eyJ'): head['Authorization'] = f'Bearer {key}'
    for i in range(0, len(righe), 1000):
        for tentativo in range(5):
            r = requests.post(url, headers=head, json=righe[i:i + 1000], timeout=120)
            if r.status_code < 300: break
            print('Errore', r.status_code, r.text[:300]); time.sleep(5 * (tentativo + 1))
        else:
            sys.exit(1)
    print('Versioni caricate')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
