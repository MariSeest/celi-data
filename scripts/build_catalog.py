"""
Costruisce il catalogo Celì dai dati aperti di Open Food Facts (licenza ODbL).

Uscite (cartella out/):
  catalog.csv         -> da importare nella tabella `catalog` di Supabase (Table editor -> Import CSV). Leggero: niente ingredienti.
  celi_offline_AAAAMMGG.db + latest.json -> da caricare come Release nel repository pubblico GitHub "celi-data" (gratis)

Uso:
  pip install duckdb
  python scripts/build_catalog.py                       # scarica il Parquet da Hugging Face (~ alcuni GB)
  python scripts/build_catalog.py --parquet food.parquet
  python scripts/build_catalog.py --registro registro.csv   # colonna "ean": prodotti del Registro nazionale

Ricorda l'attribuzione nell'app: "Dati prodotti: Open Food Facts, licenza ODbL".
"""
import argparse, csv, datetime, hashlib, json, os, re, sqlite3
import duckdb

PARQUET_URL = "https://huggingface.co/datasets/openfoodfacts/product-database/resolve/main/food.parquet"

# ---- stessa logica di src/score.js (tenere allineate) ----
SAFE = ['grano saraceno', 'semola di riso', 'semola di mais', 'sciroppo di glucosio', 'senza glutine', 'senza lattosio',
        'latte di cocco', 'latte di mandorla', 'latte di soia', "latte d'avena", 'latte di riso', 'burro di cacao',
        'burro di arachidi', 'acido lattico', 'lattato', 'carnaroli', 'lecitina di soia', 'lecitina di girasole']
RULES = {
    'glutine': dict(contains=['frumento', 'grano', 'orzo', 'segale', 'farro', 'kamut', 'spelta', 'triticale', 'seitan', 'bulgur',
                              'cuscus', 'cous cous', 'semola', 'glutine', 'wheat', 'barley', 'rye'],
                    low=[], ambiguous=['amido modificato', 'aromi', 'fibre vegetali', 'proteine vegetali', 'addensanti', 'spezie'],
                    traces=re.compile(r'glutine|gluten|frumento|wheat|grano|orzo|barley', re.I),
                    natural=['en:milks', 'en:yogurts', 'en:rices', 'en:fresh-fruits', 'en:fresh-vegetables', 'en:eggs', 'en:legumes', 'en:waters']),
    'lattosio': dict(contains=['latte', 'lattosio', 'siero', 'panna', 'yogurt', 'formaggio', 'ricotta', 'mozzarella', 'crema di latte', 'milk', 'lactose', 'whey'],
                     low=['burro', 'caseinat', 'proteine del latte', 'butter'], ambiguous=['aromi', 'margarina'],
                     traces=re.compile(r'latte|milk|lattosio|lactose', re.I),
                     natural=['en:fresh-fruits', 'en:fresh-vegetables', 'en:meats', 'en:fishes', 'en:eggs', 'en:legumes', 'en:waters', 'en:rices', 'en:pastas', 'en:olive-oils']),
    'vegano': dict(contains=['latte', 'lattosio', 'siero', 'panna', 'yogurt', 'formaggio', 'ricotta', 'mozzarella', 'parmigiano', 'grana padano', 'burro', 'caseina', 'caseinat',
                             'uovo', 'uova', 'albume', 'tuorlo', 'lisozima', 'miele', 'pappa reale', "cera d'api", 'carne', 'manzo', 'suino', 'maiale', 'pollo', 'tacchino',
                             'prosciutto', 'pancetta', 'salame', 'strutto', 'lardo', 'grasso animale', 'gelatina animale', 'gelatina', 'collagene', 'pesce', 'tonno',
                             'acciugh', 'alici', 'gamber', 'molluschi', 'crostacei', 'olio di pesce', 'cocciniglia', 'carminio', 'e120', 'gommalacca', 'e904', 'lanolina',
                             'milk', 'egg', 'honey', 'gelatin', 'meat', 'fish'],
                   low=[], ambiguous=['aromi', 'digliceridi', 'e471', 'vitamina d3', 'l-cisteina', 'e920', 'zucchero di canna raffinato'],
                   traces=re.compile(r'^$'),
                   natural=['en:fresh-fruits', 'en:fresh-vegetables', 'en:legumes', 'en:waters', 'en:rices', 'en:olive-oils', 'en:nuts', 'en:cereals-and-potatoes']),
}
VEGAN_CERT = {'en:eu-vegetarian-union-vegan', 'en:vegan-society', 'en:v-label-vegan', 'en:certified-vegan'}

def level(s):
    return 'X' if s is None else 'A' if s >= 95 else 'B' if s >= 85 else 'C' if s >= 60 else 'D' if s >= 20 else 'E'

def clean(t):
    for w in SAFE:
        t = t.replace(w, ' ' * len(w))
    return re.sub(r'maltodestrin\w*', ' ', t)

def score(p, mode):
    R = RULES[mode]
    if not p['ingredients']:
        return None
    if mode == 'glutine':
        if p['registro']: return 97
        if p['claim_sg']: return 92
    elif mode == 'lattosio':
        if p['claim_lf']: return 96
        if p['naturally_lf']: return 90
    else:
        if p['vegan_cert']: return 98
        if p['claim_vegan']: return 90
    t = clean(', '.join(p['ingredients']).lower())
    if any(w in t for w in R['contains']): return 0
    if mode == 'glutine' and 'avena' in t: return 15
    s = 75
    if any(c in R['natural'] for c in p['categories']): s += 8
    if len(p['ingredients']) <= 3: s += 5
    s -= 30 * sum(1 for w in R['low'] if w in t)
    s -= 10 * sum(1 for w in R['ambiguous'] if w in t)
    if p['traces'] and R['traces'].search(p['traces']): s = min(s, 25)
    return max(0, min(s, 84))

