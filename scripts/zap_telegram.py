"""Riassume il rapporto JSON di OWASP ZAP (zap.json) e lo manda su Telegram."""
import html, json, os, sys
import requests

try:
    d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'zap.json'))
except Exception as e:
    d = None; err = str(e)
LIV = {'3': '🔴 Alto', '2': '🟠 Medio', '1': '🟡 Basso', '0': '🔵 Informativo'}
righe = ['🕷️ <b>Scansione OWASP ZAP di celiapp.it</b>']
if not d:
    righe.append(f'La scansione non ha prodotto un rapporto: {html.escape(err)}')
else:
    avvisi = [a for s in d.get('site', []) for a in s.get('alerts', [])]
    conta = {k: 0 for k in LIV}
    for a in avvisi: conta[str(a.get('riskcode', '0'))] = conta.get(str(a.get('riskcode', '0')), 0) + 1
    righe.append(' · '.join(f'{LIV[k]}: {conta.get(k, 0)}' for k in ['3', '2', '1', '0']))
    gravi = sorted([a for a in avvisi if str(a.get('riskcode')) in ('3', '2', '1')], key=lambda a: -int(a.get('riskcode', 0)))
    if gravi:
        righe.append('')
        righe += [f"{LIV[str(a.get('riskcode'))].split()[0]} {html.escape(a.get('name', a.get('alert', '')))} ({a.get('count', len(a.get('instances', [])))} pagine)" for a in gravi[:12]]
    else:
        righe.append('Nessun problema di livello basso, medio o alto ✅')
    righe.append('\nRapporto completo: GitHub → celi-data → Actions → Scansione ZAP → Artifacts.')
testo = '\n'.join(righe)
print(testo)
if os.environ.get('TELEGRAM_TOKEN') and os.environ.get('TELEGRAM_CHAT'):
    requests.post(f"https://api.telegram.org/bot{os.environ['TELEGRAM_TOKEN']}/sendMessage",
                  json={'chat_id': os.environ['TELEGRAM_CHAT'], 'text': testo, 'parse_mode': 'HTML', 'disable_web_page_preview': True}, timeout=30)
