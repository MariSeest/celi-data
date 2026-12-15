"""
Alimenti sfusi (frutta, verdura, carne, pesce, pane, formaggi al banco…) per il contacarboidrati e la ricerca di Celì.
Valori nutrizionali: tabella CIQUAL dell'agenzia francese ANSES, Licence Ouverte / Open Licence (uso libero, anche commerciale,
citando la fonte: "ANSES – Table de composition nutritionnelle des aliments Ciqual").
Le indicazioni su glutine e lattosio sono nostre (elenco qui sotto), non vengono da CIQUAL.

Uso:   python scripts/ciqual_sfusi.py [percorso_o_url_del_file_xls]
Senza argomento scarica la tabella in inglese (CIQUAL_URL per cambiarla) e la carica nella tabella generic_foods.
Variabili: SUPABASE_URL, SUPABASE_SECRET_KEY (come gli altri script).
"""
import io, os, re, sys, time
import requests
import pandas as pd

# Il vecchio indirizzo sul sito ANSES non risponde più: la stessa tabella è pubblicata da ANSES anche su Zenodo
CIQUAL_URLS = [os.environ['CIQUAL_URL']] if os.environ.get('CIQUAL_URL') else [
    'https://zenodo.org/records/4770202/files/Table%20Ciqual%202020_ENG_2020%2007%2007.xls?download=1',
    'https://ciqual.anses.fr/cms/sites/default/files/inline-files/Table%20Ciqual%202020_ENG_2020%2007%2007.xls',
]

def scarica(src):
    if src != 'auto' and not src.startswith('http'):
        return open(src, 'rb').read()
    for url in ([src] if src != 'auto' else CIQUAL_URLS):
        try:
            r = requests.get(url, timeout=120)
            if r.ok and r.content[:4] in (b'\xd0\xcf\x11\xe0', b'PK\x03\x04'):   # file Excel vero, non una pagina di errore
                print('Scaricato da', url.split('?')[0]); return r.content
            print('Non valido:', url, r.status_code)
        except requests.RequestException as e:
            print('Non raggiungibile:', url, e)
    sys.exit('CIQUAL: nessun indirizzo ha restituito la tabella')

