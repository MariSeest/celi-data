"""
Carica out/catalog.csv nella tabella `catalog` di Supabase (aggiorna le righe esistenti per EAN).
Variabili d'ambiente (in GitHub: Settings -> Secrets and variables -> Actions):
  SUPABASE_URL          es. https://xxxx.supabase.co
  SUPABASE_SECRET_KEY   chiave "secret" (sb_secret_...) del progetto: MAI nell'app, solo qui
"""
import csv, os, sys, time
import requests

URL = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/catalog?on_conflict=ean'
KEY = os.environ['SUPABASE_SECRET_KEY']
HEAD = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal'}
if KEY.startswith('eyJ'):  # vecchie chiavi JWT (service_role)
    HEAD['Authorization'] = f'Bearer {KEY}'

def arr(v):
    v = (v or '').strip('{}')
    return [x for x in v.split(',') if x]

def num(v):
    return int(v) if v not in (None, '', 'None') else None

def dec(v):
    try:
        return float(v) if v not in (None, '', 'None') else None
    except ValueError:
        return None

def row(r):
    return {
        'ean': r['ean'], 'name': r['name'] or 'Senza nome', 'brand': r['brand'],
        'score': num(r['score']), 'level': r['level'], 'lf_score': num(r['lf_score']), 'lf_level': r['lf_level'],
        'veg_score': num(r['veg_score']), 'veg_level': r['veg_level'], 'registro': r['registro'] == 'True',
        'category': r['category'] or None, 'allergens': arr(r['allergens']), 'traces': arr(r['traces']),
        'has_ingr': r['has_ingr'] == 'True', 'ingr_hash': r['ingr_hash'] or None,
        'sugars': dec(r.get('sugars')), 'carbs': dec(r.get('carbs')), 'fiber': dec(r.get('fiber')), 'liquid': r.get('liquid') == 'True',
    }

def send(batch):
    for attempt in range(5):
        resp = requests.post(URL, headers=HEAD, json=batch, timeout=120)
        if resp.status_code < 300:
            return
        print('Errore', resp.status_code, resp.text[:300]); time.sleep(5 * (attempt + 1))
    sys.exit(1)

def main(path):
    # Open Food Facts contiene alcuni codici EAN ripetuti: teniamo l'ultima versione di ciascuno
    rows = {}
    with open(path, newline='', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            rows[r['ean']] = row(r)
    items, total = list(rows.values()), 0
    print(len(items), 'prodotti unici da caricare')
    for i in range(0, len(items), 1000):
        send(items[i:i + 1000]); total += len(items[i:i + 1000])
        if total % 20000 == 0: print(total, 'righe caricate')
    print('Fatto:', total, 'prodotti nel catalogo')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'out/catalog.csv')
