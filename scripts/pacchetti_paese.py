"""
Pacchetti per il viaggio: un database SQLite per paese con i prodotti venduti lì, dai dati aperti di
Open Food Facts (licenza ODbL), da scaricare nell'app prima di partire e usare senza rete.
Contengono SOLO dati pubblici di Open Food Facts: nessun dato degli utenti di Celì, nessun prodotto aggiunto da noi.

Uso (dopo build_catalog.py, con lo stesso Parquet):
  python scripts/pacchetti_paese.py --parquet food.parquet --out out
Uscite: out/paese_<codice>_<AAAAMMGG>.db e out/paesi.json
"""
import argparse, datetime, json, os, sqlite3
import duckdb
from build_catalog import split_ingredients, VEGAN_CERT

# codice usato dall'app (src/estero.js) -> paesi di Open Food Facts e lingua degli ingredienti preferita
PAESI = {
    'fr': (['en:france', 'en:belgium', 'en:switzerland', 'en:luxembourg'], 'fr'),
    'de': (['en:germany', 'en:austria'], 'de'),
    'es': (['en:spain'], 'es'),
    'pt': (['en:portugal'], 'pt'),
    'nl': (['en:netherlands'], 'nl'),
    'el': (['en:greece', 'en:cyprus'], 'el'),
    'hr': (['en:croatia'], 'hr'),
    'en': (['en:united-kingdom', 'en:ireland', 'en:malta'], 'en'),
    'us': (['en:united-states'], 'en'),
    'pl': (['en:poland'], 'pl'),
    'ja': (['en:japan'], 'ja'),
}
MAX = 60000   # per paese: prima i prodotti con dicitura senza glutine / senza lattosio / vegan, poi i più scansionati

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--parquet', required=True)
    ap.add_argument('--out', default='out')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    con = duckdb.connect()
    con.execute("SET memory_limit='5GB'; SET threads=4;")
    cols = {r[0] for r in con.execute(f"describe select * from read_parquet('{a.parquet}')").fetchall()}
    scans = 'coalesce(unique_scans_n, 0)' if 'unique_scans_n' in cols else '0'
    version = datetime.date.today().strftime('%Y%m%d')
    indice = {'version': version, 'date': datetime.date.today().strftime('%d/%m/%Y'), 'paesi': {}}
    for k, (tags, lingua) in PAESI.items():
        cond = ' or '.join(f"list_contains(countries_tags, '{t}')" for t in tags)
        rows = con.execute(f"""
            select code,
              coalesce(list_extract(list_filter(product_name, lambda x: x.lang = '{lingua}'), 1).text, list_extract(product_name, 1).text) as name,
              brands,
              coalesce(list_extract(list_filter(ingredients_text, lambda x: x.lang = '{lingua}'), 1).text, list_extract(ingredients_text, 1).text) as ingr,
              array_to_string(traces_tags, ', ') as traces, labels_tags, categories_tags, allergens_tags, traces_tags
            from read_parquet('{a.parquet}')
            where ({cond}) and code is not null and ingredients_text is not null and len(ingredients_text) > 0
            order by (list_contains(labels_tags, 'en:gluten-free') or list_contains(labels_tags, 'en:lactose-free') or list_contains(labels_tags, 'en:vegan')) desc, {scans} desc
            limit {MAX}
        """).fetchall()
        path = os.path.join(a.out, f'paese_{k}_{version}.db')
        if os.path.exists(path): os.remove(path)
        db = sqlite3.connect(path)
        db.execute('create table products (ean text primary key, name text, brand text, ingredients text, traces text, categories text, claim_sg int, registro int, claim_lf int, naturally_lf int, claim_vegan int, vegan_cert int, allergens text, traces_tags text, sugars real, carbs real, fiber real, liquid int)')
        dati = []
        for code, name, brands, ingr, traces, labels, cats, allergens, trace_tags in rows:
            labels = labels or []
            ing = split_ingredients(ingr)
            if not ing:
                continue
            dati.append((code, name or 'Senza nome', brands or '', json.dumps(ing, ensure_ascii=False), traces or '', json.dumps(cats or []),
                         int('en:gluten-free' in labels), 0, int(any(l in labels for l in ('en:lactose-free', 'en:no-lactose'))), 0,
                         int('en:vegan' in labels), int(bool(VEGAN_CERT & set(labels))), json.dumps(allergens or []), json.dumps(trace_tags or []),
                         None, None, None, int('en:beverages' in (cats or []))))
        db.executemany('insert or replace into products values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', dati)
        db.commit(); db.execute('vacuum'); db.close()
        indice['paesi'][k] = {'file': os.path.basename(path), 'count': len(dati), 'mb': round(os.path.getsize(path) / 1048576, 1)}
        print(k, len(dati), 'prodotti', indice['paesi'][k]['mb'], 'MB')
    json.dump(indice, open(os.path.join(a.out, 'paesi.json'), 'w'))

if __name__ == '__main__':
    main()