# (nome italiano, sinonimi, glutine, lattosio, contiene latte, espressioni per trovare la riga inglese di CIQUAL)
# glutine/lattosio: 'no' | 'si' | 'forse' (dipende dalla ricetta o dalla contaminazione) | 'poco' (lattosio < 0,1 g/100 g circa, formaggi stagionati)
F = [
  # Frutta
  ('Mela', 'mele', 'no', 'no', False, [r'^apple, pulp and peel, raw', r'^apple, raw']),
  ('Pera', 'pere', 'no', 'no', False, [r'^pear, pulp and peel, raw', r'^pear, raw']),
  ('Banana', 'banane', 'no', 'no', False, [r'^banana, pulp, raw', r'^banana, raw']),
  ('Arancia', 'arance', 'no', 'no', False, [r'^orange, pulp, raw', r'^orange, raw']),
  ('Mandarino', 'mandarini clementine', 'no', 'no', False, [r'^clementine|^mandarin|^tangerine']),
  ('Limone', 'limoni', 'no', 'no', False, [r'^lemon, pulp, raw', r'^lemon, raw']),
  ('Pompelmo', '', 'no', 'no', False, [r'^grapefruit, pulp, raw', r'^grapefruit']),
  ('Uva', 'uva bianca uva nera', 'no', 'no', False, [r'^grape, white, raw', r'^grape, raw', r'^grape']),
  ('Fragole', 'fragola', 'no', 'no', False, [r'^strawberry, raw', r'^strawberry']),
  ('Ciliegie', 'ciliegia', 'no', 'no', False, [r'^cherry, raw', r'^cherry']),
  ('Pesca', 'pesche', 'no', 'no', False, [r'^peach, pulp and peel, raw', r'^peach, raw', r'^peach']),
  ('Albicocca', 'albicocche', 'no', 'no', False, [r'^apricot, pulp and peel, raw', r'^apricot, raw', r'^apricot']),
  ('Susina', 'susine prugne', 'no', 'no', False, [r'^plum, raw', r'^plum']),
  ('Kiwi', '', 'no', 'no', False, [r'^kiwi']),
  ('Ananas', '', 'no', 'no', False, [r'^pineapple, pulp, raw', r'^pineapple, raw', r'^pineapple']),
  ('Melone', 'melone giallo cantalupo', 'no', 'no', False, [r'^melon, cantaloupe', r'^melon']),
  ('Anguria', 'cocomero', 'no', 'no', False, [r'^watermelon']),
  ('Fichi', 'fico', 'no', 'no', False, [r'^fig, raw', r'^fig\b']),
  ('Cachi', 'caco kaki', 'no', 'no', False, [r'^persimmon', r'^kaki']),
  ('Mango', '', 'no', 'no', False, [r'^mango, pulp, raw', r'^mango']),
  ('Melagrana', 'melograno', 'no', 'no', False, [r'^pomegranate']),
  ('Mirtilli', 'mirtillo', 'no', 'no', False, [r'^blueberry|^bilberry']),
  ('Lamponi', 'lampone', 'no', 'no', False, [r'^raspberry, raw', r'^raspberry']),
  ('Avocado', '', 'no', 'no', False, [r'^avocado']),
  ('Datteri secchi', 'dattero', 'no', 'no', False, [r'^date, dried|^date, dry|^date, pulp']),
  ('Prugne secche', '', 'no', 'no', False, [r'^prune', r'^plum, dried']),
  ('Uvetta', 'uva passa', 'no', 'no', False, [r'^raisin']),
  # Verdura
  ('Patate lesse', 'patata bollita', 'no', 'no', False, [r'^potato, boiled', r'^potato, cooked in water', r'^potato, steamed']),
  ('Patate crude', 'patata', 'no', 'no', False, [r'^potato, raw', r'^potato, flesh, raw']),
  ('Patate dolci', 'patata americana', 'no', 'no', False, [r'^sweet potato, raw', r'^sweet potato']),
  ('Pomodoro', 'pomodori', 'no', 'no', False, [r'^tomato, raw', r'^tomato']),
  ('Zucchina', 'zucchine', 'no', 'no', False, [r'^courgette, pulp and peel, raw', r'^courgette, raw', r'^courgette|^zucchini']),
  ('Melanzana', 'melanzane', 'no', 'no', False, [r'^eggplant, raw|^aubergine, raw', r'^eggplant|^aubergine']),
  ('Peperone', 'peperoni', 'no', 'no', False, [r'^sweet pepper, red, raw', r'^sweet pepper, raw', r'^sweet pepper|^pepper, sweet']),
  ('Carota', 'carote', 'no', 'no', False, [r'^carrot, raw', r'^carrot']),
  ('Cipolla', 'cipolle', 'no', 'no', False, [r'^onion, raw', r'^onion']),
  ('Insalata', 'lattuga', 'no', 'no', False, [r'^lettuce, raw', r'^lettuce']),
  ('Spinaci', 'spinacio', 'no', 'no', False, [r'^spinach, raw', r'^spinach']),
  ('Broccoli', 'broccolo', 'no', 'no', False, [r'^broccoli, raw', r'^broccoli']),
  ('Cavolfiore', '', 'no', 'no', False, [r'^cauliflower, raw', r'^cauliflower']),
  ('Cavolo cappuccio', 'verza cavolo', 'no', 'no', False, [r'^cabbage, white, raw|^cabbage, raw', r'^cabbage']),
  ('Finocchio', 'finocchi', 'no', 'no', False, [r'^fennel, raw', r'^fennel']),
  ('Cetriolo', 'cetrioli', 'no', 'no', False, [r'^cucumber, pulp and peel, raw', r'^cucumber']),
  ('Zucca', '', 'no', 'no', False, [r'^pumpkin, raw', r'^pumpkin|^squash']),
  ('Funghi champignon', 'funghi', 'no', 'no', False, [r'^cultivated mushroom, raw|^mushroom, raw', r'^mushroom']),
  ('Asparagi', 'asparago', 'no', 'no', False, [r'^asparagus']),
  ('Carciofo', 'carciofi', 'no', 'no', False, [r'^artichoke']),
  ('Fagiolini', 'cornetti', 'no', 'no', False, [r'^green bean, raw', r'^green bean']),
  ('Piselli', 'pisello', 'no', 'no', False, [r'^pea, raw|^green pea, raw', r'^pea\b|^green pea']),
  ('Mais dolce', 'mais pannocchia', 'no', 'no', False, [r'^sweet corn']),
  ('Sedano', '', 'no', 'no', False, [r'^celery stalk, raw|^celery, raw', r'^celery']),
  ('Rucola', '', 'no', 'no', False, [r'^rocket|^arugula']),
  ('Barbabietola', 'rapa rossa', 'no', 'no', False, [r'^beetroot']),
  # Legumi (attenzione alle contaminazioni con cereali negli sfusi)
  ('Lenticchie cotte', 'lenticchie', 'no', 'no', False, [r'^lentil.*cooked', r'^lentil']),
  ('Ceci cotti', 'ceci', 'no', 'no', False, [r'^chickpea.*cooked', r'^chickpea']),
  ('Fagioli cotti', 'fagioli borlotti cannellini', 'no', 'no', False, [r'^kidney bean.*cooked|^white bean.*cooked|^bean.*cooked', r'^kidney bean|^white bean']),
  # Cereali e farinacei
  ('Riso bianco cotto', 'riso', 'no', 'no', False, [r'^rice, white, cooked', r'^rice.*cooked']),
  ('Riso integrale cotto', 'riso integrale', 'no', 'no', False, [r'^rice, brown, cooked|^rice, wholegrain, cooked', r'^rice, brown']),
  ('Pasta di semola cotta', 'pasta', 'si', 'no', False, [r'^pasta, cooked|^pasta.*cooked', r'^pasta']),
  ('Pane comune', 'pane', 'si', 'no', False, [r'^bread, french|^baguette|^bread, white', r'^bread']),
  ('Pane integrale', '', 'si', 'no', False, [r'^bread, wholemeal|^wholemeal bread|^bread, whole']),
  ('Polenta', 'farina di mais', 'forse', 'no', False, [r'^polenta|^maize.*semolina|^corn.*semolina']),
  ('Quinoa cotta', 'quinoa', 'no', 'no', False, [r'^quinoa.*cooked', r'^quinoa']),
  ('Grano saraceno', '', 'forse', 'no', False, [r'^buckwheat']),
  ('Fiocchi d\'avena', 'avena', 'forse', 'no', False, [r'^oat flake|^oatmeal|^rolled oat', r'^oat']),
  ('Couscous cotto', 'cous cous', 'si', 'no', False, [r'^couscous.*cooked|^semolina.*cooked', r'^couscous']),
  ('Farro cotto', 'farro', 'si', 'no', False, [r'^spelt']),
  ('Orzo perlato cotto', 'orzo', 'si', 'no', False, [r'^barley, pearl', r'^barley']),
  ('Gnocchi di patate', 'gnocchi', 'si', 'forse', False, [r'^gnocchi']),
  ('Pizza margherita', 'pizza', 'si', 'si', True, [r'^pizza, tomato and cheese|^pizza, cheese|^pizza']),
  ('Focaccia', '', 'si', 'no', False, [r'^focaccia|^fougasse']),
  ('Cornetto', 'croissant brioche', 'si', 'si', True, [r'^croissant']),
  # Carne, pesce, uova (al naturale)
  ('Petto di pollo', 'pollo', 'no', 'no', False, [r'^chicken, breast.*raw|^chicken, breast', r'^chicken']),
  ('Tacchino', 'fesa di tacchino', 'no', 'no', False, [r'^turkey, breast|^turkey']),
  ('Manzo', 'carne di manzo bistecca', 'no', 'no', False, [r'^beef, steak|^beef, rumpsteak|^beef', ]),
  ('Maiale', 'lonza braciola', 'no', 'no', False, [r'^pork, loin|^pork']),
  ('Vitello', '', 'no', 'no', False, [r'^veal']),
  ('Agnello', '', 'no', 'no', False, [r'^lamb']),
  ('Prosciutto crudo', 'crudo', 'no', 'no', False, [r'^raw ham|^dry-cured ham|^cured ham']),
  ('Prosciutto cotto', 'cotto', 'forse', 'forse', False, [r'^cooked ham|^ham, cooked|^ham']),
  ('Salame', '', 'forse', 'forse', False, [r'^dry sausage|^salami']),
  ('Salmone', '', 'no', 'no', False, [r'^salmon, raw', r'^salmon']),
  ('Tonno fresco', 'tonno', 'no', 'no', False, [r'^tuna, raw', r'^tuna']),
  ('Merluzzo', 'nasello baccalà', 'no', 'no', False, [r'^cod, raw', r'^cod\b|^hake']),
  ('Orata', '', 'no', 'no', False, [r'^sea bream|^gilthead']),
  ('Branzino', 'spigola', 'no', 'no', False, [r'^sea bass|^bass']),
  ('Gamberi', 'gamberetti', 'no', 'no', False, [r'^shrimp|^prawn']),
  ('Cozze', '', 'no', 'no', False, [r'^mussel']),
  ('Uova', 'uovo', 'no', 'no', False, [r'^egg, raw|^egg, whole, raw', r'^egg, whole']),
  # Latte e formaggi al banco
  ('Latte intero', 'latte', 'no', 'si', True, [r'^milk, whole|^whole milk']),
  ('Latte parzialmente scremato', 'latte ps', 'no', 'si', True, [r'^milk, semi-skimmed|^semi-skimmed milk']),
  ('Yogurt bianco', 'yogurt', 'no', 'si', True, [r'^yogurt, plain|^yoghurt, plain|^plain yogurt', r'^yog']),
  ('Burro', '', 'no', 'poco', True, [r'^butter']),
  ('Parmigiano Reggiano', 'parmigiano grana padano grana', 'no', 'poco', True, [r'^parmesan']),
  ('Pecorino', '', 'no', 'poco', True, [r'^pecorino|^sheep.*cheese']),
  ('Mozzarella', '', 'no', 'si', True, [r'^mozzarella']),
  ('Ricotta', '', 'no', 'si', True, [r'^ricotta']),
  ('Emmental', 'groviera', 'no', 'poco', True, [r'^emmental']),
  ('Gorgonzola', 'erborinato', 'no', 'forse', True, [r'^gorgonzola|^blue cheese|^roquefort']),
  ('Stracchino', 'crescenza', 'no', 'si', True, [r'^fresh cheese|^cream cheese']),
  ('Gelato alla crema', 'gelato', 'forse', 'si', True, [r'^ice cream']),
  # Varie
  ('Olio extravergine d\'oliva', 'olio', 'no', 'no', False, [r'^olive oil, extra virgin|^olive oil']),
  ('Zucchero', 'zucchero bianco', 'no', 'no', False, [r'^sugar, white|^white sugar|^sugar']),
  ('Miele', '', 'no', 'no', False, [r'^honey']),
  ('Noci', 'noce', 'no', 'no', False, [r'^walnut']),
  ('Mandorle', 'mandorla', 'no', 'no', False, [r'^almond, raw|^almond']),
  ('Nocciole', 'nocciola', 'no', 'no', False, [r'^hazelnut']),
  ('Arachidi', 'noccioline', 'no', 'no', False, [r'^peanut']),
  ('Pistacchi', '', 'no', 'no', False, [r'^pistachio']),
  ('Cioccolato fondente', 'cioccolato', 'forse', 'forse', False, [r'^chocolate, dark|^dark chocolate']),
  ('Castagne', 'caldarroste', 'no', 'no', False, [r'^chestnut']),
]

