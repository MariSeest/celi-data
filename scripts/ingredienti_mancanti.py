"""
Cerca online gli ingredienti dei prodotti che nel catalogo non li hanno, e li propone "da verificare".

Fonti, tutte gratuite e con licenza aperta:
  1. Open Food Facts in tempo reale (API): la scheda può essere stata completata dopo il file settimanale.
     Si prende il testo in italiano, altrimenti in un'altra lingua (segnata).
  2. Se il testo non c'è ma su Open Food Facts c'è la FOTO degli ingredienti: la foto viene letta con
     Tesseract (OCR gratuito) qui su GitHub Actions. Si usano solo foto recenti (vedi MAX_ANNI).

Niente siti di supermercati: i loro testi non sono dati aperti e copiarli viola le condizioni d'uso.
Le proposte NON contano nel punteggio: diventano ufficiali solo quando una persona con la confezione
davanti conferma che il testo coincide (funzione submit_product_data, file supabase/ingredienti_proposti.sql).

Uso (variabili SUPABASE_URL e SUPABASE_SECRET_KEY):
  python scripts/ingredienti_mancanti.py --max 1500
"""
import argparse, datetime, io, os, re, subprocess, sys, tempfile, time
import requests

UA = {'User-Agent': 'Celi/1.0 (supporto@celiapp.it)'}
OFF = 'https://world.openfoodfacts.org/api/v2/product/{}.json'
CAMPI = 'code,lang,ingredients_text,ingredients_text_it,ingredients_text_en,ingredients_text_fr,ingredients_text_de,ingredients_text_es,traces,traces_from_ingredients,images,selected_images,last_modified_t'
MAX_ANNI = 3          # foto più vecchie di così: la ricetta potrebbe essere cambiata
PAUSA = 0.7           # Open Food Facts chiede al massimo 100 letture al minuto

HEAD = re.compile(r'(ingredienti|ingredients|ingrédients|ingredientes|zutaten)\s*[:.]?', re.I)
FINE = re.compile(r'pu[òo] contenere|tracce di|conservare|valori nutrizionali|da consumarsi|prodotto (e confezionato )?in|lotto|may contain|traces of|store in|nutrition|peut contenir|traces de|à conserver|puede contener|trazas de|kann spuren|spuren von|nährwert', re.I)
TRACCE = re.compile(r'(pu[òo] contenere[^.]*|tracce di[^.]*|may contain[^.]*|peut contenir[^.]*|puede contener[^.]*|kann spuren[^.]*|spuren von[^.]*)', re.I)


def leggi_etichetta(testo):
    """Stessa logica di parseLabel in celi-app/src/ocr.js. Ritorna (ingredienti, tracce, dubbi)."""
    t = re.sub(r'\s+', ' ', testo or '').strip()
    m = HEAD.search(t)
    corpo = t[m.end():] if m else t
    f = FINE.search(corpo)
    if f and f.start() > 0:
        corpo = corpo[:f.start()]
    dubbi = []
    if not m: dubbi.append('senza la parola "Ingredienti"')
    coda = corpo.strip()
    if not f and coda and not re.search(r'[.)\]]$', coda): dubbi.append('la lista potrebbe continuare')
    if coda.count('(') > coda.count(')'): dubbi.append('parentesi aperta')
    ingr = [re.sub(r'\s+', ' ', x).strip().rstrip('.').strip() for x in re.split(r'[,;](?![^()]*\))', corpo)]
    ingr = [x for x in ingr if len(x) > 1]
    tr = TRACCE.search(t)
    return ingr, (tr.group(1).strip() if tr else ''), dubbi


def plausibile(ingr):
    # OCR rumoroso: almeno 2 ingredienti, parole vere, niente righe lunghissime
    if len(ingr) < 2: return False
    lettere = sum(len(re.findall(r'[a-zàèéìòù]', x.lower())) for x in ingr)
    tot = sum(len(x) for x in ingr)
    return tot > 0 and lettere / tot > 0.7 and max(len(x) for x in ingr) < 160


def foto_ingredienti(p):
    """URL e data della foto degli ingredienti scelta su OFF (italiano prima)."""
    sel = (p.get('selected_images') or {}).get('ingredients') or {}
    urls = sel.get('display') or sel.get('small') or {}
    imgs = p.get('images') or {}
    for lang in ['it'] + [l for l in urls if l != 'it']:
        url = urls.get(lang)
        if not url: continue
        meta = imgs.get(f'ingredients_{lang}') or {}
        raw = imgs.get(str(meta.get('imgid'))) or {}
        t = raw.get('uploaded_t') or meta.get('uploaded_t') or p.get('last_modified_t')
        try: t = int(t)
        except (TypeError, ValueError): t = None
        return url.replace('.400.jpg', '.full.jpg'), lang, t
    return None, None, None


