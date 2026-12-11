"""
Pagine web per i motori di ricerca (43), rigenerate ogni settimana dal workflow "Catalogo settimanale".
- docs/prodotti/<ean>.html  per i prodotti del Registro nazionale (senza glutine erogabili)
- docs/locali/<citta>.html  per i locali con opzioni senza glutine, città per città
- docs/sitemap.xml e docs/robots.txt
Pagine statiche, leggere, senza tracciamento. I dati vengono da Supabase (catalogo e locali, già pubblici nell'app).
"""
import os, re, sys, html, json, shutil, unicodedata, datetime
import requests

SITE = 'https://celiapp.it'
OUT = 'docs'
URL = os.environ['SUPABASE_URL'].rstrip('/') + '/rest/v1/'
KEY = os.environ['SUPABASE_SECRET_KEY']
HEAD = {'apikey': KEY}
if KEY.startswith('eyJ'): HEAD['Authorization'] = f'Bearer {KEY}'

COL = {'A': '#0b7a4b', 'B': '#2fa866', 'C': '#d9a900', 'D': '#ef7d22', 'E': '#d7263d', 'X': '#8a8f98'}
GL = {'A': 'Certificato senza glutine', 'B': 'Senza glutine dichiarato', 'C': 'Probabilmente senza glutine', 'D': 'Attenzione: possibili tracce', 'E': 'Contiene glutine', 'X': 'Dati insufficienti'}
LF = {'A': 'Senza lattosio', 'B': 'Senza lattosio', 'C': 'Probabilmente senza lattosio', 'D': 'Attenzione', 'E': 'Contiene lattosio', 'X': 'Dati insufficienti'}

def get_all(table, select, filt=''):
    rows, start = [], 0
    while True:
        r = requests.get(f'{URL}{table}?select={select}{filt}', headers={**HEAD, 'Range': f'{start}-{start + 999}'}, timeout=120)
        r.raise_for_status()
        part = r.json(); rows += part
        if len(part) < 1000: return rows
        start += 1000

def slug(s):
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:60] or 'altro'

E = html.escape
CSS = """:root{color-scheme:light dark;--bg:light-dark(#fff,#121212);--ink:light-dark(#141414,#f2f2f2);--mut:light-dark(#5f5f5f,#a8a8a8);--card:light-dark(#f5f5f5,#1e1e1e);--red:#c8102e}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
header{background:var(--red);color:#fff;padding:14px max(5vw,16px);font-weight:700;font-size:20px}header a{color:#fff;text-decoration:none}
main{max-width:640px;margin:0 auto;padding:20px max(5vw,16px) 48px}h1{font-size:26px;line-height:1.2;margin:0 0 6px}
.row{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:14px;padding:12px 14px;margin:10px 0}
.dot{width:16px;height:16px;border-radius:50%;flex:none}.mut{color:var(--mut);font-size:15px}
.btn{display:inline-block;background:var(--red);color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:700;margin-top:14px}
ul{padding-left:20px}li{margin:6px 0}a{color:var(--red)}footer{max-width:640px;margin:0 auto;padding:0 max(5vw,16px) 40px;font-size:13px;color:var(--mut)}"""

def page(title, desc, body, path, jsonld=None):
    return f"""<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{SITE}/{path}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{SITE}/{path}">
{f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ''}
<style>{CSS}</style></head><body><header><a href="{SITE}/">Celì</a></header><main>{body}</main>
<footer>Informazioni indicative basate sulle etichette e sui dati pubblici (Open Food Facts, Registro nazionale del Ministero della Salute, OpenStreetMap): leggi sempre la confezione e chiedi al personale del locale. Celì non è affiliata né certificata da AIC.</footer></body></html>"""