def to_num(v):
    if v is None or (isinstance(v, float) and pd.isna(v)):
        return None
    s = str(v).strip().replace(',', '.')
    if s in ('', '-'):
        return None
    if s.lower().startswith('trace'):
        return 0.0
    s = s.replace('<', '').strip()
    try:
        return round(float(s), 1)
    except ValueError:
        return None

def col(df, *pats):
    for c in df.columns:
        lc = str(c).lower()
        if any(p in lc for p in pats):
            return c
    raise SystemExit(f'Colonna non trovata: {pats}. Colonne: {list(df.columns)[:15]}…')

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else 'auto'
    raw = scarica(src)
    df = pd.read_excel(io.BytesIO(raw))
    c_code, c_name = col(df, 'alim_code'), col(df, 'alim_nom_eng', 'alim_nom_fr')
    c_sug, c_carb, c_fib = col(df, 'sugars (g/100'), col(df, 'carbohydrate (g/100'), col(df, 'fibres (g/100', 'fibre (g/100')
    df['_n'] = df[c_name].astype(str).str.lower().str.strip()
    rows, missing = [], []
    for it, aliases, gl, la, milk, pats in F:
        hit = None
        for p in pats:
            m = df[df['_n'].str.contains(p, regex=True)]
            if len(m):
                raw_rows = m[m['_n'].str.contains('raw')]
                hit = (raw_rows if len(raw_rows) and 'cooked' not in p and 'boiled' not in p else m).iloc[0]
                break
        if hit is None:
            missing.append(it); continue
        rows.append({'code': str(int(hit[c_code])), 'name_it': it, 'aliases': aliases or None, 'grp': None,
                     'sugars': to_num(hit[c_sug]), 'carbs': to_num(hit[c_carb]), 'fiber': to_num(hit[c_fib]),
                     'gluten': gl, 'lactose': la, 'milk': milk, 'source_name': str(hit[c_name])})
    # due voci italiane possono puntare alla stessa riga CIQUAL: teniamo la prima
    seen, uniq = set(), []
    for r in rows:
        if r['code'] in seen: continue
        seen.add(r['code']); uniq.append(r)
    print(f'Trovati {len(uniq)} alimenti; non trovati ({len(missing)}): {", ".join(missing)}')
    if os.environ.get('DRY_RUN'):
        for r in uniq: print(r['name_it'], '←', r['source_name'], r['carbs'], r['sugars'])
        return
    url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/generic_foods?on_conflict=code'
    key = os.environ['SUPABASE_SECRET_KEY']
    head = {'apikey': key, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal'}
    if key.startswith('eyJ'): head['Authorization'] = f'Bearer {key}'
    for attempt in range(5):
        r = requests.post(url, json=uniq, headers=head, timeout=60)
        if r.ok: print('Caricati in generic_foods'); return
        print('Errore', r.status_code, r.text[:300]); time.sleep(5 * (attempt + 1))
    sys.exit(1)

if __name__ == '__main__':
    main()