def ocr(url, lang):
    r = requests.get(url, headers=UA, timeout=30)
    r.raise_for_status()
    with tempfile.NamedTemporaryFile(suffix='.jpg') as f:
        f.write(r.content); f.flush()
        lingue = {'it': 'ita', 'en': 'eng', 'fr': 'fra', 'de': 'deu', 'es': 'spa'}.get(lang, 'ita') + ('+ita' if lang != 'it' else '')
        out = subprocess.run(['tesseract', f.name, 'stdout', '-l', lingue, '--psm', '6'], capture_output=True, text=True, timeout=120)
        return out.stdout


def supa(method, path, **kw):
    url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/' + path
    key = os.environ['SUPABASE_SECRET_KEY']
    h = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'}
    h.update(kw.pop('headers', {}))
    r = requests.request(method, url, headers=h, timeout=60, **kw)
    r.raise_for_status()
    return r.json() if r.text else None


def da_cercare(n):
    """Prodotti senza ingredienti: prima i più cercati nell'app, poi quelli del Registro, poi il resto.
    Si saltano quelli già proposti negli ultimi 30 giorni o già completati dalla community."""
    return supa('POST', 'rpc/ingredienti_da_cercare', json={'p_max': n}) or []


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--max', type=int, default=5000)
    ap.add_argument('--minuti', type=int, default=270)
    a = ap.parse_args()
    try:
        n = supa('POST', 'rpc/proponi_stesso_prodotto', json={'p_max': 20000})
        print(n, 'proposte prese da un altro formato dello stesso prodotto')
    except Exception as e:
        print('stesso prodotto: salto,', str(e)[:120])
    lista = da_cercare(a.max)
    fine = time.time() + a.minuti * 60   # si ferma da solo prima del limite di GitHub: il resto la settimana dopo
    print(len(lista), 'prodotti senza ingredienti da cercare')
    limite = time.time() - MAX_ANNI * 365 * 86400
    trovati = foto = 0
    for i, row in enumerate(lista):
        if time.time() > fine:
            print('Tempo finito dopo', i, 'prodotti: gli altri alla prossima esecuzione'); break
        ean = row['ean']
        try:
            time.sleep(PAUSA)
            r = requests.get(OFF.format(ean), params={'fields': CAMPI}, headers=UA, timeout=30)
            if r.status_code == 404: continue
            r.raise_for_status()
            p = (r.json() or {}).get('product') or {}
            testo, lingua, fonte, url_foto, data = None, None, None, None, p.get('last_modified_t')
            for lg in ('it', 'en', 'fr', 'es', 'de'):
                if (p.get(f'ingredients_text_{lg}') or '').strip():
                    testo, lingua, fonte = p[f'ingredients_text_{lg}'], lg, 'off_testo'; break
            if not testo and (p.get('ingredients_text') or '').strip():
                testo, lingua, fonte = p['ingredients_text'], p.get('lang') or '?', 'off_testo'
            if not testo:
                url_foto, lg, t = foto_ingredienti(p)
                if url_foto and t and t >= limite:
                    testo, lingua, fonte, data = ocr(url_foto, lg), lg, 'off_foto', t
            if not testo: continue
            ingr, tracce, dubbi = leggi_etichetta(testo if fonte == 'off_foto' else 'Ingredienti: ' + testo)
            if fonte == 'off_testo':
                dubbi = []   # testo già trascritto da una persona su Open Food Facts
                if not tracce and p.get('traces'):
                    tracce = 'Può contenere: ' + re.sub(r'\b[a-z]{2}:', '', p['traces']).replace('-', ' ').replace(',', ', ')
            if not plausibile(ingr): continue
            supa('POST', 'ingredienti_proposti?on_conflict=ean', headers={'Prefer': 'resolution=merge-duplicates'}, json={
                'ean': ean, 'ingredients': ', '.join(ingr)[:3000], 'traces': tracce[:500], 'lingua': lingua, 'fonte': fonte,
                'fonte_url': f'https://it.openfoodfacts.org/prodotto/{ean}', 'foto_url': url_foto,
                'data_dato': datetime.datetime.fromtimestamp(int(data), datetime.timezone.utc).isoformat() if data else None,
                'dubbi': dubbi, 'stato': 'da_verificare', 'cercato_il': datetime.datetime.now(datetime.timezone.utc).isoformat()})
            trovati += 1; foto += fonte == 'off_foto'
        except Exception as e:
            print(ean, 'errore:', str(e)[:120])
        finally:
            # segna comunque come cercato, così la prossima volta si passa ad altri prodotti
            try: supa('POST', 'rpc/ingredienti_cercato', json={'p_ean': ean})
            except Exception: pass
        if i % 100 == 99: print(i + 1, 'controllati,', trovati, 'trovati')
    print(f'Fatto: {trovati} proposte ({foto} lette dalle foto) su {len(lista)} prodotti')


if __name__ == '__main__':
    main()
