# Guardiano di celiapp.it (Cloudflare, gratis)

Il worker `celi-guardiano` sta davanti a GitHub Pages: blocca le scansioni, mostra la pagina
"Attività sospetta", registra solo gli eventi sospetti (30 giorni) e aggiunge le intestazioni di sicurezza.
Il pannello lo comanda dalla scheda **Sicurezza sito**.

## 1. Sposta celiapp.it su Cloudflare (una volta sola, ~20 minuti)
1. Crea un account su https://dash.cloudflare.com (piano **Free**, nessuna carta richiesta) e attiva la verifica in due passaggi.
2. **Add a domain** → `celiapp.it` → piano **Free**. Cloudflare importa i record DNS.
3. Controlla che ci siano TUTTI i record che vedi oggi nel pannello del registrar, in particolare:
   - 4 record **A** `celiapp.it` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` → nuvola **arancione** (Proxied)
   - **CNAME** `www` → `mariseest.github.io` → nuvola **arancione**
   - **MX** di ImprovMX (`mx1.improvmx.com`, `mx2.improvmx.com`) → nuvola **grigia** (DNS only)
   - **TXT** SPF, `_dmarc`, `resend._domainkey` e i record di Resend sul sottodominio `send` (MX e TXT) → nuvola **grigia**
   Se ne manca uno, aggiungilo a mano copiandolo dal registrar.
4. **SSL/TLS → Overview** → modalità **Full**.
   **SSL/TLS → Edge Certificates** → *Always Use HTTPS*: On · *Minimum TLS Version*: 1.2.
5. Se al registrar è attivo DNSSEC, disattivalo **prima** del passo 6.
6. Al registrar cambia i **nameserver** con i due che ti indica Cloudflare. Attendi l'email "celiapp.it is now active" (da pochi minuti a qualche ora).
7. Dopo l'attivazione: **DNS → Settings → DNSSEC → Enable**, poi copia il record DS nel pannello del registrar.

## 2. Pubblica il guardiano (dal PC)
```powershell
cd $HOME\Documents\celi-data\cloudflare
npm install
npx wrangler login
npx wrangler kv namespace create BLOCCHI          # copia l'id in wrangler.toml al posto di INSERISCI_ID_KV
npx wrangler d1 create celi-sicurezza             # copia il database_id al posto di INSERISCI_ID_D1
npx wrangler d1 execute celi-sicurezza --remote --file=schema.sql
npx wrangler deploy
```
Se `deploy` dà errore su `[[ratelimits]]`, cancella quel blocco da wrangler.toml e rilancia: il conteggio delle raffiche funziona lo stesso.

Poi in Cloudflare: **Workers & Pages → celi-guardiano → Settings → Domains & Routes** → per le due rotte imposta
*Request limit failure mode* = **Fail open**: se un giorno si superano le 100.000 richieste gratuite, il sito resta raggiungibile.

## 3. Prova
Dal telefono con i **dati mobili** (non dal Wi-Fi di casa, se no blocchi te stessa) apri tre volte `https://celiapp.it/.env`:
alla terza compare "Attività sospetta" con il conto alla rovescia. Nel pannello → **Sicurezza sito** vedi l'IP: premi **Sblocca**.
Prima di tutto, dal pannello premi **Consenti sempre il mio IP** (vale finché il tuo operatore non te lo cambia).

## 4. Avvisi su Telegram
1. Su Telegram apri **@BotFather** → `/newbot` → nome `Celì Sicurezza` → username a scelta che finisca in `bot`. Copia il **token** (non incollarlo in chat con nessuno).
2. Apri il tuo nuovo bot e premi **Avvia** (senza questo il bot non può scriverti).
3. Apri **@userinfobot** → Avvia: ti risponde con il tuo **Id** (un numero).
4. Segreti del worker (ti chiede il valore, che non resta nella cronologia):
```powershell
cd $HOME\Documents\celi-data\cloudflare
npx wrangler secret put TELEGRAM_TOKEN
npx wrangler secret put TELEGRAM_CHAT
npx wrangler secret put ADMIN_EMAIL
```
5. Pannello → **Sicurezza sito** → **Collega Telegram**: arriva il messaggio di conferma.

## 5. Chiave per i controlli automatici (facoltativa, consigliata)
I workflow "Controllo sicurezza" e "Scansione ZAP" esplorano il sito ogni lunedì: con questa chiave il guardiano
li riconosce e non li blocca né li registra. Inventa una stringa lunga e casuale (es. dal password manager) e mettila in due posti:
```powershell
npx wrangler secret put SCAN_KEY
```
e in GitHub → celi-data → Settings → Secrets and variables → Actions → New repository secret → `SCAN_KEY`.
