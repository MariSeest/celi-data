"""
Estrae dal PDF del Ministero della Salute (Registro nazionale alimenti senza glutine,
"Sezione B - elenco in ordine alfabetico per prodotto") un CSV: nome, impresa, codice.
Uso:  python scripts/parse_registro.py SG_ORD_PROD.pdf data/registro.csv
"""
import csv, re, sys
import pdfplumber

COL_IMPRESA, COL_CODICE = 205, 380   # posizioni orizzontali delle colonne nel PDF

def main(pdf_path, out_path):
    rows, cur, data_agg = [], None, ''
    with pdfplumber.open(pdf_path) as pdf:
        m = re.search(r'aggiornato al (\d{2}/\d{2}/\d{4})', pdf.pages[0].extract_text() or '')
        data_agg = m.group(1) if m else ''
        for page in pdf.pages:
            words = page.extract_words(keep_blank_chars=False, use_text_flow=False)
            lines = {}
            for w in words:
                lines.setdefault(round(w['top']), []).append(w)
            for top in sorted(lines):
                ws = sorted(lines[top], key=lambda w: w['x0'])
                text = ' '.join(w['text'] for w in ws)
                if re.match(r'^(PRODOTTO IMPRESA CODICE|SEZIONE|PRODOTTO$|aggiornato|B\.\d|Pagina \d+)', text):
                    continue
                prod = ' '.join(w['text'] for w in ws if w['x0'] < COL_IMPRESA)
                imp = ' '.join(w['text'] for w in ws if COL_IMPRESA <= w['x0'] < COL_CODICE)
                cod = ' '.join(w['text'] for w in ws if w['x0'] >= COL_CODICE)
                if re.fullmatch(r'\d+', cod or ''):
                    cur = {'nome': prod, 'impresa': imp, 'codice': cod}
                    rows.append(cur)
                elif cur and not cod:
                    if prod: cur['nome'] += ' ' + prod
                    if imp: cur['impresa'] += ' ' + imp
    for r in rows:
        r['nome'] = re.sub(r'\s+', ' ', r['nome'].replace('(cid:9)', '')).strip()
        r['impresa'] = re.sub(r'\s+', ' ', r['impresa']).strip()
    with open(out_path, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['nome', 'impresa', 'codice'])
        w.writeheader(); w.writerows(rows)
    with open(out_path.replace('.csv', '_data.txt'), 'w') as f:
        f.write(data_agg)
    print(len(rows), 'prodotti del Registro, aggiornato al', data_agg or '?')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
