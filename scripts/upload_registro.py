"""
Carica data/registro.csv nella tabella `registro` di Supabase (sostituisce l'elenco precedente)
e annota in `registro_variazioni` i prodotti aggiunti e quelli tolti rispetto all'elenco precedente.
"""
import csv, hashlib, os, sys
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
    if old:   # al primo caricamento non c'è niente da confrontare
        var = [{'nome': x['nome'], 'impresa': x['impresa'], 'codice': x['codice'], 'tipo': 'aggiunto', 'aggiornato': aggiornato}
               for k, x in rows.items() if k not in old]
        var += [{'nome': x['nome'], 'impresa': x['impresa'], 'codice': x['codice'], 'tipo': 'rimosso', 'aggiornato': aggiornato}
                for k, x in old.items() if k not in rows]
        url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/registro_variazioni'
        for i in range(0, len(var), 1000):
            requests.post(url, headers=HEAD, json=var[i:i + 1000], timeout=120).raise_for_status()
        print('Variazioni:', sum(v['tipo'] == 'aggiunto' for v in var), 'aggiunti,', sum(v['tipo'] == 'rimosso' for v in var), 'rimossi')
    # toglie i prodotti usciti dal Registro (così perdono anche il badge) e aggiunge/aggiorna gli altri
    tolti = [k for k in old if k not in rows]
    for i in range(0, len(tolti), 200):
        requests.delete(BASE + '?id=in.(' + ','.join(tolti[i:i + 200]) + ')', headers=HEAD, timeout=120).raise_for_status()
    items = list(rows.values())
    for i in range(0, len(items), 1000):
        r = requests.post(BASE + '?on_conflict=id', headers=HEAD, json=items[i:i + 1000], timeout=120)
        if r.status_code >= 300:
            print('Errore', r.status_code, r.text[:300]); sys.exit(1)
    print('Registro caricato:', len(items), 'prodotti')

def upload_links(path):
    """Codici a barre trovati abbinando per nome il Registro a Open Food Facts (fonte 'nome').
    Le associazioni fatte dagli utenti (fonte 'community') non vengono toccate."""
    if not os.path.exists(path):
        return
    url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/registro_ean'
    with open(path, newline='', encoding='utf-8') as f:
        links = {(r['registro_id'], r['ean']) for r in csv.DictReader(f)}
    requests.delete(url + '?fonte=eq.nome', headers=HEAD, timeout=120).raise_for_status()
    items = [{'registro_id': r, 'ean': e, 'fonte': 'nome'} for r, e in links]
    h = {**HEAD, 'Prefer': 'resolution=ignore-duplicates,return=minimal'}
    for i in range(0, len(items), 1000):
        requests.post(url + '?on_conflict=registro_id,ean', headers=h, json=items[i:i + 1000], timeout=120).raise_for_status()
    print('Codici a barre del Registro (abbinamento per nome):', len(items))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'data/registro.csv', sys.argv[2] if len(sys.argv) > 2 else '')
    upload_links(sys.argv[3] if len(sys.argv) > 3 else 'out/registro_ean.csv')