def split_ingredients(text):
    return [x.strip() for x in re.split(r',(?![^()]*\))', text or '') if x.strip()]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--parquet', default=PARQUET_URL)
    ap.add_argument('--registro', help='CSV con colonna "ean" dei prodotti del Registro nazionale')
    ap.add_argument('--out', default='out')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    registro = set()
    if a.registro:
        with open(a.registro, newline='', encoding='utf-8') as f:
            registro = {r['ean'].strip() for r in csv.DictReader(f) if r.get('ean')}

    con = duckdb.connect()
    con.execute("SET memory_limit='5GB'; SET threads=4;")
    if a.parquet.startswith('http'):
        con.execute("INSTALL httpfs; LOAD httpfs;")
    # Nel Parquet di Hugging Face alcuni campi sono liste di oggetti {lang, text}: prendo l'italiano se c'è.
    rows = con.execute(f"""
        select code,
          coalesce(list_extract(list_filter(product_name, lambda x: x.lang = 'it'), 1).text, list_extract(product_name, 1).text) as name,
          brands,
          coalesce(list_extract(list_filter(ingredients_text, lambda x: x.lang = 'it'), 1).text, list_extract(ingredients_text, 1).text) as ingr,
          array_to_string(traces_tags, ', ') as traces,
          labels_tags, categories_tags, allergens_tags, traces_tags
        from read_parquet('{a.parquet}')
        where list_contains(countries_tags, 'en:italy') and code is not null
    """).fetchall()

    out_rows, seen = [], {}
    for code, name, brands, ingr, traces, labels, cats, allergens, trace_tags in rows:
        labels = labels or []
        p = dict(ean=code, name=name or 'Senza nome', brand=brands or '', ingredients=split_ingredients(ingr), traces=traces or '',
                 categories=cats or [], claim_sg='en:gluten-free' in labels, registro=code in registro,
                 claim_lf=any(l in labels for l in ('en:lactose-free', 'en:no-lactose', 'it:senza-lattosio')),
                 naturally_lf='it:naturalmente-privo-di-lattosio' in labels,
                 claim_vegan='en:vegan' in labels, vegan_cert=bool(VEGAN_CERT & set(labels)))
        g, l, v = score(p, 'glutine'), score(p, 'lattosio'), score(p, 'vegano')
        if code in seen:  # EAN ripetuto in Open Food Facts: tengo la scheda con più ingredienti
            if len(p['ingredients']) <= len(out_rows[seen[code]]['ingredients']):
                continue
        p.update(score=g, level=level(g), lf_score=l, lf_level=level(l), veg_score=v, veg_level=level(v),
                 allergens=allergens or [], trace_tags=trace_tags or [], category=(cats or [None])[-1],
                 has_ingr=bool(p['ingredients']),
                 ingr_hash=hashlib.sha1('|'.join(p['ingredients']).encode()).hexdigest()[:16] if p['ingredients'] else None)
        if code in seen:
            out_rows[seen[code]] = p
        else:
            seen[code] = len(out_rows)
            out_rows.append(p)

    with open(os.path.join(a.out, 'catalog.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['ean', 'name', 'brand', 'score', 'level', 'lf_score', 'lf_level', 'veg_score', 'veg_level', 'registro',
                    'category', 'allergens', 'traces', 'has_ingr', 'ingr_hash'])
        for p in out_rows:
            w.writerow([p['ean'], p['name'][:120], p['brand'][:80], p['score'], p['level'], p['lf_score'], p['lf_level'], p['veg_score'], p['veg_level'], p['registro'],
                        p['category'], '{' + ','.join(p['allergens']) + '}', '{' + ','.join(p['trace_tags']) + '}', p['has_ingr'], p['ingr_hash']])

    today = datetime.date.today()
    version = today.strftime('%Y%m%d')
    db_path = os.path.join(a.out, f'celi_offline_{version}.db')
    if os.path.exists(db_path): os.remove(db_path)
    db = sqlite3.connect(db_path)
    db.execute('create table products (ean text primary key, name text, brand text, ingredients text, traces text, categories text, claim_sg int, registro int, claim_lf int, naturally_lf int, claim_vegan int, vegan_cert int, allergens text, traces_tags text)')
    db.executemany('insert or replace into products values (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                   [(p['ean'], p['name'], p['brand'], json.dumps(p['ingredients'], ensure_ascii=False), p['traces'], json.dumps(p['categories']),
                     int(p['claim_sg']), int(p['registro']), int(p['claim_lf']), int(p['naturally_lf']), int(p['claim_vegan']), int(p['vegan_cert']), json.dumps(p['allergens']), json.dumps(p['trace_tags'])) for p in out_rows])
    db.commit(); db.execute('vacuum'); db.close()

    json.dump({'version': version, 'date': today.strftime('%d/%m/%Y'), 'count': len(out_rows), 'file': f'celi_offline_{version}.db'},
              open(os.path.join(a.out, 'latest.json'), 'w'))
    print(f'{len(out_rows)} prodotti. Importa out/catalog.csv in Supabase; pubblica out/celi_offline_{version}.db e out/latest.json come nuova Release del repository celi-data.')

if __name__ == '__main__':
    main()