def main():
    oggi = datetime.date.today().isoformat()
    urls = []
    # ---- Prodotti del Registro ----
    prods = get_all('catalog', 'ean,name,brand,level,lf_level,score', '&registro=eq.true&order=ean')
    if len(prods) < 50: sys.exit('Troppi pochi prodotti: non tocco le pagine')
    shutil.rmtree(f'{OUT}/prodotti', ignore_errors=True); os.makedirs(f'{OUT}/prodotti')
    for p in prods:
        name, brand, lv = p['name'] or 'Prodotto', p.get('brand') or '', p.get('level') or 'X'
        path = f"prodotti/{p['ean']}.html"
        t = f"{name}{' ' + brand if brand else ''}: è senza glutine? – Celì"
        d = f"{name}{' di ' + brand if brand else ''} è nel Registro nazionale dei prodotti senza glutine (erogabile con i buoni SSN). Verifica con Celì anche lattosio e altri allergeni."
        body = f"""<h1>{E(name)}</h1><p class="mut">{E(brand)}{' · ' if brand else ''}EAN {p['ean']}</p>
<div class="row"><span class="dot" style="background:{COL.get(lv, COL['X'])}"></span><div><b>{GL.get(lv, GL['X'])}</b><div class="mut">Nel Registro nazionale del Ministero della Salute: erogabile con i buoni SSN per la celiachia</div></div></div>
{f'<div class="row"><span class="dot" style="background:{COL.get(p.get("lf_level") or "X")}"></span><div><b>{LF.get(p.get("lf_level") or "X")}</b><div class="mut">Valutazione sul lattosio</div></div></div>' if p.get('lf_level') else ''}
<a class="btn" href="{SITE}/p.html?ean={p['ean']}">Apri la scheda completa</a>
<p class="mut" style="margin-top:20px">Con l'app Celì scansioni il codice a barre e vedi subito se un prodotto è adatto a te: senza glutine, lattosio, vegano, 14 allergeni.</p>"""
        ld = {'@context': 'https://schema.org', '@type': 'Product', 'name': name, 'gtin13' if len(p['ean']) == 13 else 'gtin': p['ean'], **({'brand': {'@type': 'Brand', 'name': brand}} if brand else {})}
        open(f'{OUT}/{path}', 'w', encoding='utf-8').write(page(t, d, body, path, ld)); urls.append(path)
    # ---- Locali per città ----
    venues = get_all('venues', 'name,kind,address,gf,source,lat,lng', '&order=name')
    by_city = {}
    for v in venues:
        city = (v.get('address') or '').split(',')[-1].strip()
        if len(city) < 2 or any(ch.isdigit() for ch in city): continue
        by_city.setdefault(city, []).append(v)
    os.makedirs(f'{OUT}/locali', exist_ok=True)
    for f in os.listdir(f'{OUT}/locali'):   # rifà le pagine delle città, non la pagina principale (scritta da sito_pagine.py)
        if f.endswith('.html') and f != 'index.html': os.remove(f'{OUT}/locali/{f}')
    index = []
    for city, vs in sorted(by_city.items()):
        if len(vs) < 2: continue
        path = f'locali/{slug(city)}.html'
        n_only = sum(1 for v in vs if v.get('gf') == 'only')
        t = f"Senza glutine a {city}: {len(vs)} locali – Celì"
        d = f"Ristoranti, pizzerie, bar e gelaterie con opzioni senza glutine a {city}" + (f", di cui {n_only} 100% senza glutine." if n_only else ".")
        items = ''.join(f"<li><b>{E(v['name'])}</b> <span class='mut'>{E(v.get('kind') or '')}{' · ' + E(v['address']) if v.get('address') else ''}{' · 100% senza glutine' if v.get('gf') == 'only' else ''}</span></li>" for v in sorted(vs, key=lambda x: (x.get('gf') != 'only', x['name'])))
        body = f"<h1>Senza glutine a {E(city)}</h1><p class='mut'>{len(vs)} locali segnalati su OpenStreetMap e dalla community di Celì. Non sono certificati: chiedi sempre come vengono preparati i piatti.</p><ul>{items}</ul><a class='btn' href='{SITE}/'>Scopri l'app Celì</a>"
        open(f'{OUT}/{path}', 'w', encoding='utf-8').write(page(t, d, body, path)); urls.append(path); index.append((city, path, len(vs)))
    lista = "<ul>" + ''.join(f"<li><a href='/{p}'>{E(c)}</a> <span class='meta'>({n} locali)</span></li>" for c, p, n in index) + "</ul>"
    li_path = f'{OUT}/locali/index.html'
    if os.path.exists(li_path) and '<!-- celi:citta -->' in open(li_path, encoding='utf-8').read():
        t = open(li_path, encoding='utf-8').read()
        t = re.sub(r'<!-- celi:citta -->.*?<!-- /celi:citta -->', lambda _: '<!-- celi:citta -->' + lista + '<!-- /celi:citta -->', t, flags=re.S)
        open(li_path, 'w', encoding='utf-8').write(t)
    else:
        open(li_path, 'w', encoding='utf-8').write(page('Locali senza glutine in Italia, città per città – Celì', 'Elenco delle città con locali con opzioni senza glutine.', '<h1>Locali senza glutine in Italia</h1>' + lista, 'locali/'))
    # ---- Sitemap e robots ----
    # tutte le pagine statiche del sito (cartelle con index.html), tranne quelle che non vanno su Google
    escluse = {'prodotti', 'area-riservata'}
    base = ['']
    for radice, dirs, files in os.walk(OUT):
        rel = os.path.relpath(radice, OUT).replace(os.sep, '/')
        if rel == '.' or rel.split('/')[0] in escluse or rel.startswith('.') or 'index.html' not in files: continue
        base.append(rel + '/')
    base = [''] + sorted(set(base) - {''}) + ['privacy.html', 'termini.html']
    sm = ''.join(f'<url><loc>{SITE}/{u}</loc><lastmod>{oggi}</lastmod></url>' for u in dict.fromkeys(base + urls))
    open(f'{OUT}/sitemap.xml', 'w').write(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{sm}</urlset>')
    # Le pagine operative hanno <meta name="robots" content="noindex">: non le elenco qui, per non pubblicizzarne gli indirizzi
    open(f'{OUT}/robots.txt', 'w').write(f"User-agent: *\nAllow: /\n# esca per chi ignora le regole: è l'honeypot\nDisallow: /area-riservata/\nSitemap: {SITE}/sitemap.xml\n")
    print(len(prods), 'pagine prodotto,', len(index), 'pagine città')

if __name__ == '__main__':
    main()
