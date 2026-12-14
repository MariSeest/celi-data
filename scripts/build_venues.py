"""
Locali con opzioni senza glutine in Italia, da OpenStreetMap (licenza ODbL, gratis).
Prende i locali con il tag diet:gluten_free = yes (hanno piatti senza glutine) o only (100% senza glutine)
e li carica nella tabella `venues` di Supabase, sostituendo quelli presi da OSM la settimana prima.
"""
import datetime, os, sys, time
import requests

QUERY = """
[out:json][timeout:600];
area["ISO3166-1"="IT"][admin_level=2]->.it;
nwr["diet:gluten_free"~"^(yes|only)$"](area.it);
out center tags;
"""
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
KIND = {'restaurant': 'Ristorante', 'pizzeria': 'Pizzeria', 'cafe': 'Bar', 'bar': 'Bar', 'pub': 'Pub', 'fast_food': 'Fast food',
        'ice_cream': 'Gelateria', 'bakery': 'Panificio', 'pastry': 'Pasticceria', 'confectionery': 'Pasticceria',
        'hotel': 'Hotel', 'guest_house': 'B&B', 'supermarket': 'Supermercato', 'health_food': 'Negozio bio', 'deli': 'Gastronomia'}

def fetch():
    for url in SERVERS:
        for _ in range(3):
            try:
                r = requests.post(url, data={'data': QUERY}, timeout=700, headers={'User-Agent': 'Celi/0.1 (github.com/MariSeest/celi-data)'})
                if r.status_code == 200:
                    return r.json()['elements']
                print('Overpass', url, r.status_code); time.sleep(30)
            except Exception as e:
                print('Overpass', url, e); time.sleep(30)
    sys.exit('Overpass non raggiungibile')

def to_row(e):
    t = e.get('tags', {})
    lat, lng = (e.get('lat'), e.get('lon')) if e['type'] == 'node' else (e.get('center', {}).get('lat'), e.get('center', {}).get('lon'))
    name = t.get('name')
    if not name or lat is None:
        return None
    k = t.get('amenity') or t.get('shop') or t.get('tourism') or ''
    if t.get('cuisine', '').startswith('pizza'): k = 'pizzeria'
    addr = ' '.join(x for x in [t.get('addr:street', ''), t.get('addr:housenumber', '')] if x).strip()
    city = t.get('addr:city', '')
    return {'name': name[:120], 'kind': KIND.get(k, k.replace('_', ' ').capitalize() or 'Locale'),
            'address': ', '.join(x for x in [addr, city] if x)[:160], 'lat': lat, 'lng': lng,
            'source': 'OSM', 'gf': t['diet:gluten_free'], 'osm_id': f"{e['type']}/{e['id']}",
            # orari, cucina, consegna, telefono e sito (36, 37): solo se presenti su OpenStreetMap
            'cuisine': (t.get('cuisine') or '')[:80] or None,
            'opening_hours': (t.get('opening_hours') or '')[:250] or None,
            'delivery': yesno(t.get('delivery')), 'takeaway': yesno(t.get('takeaway')),
            'phone': (t.get('phone') or t.get('contact:phone') or '')[:40] or None,
            'website': web(t.get('website') or t.get('contact:website'))}

def yesno(v):
    return True if v in ('yes', 'only') else False if v == 'no' else None

def web(u):
    u = (u or '').strip()
    if not u: return None
    if not u.startswith(('http://', 'https://')): u = 'https://' + u
    return u[:200] if ' ' not in u else None

def main():
    rows = [r for r in map(to_row, fetch()) if r]
    rows = list({r['osm_id']: r for r in rows}.values())
    print(len(rows), 'locali da OpenStreetMap,', sum(r['gf'] == 'only' for r in rows), '100% senza glutine')
    if len(rows) < 100:
        sys.exit('Troppo pochi locali: probabilmente Overpass ha risposto male, non tocco la tabella')
    base = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/venues'
    key = os.environ['SUPABASE_SECRET_KEY']
    head = {'apikey': key, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}
    if key.startswith('eyJ'): head['Authorization'] = f'Bearer {key}'
    # Prima si aggiornano o aggiungono i locali (stesso codice OpenStreetMap = stesso locale), poi si tolgono
    # solo quelli spariti da OpenStreetMap. Se un blocco fallisce, la mappa resta quella della settimana prima:
    # prima si cancellava tutto e poi si ricaricava, e un errore a metà lasciava la mappa vuota.
    # Serve supabase/correzioni_audit.sql (codice unico per locale e colonna aggiornato_il).
    inizio = datetime.datetime.now(datetime.timezone.utc).isoformat()
    for r in rows: r['aggiornato_il'] = inizio
    up = {**head, 'Prefer': 'resolution=merge-duplicates,return=minimal'}
    for i in range(0, len(rows), 1000):
        r = requests.post(base + '?on_conflict=osm_id', headers=up, json=rows[i:i + 1000], timeout=120)
        if r.status_code >= 300:
            sys.exit(f'Errore {r.status_code}: {r.text[:300]} (la mappa resta quella di prima)')
    tolti = requests.delete(base + '?source=eq.OSM&or=(aggiornato_il.is.null,aggiornato_il.lt.' + inizio.replace('+', '%2B') + ')',
                            headers={**head, 'Prefer': 'return=representation'}, timeout=120)
    tolti.raise_for_status()
    print('Locali caricati;', len(tolti.json()), 'non più presenti su OpenStreetMap tolti')

if __name__ == '__main__':
    main()
