"""
Dati aperti di Celì, tre comandi (variabili SUPABASE_URL e SUPABASE_SECRET_KEY):

  python scripts/dati_aperti.py api         -> docs/api/registro.json e registro-variazioni.json (API pubblica, file statici)
  python scripts/dati_aperti.py report 2026 -> docs/report/2026/index.html (report annuale sui dati)
  python scripts/dati_aperti.py off         -> DISATTIVATO: non manda più nulla a Open Food Facts
"""
import datetime, html, json, os, pathlib, sys, time
import requests

DOCS = pathlib.Path(__file__).resolve().parent.parent / 'docs'
UA = {'User-Agent': 'Celi/1.0 (supporto@celiapp.it)'}


def supa(method, path, **kw):
    url = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/' + path
    key = os.environ['SUPABASE_SECRET_KEY']
    h = {'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'}
    h.update(kw.pop('headers', {}))
    r = requests.request(method, url, headers=h, timeout=120, **kw)
    r.raise_for_status()
    return r.json() if r.text else None


def tutte(tabella, colonne, ordine):
    out, da = [], 0
    while True:
        blocco = supa('GET', f'{tabella}?select={colonne}&order={ordine}', headers={'Range': f'{da}-{da + 999}'})
        out += blocco
        if len(blocco) < 1000: return out
        da += 1000


def api():
    cartella = DOCS / 'api'; cartella.mkdir(exist_ok=True)
    oggi = datetime.date.today().isoformat()
    reg = tutte('registro', 'id,nome,impresa,codice,aggiornato', 'id')
    var = tutte('registro_variazioni', 'nome,impresa,codice,tipo,aggiornato,created_at', 'created_at.desc')[:2000]
    meta = {'fonte': 'Registro nazionale dei prodotti senza glutine erogabili, Ministero della Salute', 'licenza': 'Dati pubblici del Ministero della Salute; elaborazione Celì (celiapp.it), CC BY 4.0', 'aggiornato': oggi}
    (cartella / 'registro.json').write_text(json.dumps({**meta, 'prodotti': reg}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (cartella / 'registro-variazioni.json').write_text(json.dumps({**meta, 'variazioni': var}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'API: {len(reg)} prodotti, {len(var)} variazioni')


def report(anno):
    d = supa('POST', 'rpc/report_dati', json={'p_anno': int(anno)})
    n = lambda k: f"{int(d.get(k) or 0):,}".replace(',', '.')
    perc = lambda a, b: f"{(100 * (d.get(a) or 0) / max(1, d.get(b) or 0)):.0f}%"
    righe = [
        ('Scansioni', n('scansioni')), ('Prodotti diversi cercati', n('prodotti_diversi')),
        ('Trovati nel catalogo', f"{n('trovati')} ({perc('trovati', 'scansioni')})"), ('Non trovati', n('non_trovati')),
        ('Dati di prodotto confermati dalla community', n('dati_confermati')), ('Ingredienti trovati online, da verificare', n('proposte_ingredienti')),
        ('Etichette poco chiare segnalate', n('segnalazioni_etichette')), ('Domande alla community', n('domande')),
        ('Prodotti entrati nel Registro nazionale', n('registro_aggiunti')), ('Prodotti usciti dal Registro nazionale', n('registro_rimossi')),
        ('Richiami alimentari del Ministero', n('richiami')),
    ]
    tab = ''.join(f'<tr><th>{html.escape(a)}</th><td>{html.escape(b)}</td></tr>' for a, b in righe)
    pagina = f'''<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Report {anno} sui dati – Celì</title><meta name="description" content="Copertura del catalogo, prodotti non trovati, segnalazioni e Registro nazionale: i numeri di Celì nel {anno}.">
<link rel="stylesheet" href="/css/sito.css?v=10"></head><body>
<section class="phero"><div class="wrap"><p class="crumbs"><a href="/">Celì</a> › Report {anno}</p><h1>Il {anno} di Celì in numeri</h1>
<p class="lead">Quanti prodotti trovate, quanti mancano e cosa ha segnalato la community. Dati aggregati, senza informazioni sulle singole persone.</p></div></section>
<div class="wrap" style="padding:48px 20px"><table class="art" style="display:table;width:100%;max-width:760px">{tab}</table>
<p class="meta">Generato il {datetime.date.today().strftime('%d/%m/%Y')}. Le scansioni contano anche più volte lo stesso prodotto. Licenza CC BY 4.0: puoi riusare questi numeri citando Celì (celiapp.it).</p></div>
<p style="max-width:760px;margin:24px auto;padding:0 20px;font-size:13px;color:#6B6E76">Celì è un'app indipendente e non rappresenta un ente governativo. Fonti ufficiali: <a href="https://www.salute.gov.it/new/it/tema/alimenti-fini-medici-speciali-ed-integratori/registro-nazionale-alimenti-fini-medici-speciali/" rel="noopener">Registro nazionale (Ministero della Salute)</a> · <a href="https://www.salute.gov.it/new/it/avvisi/avvisi-e-richiami-di-prodotti-alimentari/" rel="noopener">Richiami alimentari</a> · <a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2005-07-04;123" rel="noopener">Legge 123/2005</a> · <a href="https://www.gazzettaufficiale.it/eli/gu/2018/08/28/199/sg/pdf" rel="noopener">DM 10 agosto 2018</a></p>
</body></html>'''
    out = DOCS / 'report' / str(anno); out.mkdir(parents=True, exist_ok=True)
    (out / 'index.html').write_text(pagina, encoding='utf-8')
    print('Report scritto in', out)


def off():
    # Spento il 14/12/2026: i dati della community e le correzioni restano solo nel database di Celì.
    print('Invio a Open Food Facts disattivato: il database di Celì non viene condiviso'); return
    user, pw = os.environ.get('OFF_USER'), os.environ.get('OFF_PASSWORD')
    if not user or not pw:
        print('OFF_USER e OFF_PASSWORD non impostati: niente da fare'); return
    righe = supa('POST', 'rpc/off_da_inviare', json={'p_max': 300}) or []
    per = {}
    for r in righe: per.setdefault(r['ean'], {})[r['field']] = r['value']
    campi = {'name': 'product_name_it', 'brand': 'brands', 'ingredients': 'ingredients_text_it', 'traces': 'traces'}
    inviati = 0
    for ean, f in per.items():
        time.sleep(1)
        cur = requests.get(f'https://world.openfoodfacts.org/api/v2/product/{ean}.json', params={'fields': ','.join(campi.values())}, headers=UA, timeout=30)
        esist = (cur.json() or {}).get('product') or {} if cur.ok else {}
        dati = {campi[k]: v for k, v in f.items() if not (esist.get(campi[k]) or '').strip()}   # mai sovrascrivere
        if dati:
            r = requests.post('https://world.openfoodfacts.org/cgi/product_jqm2.pl', headers=UA, timeout=60, data={
                'code': ean, 'user_id': user, 'password': pw, 'lc': 'it', 'lang': 'it',
                'comment': 'Celì (celiapp.it): dato confermato da due persone con la confezione in mano', **dati})
            if not (r.ok and (r.json() or {}).get('status') == 1):
                print(ean, 'non inviato:', r.status_code); continue
            inviati += 1
        supa('POST', 'off_inviati?on_conflict=ean,field', headers={'Prefer': 'resolution=ignore-duplicates'}, json=[{'ean': ean, 'field': k} for k in f])
    print(f'Open Food Facts: {inviati} prodotti aggiornati su {len(per)} controllati')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'api': api()
    elif cmd == 'report': report(sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().year - 1)
    elif cmd == 'off': off()
    else: print(__doc__)
