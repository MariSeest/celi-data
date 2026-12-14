"""
Carica i locali dell'elenco esterno (data/locali_esterni.csv: Atly e un blog) nella mappa di Celì,
con la provenienza "esterno": in app compaiono con l'avviso "Da fonti esterne, non verificato".

- La posizione si cerca con Nominatim (OpenStreetMap), una richiesta ogni 1,1 secondi come chiede il servizio.
  Le posizioni trovate si salvano in data/locali_esterni_posizioni.csv, così le volte dopo non si cercano di nuovo.
- Se un locale con lo stesso nome è già in mappa entro 150 metri (OpenStreetMap, AIC o segnalato), non si aggiunge.
- Rieseguibile: ogni locale ha un codice fisso ("ext:" + impronta di nome e indirizzo) e viene aggiornato, non duplicato.

Uso (variabili SUPABASE_URL e SUPABASE_SECRET_KEY):  python scripts/locali_esterni.py
Prima eseguire celi-app/supabase/locali_esterni.sql.
"""
import csv, hashlib, math, os, re, sys, time, unicodedata
import requests

DATI = 'data/locali_esterni.csv'
POSIZIONI = 'data/locali_esterni_posizioni.csv'
UA = {'User-Agent': 'Celi/1.0 (supporto@celiapp.it) importazione locali senza glutine'}
NOMINATIM = 'https://nominatim.openstreetmap.org/search'


def semplice(s):
    s = unicodedata.normalize('NFD', (s or '').lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()


def km(a, b, c, d):
    r = math.radians
    return 6371 * 2 * math.asin(math.sqrt(math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2))


ultima = [0.0]
def cerca(q):
    attesa = 1.1 - (time.time() - ultima[0])
    if attesa > 0: time.sleep(attesa)
    ultima[0] = time.time()
    r = requests.get(NOMINATIM, params={'q': q, 'format': 'jsonv2', 'countrycodes': 'it', 'limit': 1, 'accept-language': 'it'}, headers=UA, timeout=30)
    if r.status_code == 429:
        time.sleep(30); return cerca(q)
    r.raise_for_status()
    j = r.json()
    return (float(j[0]['lat']), float(j[0]['lon'])) if j else None


def posizione(x):
    """Prima nome + indirizzo (se il locale è su OpenStreetMap è il punto esatto), poi l'indirizzo, poi la via senza numero."""
    ind, com = x['indirizzo'], x['comune']
    prove = [f"{x['nome']}, {ind or com}", ind or None, re.sub(r',\s*\d+[\w/-]*', '', ind) if ind else None, f"{x['nome']}, {com}" if com else None]
    for q in [p for p in prove if p]:
        try:
            p = cerca(q + ', Italia')
        except Exception as e:
            print('  ricerca non riuscita:', str(e)[:80]); p = None
        if p and 35 <= p[0] <= 48 and 6 <= p[1] <= 19:
            return p
    return None


def main():
    base = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1'
    key = os.environ['SUPABASE_SECRET_KEY']
    head = {'apikey': key, 'Content-Type': 'application/json'}
    if key.startswith('eyJ'): head['Authorization'] = f'Bearer {key}'

    locali = list(csv.DictReader(open(DATI, encoding='utf-8')))
    noti = {}
    if os.path.exists(POSIZIONI):
        for r in csv.DictReader(open(POSIZIONI, encoding='utf-8')):
            noti[r['codice']] = (float(r['lat']), float(r['lng'])) if r['lat'] else None
    print(len(locali), 'locali nel file,', len(noti), 'posizioni già cercate')

    righe, senza, doppi = [], [], 0
    for i, x in enumerate(locali):
        codice = 'ext:' + hashlib.sha1(f"{semplice(x['nome'])}|{semplice(x['indirizzo'] or x['comune'])}".encode()).hexdigest()[:16]
        if codice not in noti:
            noti[codice] = posizione(x)
            with open(POSIZIONI, 'a', newline='', encoding='utf-8') as f:
                w = csv.writer(f)
                if f.tell() == 0: w.writerow(['codice', 'lat', 'lng'])
                w.writerow([codice, *(noti[codice] or ('', ''))])
        p = noti[codice]
        if not p:
            senza.append(x['nome'] + ' – ' + (x['indirizzo'] or x['comune'])); continue
        # già in mappa con lo stesso nome entro 150 metri?
        r = requests.post(base + '/rpc/venues_near', headers=head, json={'p_lat': p[0], 'p_lng': p[1], 'p_km': 0.15, 'p_only_aic': False}, timeout=60)
        vicini = r.json() if r.ok else []
        n = semplice(x['nome'])
        if any(v.get('source') != 'esterno' and (semplice(v['name']) in n or n in semplice(v['name'])) for v in vicini):
            doppi += 1; continue
        nota = 'La fonte lo indica come aderente AIC, ma non risulta da un elenco ufficiale AIC' if x['aic_dichiarato'] == 'si' else None
        righe.append({'osm_id': codice, 'name': x['nome'][:120], 'kind': None, 'address': (x['indirizzo'] or x['comune'])[:200],
                      'lat': p[0], 'lng': p[1], 'source': 'esterno', 'gf': x['gf'], 'fonte_url': x['url_fonte'] or None,
                      'fonte_nome': x['fonte'][:80] or None, 'aic_dichiarato': x['aic_dichiarato'] == 'si', 'nota_fonte': nota})
        if i % 50 == 49: print(i + 1, 'controllati')

    up = {**head, 'Prefer': 'resolution=merge-duplicates,return=minimal'}
    for i in range(0, len(righe), 500):
        r = requests.post(base + '/venues?on_conflict=osm_id', headers=up, json=righe[i:i + 500], timeout=120)
        if r.status_code >= 300:
            sys.exit(f'Errore {r.status_code}: {r.text[:300]}')
    print(f'Fatto: {len(righe)} locali caricati, {doppi} già in mappa (saltati), {len(senza)} senza posizione trovata')
    for s in senza: print('  senza posizione:', s)


if __name__ == '__main__':
    main()
