// Celì – guardiano di celiapp.it (Cloudflare Worker, piano gratuito).
// Sta davanti a GitHub Pages e per ogni richiesta:
// 1. blocca gli IP bloccati (5 minuti in automatico, oppure per sempre se li segni come malevoli) con una pagina "Attività sospetta";
// 2. riconosce le scansioni: percorsi tipici degli attacchi (/.env, /wp-login.php…), troppe richieste in pochi secondi, molti 404;
// 3. registra SOLO gli eventi sospetti (IP, paese, percorso, browser, motivo) per 30 giorni;
// 4. aggiunge le intestazioni di sicurezza che GitHub Pages non permette (HSTS, anti-incorporamento, permessi…);
// 5. offre al pannello (solo all'amministratrice, verificata su Supabase) l'elenco degli IP e i comandi sblocca / malevolo / consenti.

import { invia, tgAttivo, avvisoBlocco, riepilogo, webhook, schedaIp, pulsantiIp, puoAvvisare, segretoWebhook, tg, h } from './telegram.js';

const SUPA = 'https://phwongvzznvsykgkfqym.supabase.co';
const SUPA_KEY = 'sb_publishable_-KjiriVA8D6c5Y8xE4VPWw_Pcy00qxR';   // chiave pubblica, la stessa del sito
const API = '/__celi/sicurezza/';

const BLOCCO_AUTO_SEC = 300;          // 5 minuti
const SOGLIA_EVENTI = 3;              // eventi sospetti…
const FINESTRA_MIN = 10;              // …in 10 minuti → blocco
const RAFFICA_MAX = 40;               // richieste…
const RAFFICA_SEC = 10;               // …in 10 secondi dallo stesso IP (contate per istanza; il binding RL, se c'è, è più preciso)
const CONSERVA_GIORNI = 30;

// Percorsi che il sito non ha e che cercano solo gli scanner di vulnerabilità
const TRAPPOLE = [
  /^\/\.(env|git|svn|hg|aws|ssh|htaccess|htpasswd|DS_Store|vscode|idea)(\/|$)/i,
  /\/wp-(login|admin|config|content|includes|json)/i, /\/xmlrpc\.php/i, /\.php(\?|$)/i, /\/(php)?myadmin/i,
  /\/(cgi-bin|phpinfo|server-status|actuator|console|solr|jenkins|manager\/html|boaform|HNAP1|owa|ecp|autodiscover)\b/i,
  /\.(sql|bak|old|backup|swp|tar|tgz|gz|zip|rar|7z|env|ini|log|config|conf|pem|key|p12)(\?|$)/i,
  /\/(config|credentials|secrets?|id_rsa|database)\.(json|ya?ml|xml|txt)/i, /\/vendor\/phpunit/i, /\/\.well-known\/(?!security\.txt|assetlinks\.json)/i,
  /(\.\.\/|%2e%2e|%00|<script|union(\s|%20)+select|etc\/passwd)/i,
];
// Honeypot: l'esca in robots.txt e i pannelli di accesso che il sito non ha. Mostrano la pagina del miele e contano come evento sospetto.
const HONEYPOT = /^\/(area-riservata|wp-admin|wp-login\.php|administrator|admin|admin\.php|login\.php|user\/login|phpmyadmin|pma|cpanel|webmail)(\/|$)/i;
const UA_SCANNER = /(sqlmap|nikto|nmap|masscan|zgrab|nuclei|wpscan|dirbuster|gobuster|ffuf|feroxbuster|acunetix|nessus|openvas|wfuzz|httpx|python-requests|go-http-client|curl\/|wget\/|libwww|scrapy)/i;
const BOT_BUONI = /(googlebot|bingbot|duckduckbot|applebot|yandexbot|facebookexternalhit|linkedinbot|twitterbot|telegrambot|whatsapp|slackbot)/i;

// Pagine richieste dalle norme Google Play (privacy, termini, eliminazione dell'account): devono essere sempre
// raggiungibili da chiunque e da qualsiasi paese, anche dai controlli automatici di Google. Niente blocchi né conteggi.
const PAGINE_NORME = /^\/(privacy\.html|termini\.html|elimina-account\.html|cookie\/?|cookie\/index\.html|\.well-known\/assetlinks\.json)$/;
const RISORSA = /\.(ico|png|jpe?g|webp|avif|gif|svg|css|js|mjs|map|woff2?|json|txt|xml|webmanifest)$/i;
const raffiche = new Map();   // ip -> [timestamp…] (memoria dell'istanza)

export default {
  async fetch(req, env, ctx) {
    try { return await guardia(req, env, ctx); }
    catch (e) {   // se il guardiano ha un problema (es. limiti gratuiti finiti) il sito resta raggiungibile
      console.error('guardiano', e && e.message);
      return proteggi(await origine(req, env), new URL(req.url));
    }
  },

  // ogni notte: pulizia degli eventi più vecchi di 30 giorni · ogni mattina: riepilogo su Telegram
  async scheduled(ev, env) {
    if (ev.cron === '30 6 * * *') return riepilogo(env);
    if (ev.cron === '*/15 * * * *') return controllaOnline(env);
    await env.DB.prepare('delete from eventi where ts < ?').bind(Date.now() - CONSERVA_GIORNI * 864e5).run();
  },
};

// Controllo che sito e server siano raggiungibili, ogni 15 minuti. Avviso su Telegram dopo 2 controlli falliti di fila
// (così un singolo intoppo di rete non ti sveglia) e di nuovo quando torna tutto a posto. Scrive su KV solo quando qualcosa va storto.
const CONTROLLI = [
  { nome: 'Sito celiapp.it', url: 'https://celiapp.it/', ok: (r, t) => r.ok && t.includes('Cel') },
  { nome: 'Server dell\'app (Supabase)', url: SUPA + '/auth/v1/health', headers: { apikey: SUPA_KEY }, ok: (r) => r.ok },
  { nome: 'Database dell\'app', url: SUPA + '/rest/v1/rpc/domande_lista', metodo: 'POST', headers: { apikey: SUPA_KEY, 'content-type': 'application/json' }, corpo: '{}', ok: (r) => r.ok },
];
async function controllaOnline(env) {
  for (const c of CONTROLLI) {
    const t0 = Date.now(); let esito = 'ok', dettaglio = '';
    try {
      const r = await fetch(c.url, { method: c.metodo || 'GET', headers: { 'user-agent': 'celi-guardiano-controllo', 'x-celi-scan': env.SCAN_KEY || '', ...(c.headers || {}) }, body: c.corpo, signal: AbortSignal.timeout(10000), redirect: 'follow' });
      const testo = c.url.endsWith('/') ? await r.text() : '';
      if (!c.ok(r, testo)) { esito = 'ko'; dettaglio = 'risposta ' + r.status; }
    } catch (e) { esito = 'ko'; dettaglio = e?.name === 'TimeoutError' ? 'nessuna risposta in 10 secondi' : 'non raggiungibile'; }
    const ms = Date.now() - t0, k = 'up:' + c.nome;
    const prima = await env.BLOCCHI.get(k, 'json').catch(() => null);   // { falliti, avvisato, dal }
    if (esito === 'ok') {
      if (prima) {
        await env.BLOCCHI.delete(k);
        if (prima.avvisato) await invia(env, `✅ <b>${h(c.nome)} è tornato raggiungibile</b>\nEra giù da ${Math.max(1, Math.round((Date.now() - prima.dal) / 60000))} minuti · risposta in ${ms} ms`).catch(() => {});
      }
      continue;
    }
    const stato = { falliti: (prima?.falliti || 0) + 1, avvisato: prima?.avvisato || false, dal: prima?.dal || Date.now() };
    if (stato.falliti >= 2 && !stato.avvisato) {
      stato.avvisato = await invia(env, `🔴 <b>${h(c.nome)} non risponde</b>\nMotivo: ${h(dettaglio)}\nControllato 2 volte in 15 minuti. Ti scrivo quando torna raggiungibile.\n${h(c.url)}`).catch(() => false);
    }
    await env.BLOCCHI.put(k, JSON.stringify(stato), { expirationTtl: 7 * 86400 });
  }
}

async function guardia(req, env, ctx) {
    const url = new URL(req.url);
    const ip = req.headers.get('cf-connecting-ip') || '0.0.0.0';
    if (url.pathname === '/__celi/telegram' && req.method === 'POST') return webhook(req, env, { ipValido, esegui: (a, i, n) => esegui(env, a, i, n) });
    if (url.pathname.startsWith(API)) return gestisciApi(req, env, url, ip);
    // controlli automatici settimanali (GitHub): con la chiave giusta passano senza essere registrati né bloccati
    if (env.SCAN_KEY && req.headers.get('x-celi-scan') === env.SCAN_KEY) return proteggi(await origine(req, env), url);

    if ((req.method === 'GET' || req.method === 'HEAD') && PAGINE_NORME.test(url.pathname)) return proteggi(await origine(req, env), url);

    // 1. già bloccato?
    const stato = await statoIp(env, ip);
    if (stato?.tipo === 'consentito') return proteggi(await origine(req, env), url);
    if (stato?.tipo === 'malevolo' || (stato?.tipo === 'blocco' && stato.fino > Date.now()))
      return paginaBlocco(stato, ip);

    // qualcuno (non da un tuo IP consentito) apre la pagina del pannello: avviso, al massimo uno ogni 6 ore per IP
    if (url.pathname === '/admin.html' && req.method === 'GET') ctx.waitUntil((async () => {
      if (await env.BLOCCHI.get('vis:' + ip)) return;
      await env.BLOCCHI.put('vis:' + ip, '1', { expirationTtl: 21600 });
      const cf = req.cf || {}, ua = req.headers.get('user-agent') || '';
      await env.DB.prepare('insert into eventi (ts, ip, paese, asn, metodo, percorso, ua, motivo) values (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(Date.now(), ip, cf.country || null, cf.asOrganization ? String(cf.asOrganization).slice(0, 80) : null, 'GET', '/admin.html', ua.slice(0, 300), 'pannello aperto').run();
      if (puoAvvisare()) await invia(env, `👀 <b>Qualcuno ha aperto la pagina del pannello</b>\n${schedaIp(ip, cf, ua)}\n\nSe sei tu da un nuovo collegamento, premi 🤍 Consenti.`, pulsantiIp(ip));
    })().catch(() => {}));

    // 2. sospetto?
    const ua = req.headers.get('user-agent') || '';
    let motivo = null;
    if (HONEYPOT.test(url.pathname)) {
      const bloccato = BOT_BUONI.test(ua) ? null : await registra(env, req, url, ip, ua, 'honeypot');
      if (bloccato) return paginaBlocco(bloccato, ip);
      const pag = await origine(new Request(new URL('/area-riservata/', url), { headers: req.headers }), env);
      const r = proteggi(pag, url); r.headers.set('cache-control', 'no-store'); r.headers.set('x-robots-tag', 'noindex, nofollow');
      return r;
    }
    if (TRAPPOLE.some((r) => r.test(url.pathname + url.search))) motivo = 'percorso da scanner';
    else if (UA_SCANNER.test(ua) && !BOT_BUONI.test(ua)) motivo = 'strumento di scansione';
    else if (!RISORSA.test(url.pathname) && await raffica(env, ip) && !BOT_BUONI.test(ua)) motivo = 'troppe richieste';   // contano solo le pagine, non immagini e stili

    if (motivo) {
      const bloccato = await registra(env, req, url, ip, ua, motivo);
      if (bloccato) return paginaBlocco(bloccato, ip);
      if (motivo === 'percorso da scanner') return new Response('Non trovato', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }

    const res = await origine(req, env);
    // molti 404 di fila sono tipici di chi esplora il sito alla cieca
    if (res.status === 404 && !BOT_BUONI.test(ua) && !RISORSA.test(url.pathname)) {
      ctx.waitUntil(registra(env, req, url, ip, ua, 'pagina inesistente').catch(() => {}));
    }
    return proteggi(res, url);
}

async function origine(req, env) {
  if (env.ORIGINE) {   // solo per le prove in locale
    const u = new URL(req.url); const o = new URL(env.ORIGINE);
    u.protocol = o.protocol; u.host = o.host;
    return fetch(new Request(u, req));
  }
  return fetch(req);
}

// Intestazioni di sicurezza su tutte le risposte del sito
function proteggi(res, url) {
  const r = new Response(res.body, res);
  const h = r.headers;
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('X-Frame-Options', 'DENY');
  // la stessa regola delle pagine, più il blocco dell'incorporamento che dentro le pagine non si può scrivere
  if ((h.get('content-type') || '').includes('text/html')) { h.set('Content-Security-Policy', "frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'none'; upgrade-insecure-requests"); h.delete('Access-Control-Allow-Origin'); }
  if (url.pathname === '/admin.html' || /approva|premio|consenso/.test(url.pathname)) { h.set('Cache-Control', 'no-store'); h.set('Referrer-Policy', 'no-referrer'); h.set('X-Robots-Tag', 'noindex, nofollow'); }
  h.delete('x-github-request-id'); h.delete('via'); h.delete('x-served-by'); h.delete('x-fastly-request-id');
  return r;
}

async function statoIp(env, ip) {
  const v = await env.BLOCCHI.get('ip:' + ip, 'json').catch(() => null);
  return v || null;
}

async function raffica(env, ip) {
  const ora = Date.now(); const arr = (raffiche.get(ip) || []).filter((t) => ora - t < RAFFICA_SEC * 1000);
  arr.push(ora); raffiche.set(ip, arr);
  if (raffiche.size > 5000) raffiche.clear();
  if (arr.length > RAFFICA_MAX) return true;
  if (env.RL) {   // binding "Rate Limiting" di Cloudflare: conta su tutte le istanze
    try { const { success } = await env.RL.limit({ key: ip }); return !success; } catch { /* continua */ }
  }
  return false;
}

// Registra l'evento; se l'IP ha superato la soglia lo blocca 5 minuti. Restituisce lo stato di blocco o null.
async function registra(env, req, url, ip, ua, motivo) {
  const ora = Date.now();
  const cf = req.cf || {};
  await env.DB.prepare('insert into eventi (ts, ip, paese, asn, metodo, percorso, ua, motivo) values (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(ora, ip, cf.country || null, cf.asOrganization ? String(cf.asOrganization).slice(0, 80) : null, req.method,
      (url.pathname + url.search).slice(0, 300), ua.slice(0, 300), motivo).run();
  const { n } = await env.DB.prepare("select count(*) as n from eventi where ip = ? and ts > ? and motivo not in ('pagina inesistente', 'BLOCCATO 5 MINUTI', 'pannello aperto', 'pannello accesso riuscito', 'pannello codice email richiesto') and motivo not like 'pannello: %'")
    .bind(ip, ora - FINESTRA_MIN * 60e3).first();
  const { n404 } = await env.DB.prepare("select count(*) as n404 from eventi where ip = ? and ts > ? and motivo = 'pagina inesistente'")
    .bind(ip, ora - FINESTRA_MIN * 60e3).first();
  const grave = motivo === 'strumento di scansione' || motivo === 'troppe richieste';
  if (n >= SOGLIA_EVENTI || n404 >= 15 || (grave && n >= 2)) {
    const stato = { tipo: 'blocco', fino: ora + BLOCCO_AUTO_SEC * 1000, motivo, dal: ora };
    await env.BLOCCHI.put('ip:' + ip, JSON.stringify(stato), { expirationTtl: BLOCCO_AUTO_SEC + 60 });
    await env.DB.prepare('insert into eventi (ts, ip, paese, asn, metodo, percorso, ua, motivo) values (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(ora, ip, cf.country || null, null, '-', '-', '-', 'BLOCCATO 5 MINUTI').run();
    await avvisoBlocco(env, ip, cf, ua, motivo).catch(() => {});
    return stato;
  }
  return null;
}

function paginaBlocco(stato, ip) {
  const perSempre = stato.tipo === 'malevolo';
  const sec = perSempre ? 0 : Math.max(1, Math.ceil((stato.fino - Date.now()) / 1000));
  const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Attività sospetta – Celì</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:light-dark(#fff,#121212);color:light-dark(#141414,#f2f2f2);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:520px;padding:32px 24px;text-align:center}.b{width:72px;height:72px;border-radius:20px;background:#c8102e;color:#fff;display:grid;place-items:center;font-size:36px;margin:0 auto 18px}
h1{font-size:26px;margin:0 0 10px}p{color:light-dark(#555,#aaa)}.t{font:700 34px ui-monospace,monospace;color:#c8102e;margin:16px 0}code{font-size:13px}</style></head>
<body><main><div class="b">!</div><h1>Abbiamo rilevato un'attività sospetta</h1>
<p>Dal tuo collegamento sono arrivate richieste che assomigliano a una scansione automatica del sito. Per proteggere Celì e chi la usa, l'accesso è ${perSempre ? 'bloccato.' : 'sospeso per qualche minuto.'}</p>
${perSempre ? '' : `<div class="t" id="t">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</div><p>Poi potrai tornare a navigare normalmente.</p>`}
<p>Se pensi che sia un errore, scrivi a <a href="mailto:supporto@celiapp.it?subject=Accesso%20bloccato">supporto@celiapp.it</a> indicando questo codice: <code>${ip.replace(/[^0-9a-f:.]/gi, '')}</code></p></main>
${perSempre ? '' : `<script>let s=${sec};const e=document.getElementById('t');setInterval(()=>{s--;if(s<=0)location.reload();else e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},1000)</script>`}</body></html>`;
  return new Response(html, { status: perSempre ? 403 : 429, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex',
    ...(perSempre ? {} : { 'retry-after': String(sec) }),
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
  } });
}

// ---------------- API per il pannello ----------------
const adminCache = new Map();   // token -> scadenza
async function eAdmin(req, env) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (tok.length < 20) return false;
  if (env.PROVA_ADMIN && tok === env.PROVA_ADMIN) return true;   // solo per le prove in locale: in produzione questa variabile non esiste
  const c = adminCache.get(tok); if (c && c > Date.now()) return true;
  const r = await fetch(`${SUPA}/rest/v1/rpc/is_admin`, { method: 'POST', headers: { apikey: SUPA_KEY, authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: '{}' }).catch(() => null);
  const ok = r?.ok && (await r.json().catch(() => false)) === true;
  if (ok) { adminCache.set(tok, Date.now() + 60e3); if (adminCache.size > 100) adminCache.clear(); }
  return ok;
}
const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const ipValido = (s) => typeof s === 'string' && s.length <= 45 && /^[0-9a-f:.]+$/i.test(s) && (s.includes('.') || s.includes(':'));

async function gestisciApi(req, env, url, ipMio) {
  if (req.method !== 'GET' && req.method !== 'POST') return J({ error: 'metodo non consentito' }, 405);
  if (req.method === 'POST' && req.headers.get('origin') !== url.origin) return J({ error: 'origine non valida' }, 403);
  const azione = url.pathname.slice(API.length);
  if (azione === 'evento' && req.method === 'POST') return eventoPannello(req, env, ipMio);
  if (!(await eAdmin(req, env))) return J({ error: 'non autorizzato' }, 401);

  if (azione === 'telegram') {
    const info = tgAttivo(env) ? await tg(env, 'getWebhookInfo', {}) : null;
    return J({ configurato: tgAttivo(env), webhook: info?.result?.url || null, errore: info?.result?.last_error_message || null });
  }
  if (azione === 'telegram-collega' && req.method === 'POST') {
    if (!tgAttivo(env)) return J({ error: 'Mancano i segreti TELEGRAM_TOKEN e TELEGRAM_CHAT del worker' }, 400);
    const r = await tg(env, 'setWebhook', { url: url.origin + '/__celi/telegram', secret_token: await segretoWebhook(env), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
    await tg(env, 'setMyCommands', { commands: [{ command: 'stato', description: 'Riepilogo delle ultime 24 ore' }, { command: 'bloccati', description: 'IP bloccati, malevoli e consentiti' }, { command: 'aiuto', description: 'Comandi disponibili' }] });
    const ok = await invia(env, '✅ <b>Telegram collegato al guardiano di celiapp.it</b>\nRiceverai qui gli avvisi di sicurezza e ogni mattina il riepilogo. Scrivi /aiuto per i comandi.');
    return J({ ok: !!r?.ok && ok, dettaglio: r?.description || null });
  }
  if (azione === 'telegram-prova' && req.method === 'POST') return J({ ok: await invia(env, '🔔 Messaggio di prova dal pannello di Celì.') });

  if (azione === 'elenco') {
    const giorni = Math.min(30, Math.max(1, Number(url.searchParams.get('giorni')) || 7));
    const da = Date.now() - giorni * 864e5;
    const { results: ips } = await env.DB.prepare(`select ip, count(*) as eventi, max(ts) as ultimo, min(ts) as primo,
        max(paese) as paese, max(asn) as asn, group_concat(distinct motivo) as motivi,
        sum(case when motivo = 'BLOCCATO 5 MINUTI' then 1 else 0 end) as blocchi
      from eventi where ts > ? group by ip order by ultimo desc limit 300`).bind(da).all();
    const stati = await Promise.all(ips.map((r) => statoIp(env, r.ip)));
    // anche gli IP segnati a mano senza eventi recenti
    const lista = await env.BLOCCHI.list({ prefix: 'ip:' });
    const extra = [];
    for (const k of lista.keys) {
      const ip = k.name.slice(3);
      if (!ips.some((r) => r.ip === ip)) extra.push({ ip, eventi: 0, stato: await statoIp(env, ip) });
    }
    const oggi = await env.DB.prepare('select count(*) as n, count(distinct ip) as ip from eventi where ts > ?').bind(Date.now() - 864e5).first();
    return J({ tuo_ip: ipMio, oggi, ips: ips.map((r, i) => ({ ...r, stato: stati[i] })).concat(extra) });
  }
  // Honeypot: chi atterra sulla pagina del miele (/area-riservata/ e i finti pannelli di accesso)
  if (azione === 'honeypot') {
    const giorni = Math.min(30, Math.max(1, Number(url.searchParams.get('giorni')) || 7));
    const da = Date.now() - giorni * 864e5;
    const q = (sql) => env.DB.prepare(sql).bind(da).all().then((r) => r.results || []);
    const HP = "from eventi where ts > ? and motivo = 'honeypot'";
    const [tot, perGiorno, percorsi, paesi, reti, strumenti, ultime, ipList] = await Promise.all([
      env.DB.prepare(`select count(*) n, count(distinct ip) ip, min(ts) primo, max(ts) ultimo ${HP}`).bind(da).first(),
      q(`select strftime('%Y-%m-%d', ts / 1000, 'unixepoch', '+1 hour') giorno, count(*) n, count(distinct ip) ip ${HP} group by giorno order by giorno`),
      q(`select case when percorso like '/area-riservata%' then '/area-riservata/ (esca in robots.txt)' else rtrim(lower(case when instr(percorso, '?') > 0 then substr(percorso, 1, instr(percorso, '?') - 1) else percorso end), '/') end p, count(*) n, count(distinct ip) ip ${HP} group by p order by n desc limit 12`),
      q(`select coalesce(paese, '?') paese, count(*) n, count(distinct ip) ip ${HP} group by paese order by ip desc, n desc limit 10`),
      q(`select coalesce(asn, 'sconosciuto') asn, count(distinct ip) ip, count(*) n ${HP} group by asn order by ip desc, n desc limit 10`),
      q(`select case
          when ua = '' or ua is null then 'nessun browser dichiarato'
          when lower(ua) glob '*python*' then 'Python' when lower(ua) glob '*go-http*' then 'Go (script)'
          when lower(ua) glob '*curl*' then 'curl' when lower(ua) glob '*wget*' then 'wget'
          when lower(ua) glob '*zgrab*' or lower(ua) glob '*nuclei*' or lower(ua) glob '*masscan*' or lower(ua) glob '*nmap*' or lower(ua) glob '*wpscan*' or lower(ua) glob '*sqlmap*' then 'scanner di vulnerabilità'
          when lower(ua) glob '*bot*' or lower(ua) glob '*crawl*' or lower(ua) glob '*spider*' then 'altri bot'
          when lower(ua) glob '*mobile*' then 'browser da telefono'
          else 'browser da computer' end s, count(*) n, count(distinct ip) ip ${HP} group by s order by n desc`),
      q(`select ts, ip, paese, asn, percorso, ua ${HP} order by ts desc limit 40`),
      q(`select ip, count(*) n, max(ts) ultimo,
          (select count(*) from eventi e2 where e2.ip = eventi.ip and e2.motivo = 'BLOCCATO 5 MINUTI' and e2.ts > ?1) blocchi,
          (select count(*) from eventi e3 where e3.ip = eventi.ip and e3.motivo <> 'honeypot' and e3.motivo not like 'pannello%' and e3.motivo <> 'BLOCCATO 5 MINUTI' and e3.ts > ?1) altri
        from eventi where ts > ?1 and motivo = 'honeypot' group by ip order by n desc limit 300`),
    ]);
    const stati = await Promise.all(ipList.map((r) => statoIp(env, r.ip)));
    const ripetuti = ipList.filter((r) => r.n > 1).length;
    const bloccatiPoi = ipList.filter((r) => r.blocchi > 0).length;
    const malevoli = stati.filter((s) => s?.tipo === 'malevolo').length;
    const soloMiele = ipList.filter((r) => !r.altri).length;   // hanno toccato solo l'esca, nient'altro di sospetto
    return J({ giorni, tot, perGiorno, percorsi, paesi, reti, strumenti, ultime,
      ip: { ripetuti, bloccatiPoi, malevoli, soloMiele, top: ipList.slice(0, 15).map((r, i) => ({ ...r, stato: stati[i] })) } });
  }
  if (azione === 'dettaglio') {
    const ip = url.searchParams.get('ip');
    if (!ipValido(ip)) return J({ error: 'IP non valido' }, 400);
    const { results } = await env.DB.prepare('select ts, metodo, percorso, ua, motivo, paese from eventi where ip = ? order by ts desc limit 100').bind(ip).all();
    return J({ ip, stato: await statoIp(env, ip), eventi: results });
  }
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    if (!ipValido(b.ip)) return J({ error: 'IP non valido' }, 400);
    if (b.ip === ipMio && azione === 'malevolo') return J({ error: 'Questo è il tuo indirizzo: non puoi bloccarlo' }, 400);
    if (!(await esegui(env, azione, b.ip, b.nota, b.minuti))) return J({ error: 'azione sconosciuta' }, 404);
    return J({ ok: true, stato: await statoIp(env, b.ip) });
  }
  return J({ error: 'azione sconosciuta' }, 404);
}

// Azioni sugli IP (dal pannello o da Telegram)
async function esegui(env, azione, ip, nota = '', minuti = 60) {
  const k = 'ip:' + ip;
  if (azione === 'sblocca') await env.BLOCCHI.delete(k);
  else if (azione === 'malevolo') await env.BLOCCHI.put(k, JSON.stringify({ tipo: 'malevolo', dal: Date.now(), nota: String(nota || '').slice(0, 200) }));
  else if (azione === 'consenti') await env.BLOCCHI.put(k, JSON.stringify({ tipo: 'consentito', dal: Date.now(), nota: String(nota || '').slice(0, 200) }));
  else if (azione === 'blocca') {
    const min = Math.min(1440, Math.max(5, Number(minuti) || 60));
    await env.BLOCCHI.put(k, JSON.stringify({ tipo: 'blocco', fino: Date.now() + min * 60e3, motivo: 'blocco manuale', dal: Date.now() }), { expirationTtl: min * 60 + 60 });
  } else return false;
  await env.DB.prepare('insert into eventi (ts, ip, paese, asn, metodo, percorso, ua, motivo) values (?, ?, null, null, ?, ?, ?, ?)')
    .bind(Date.now(), ip, 'ADMIN', '-', '-', 'pannello: ' + azione).run();
  return true;
}

// Eventi di accesso inviati dalla pagina del pannello. Chiunque può mandarli (servono prima dell'accesso), quindi:
// limite per IP, testo ripulito, e "accesso riuscito" vale solo con un token da amministratrice.
const TIPI = {
  codice_email: ['pannello codice email richiesto', '📧 <b>Richiesto il codice di accesso al pannello</b>'],
  codice_email_errato: ['pannello codice email errato', '❌ <b>Codice email sbagliato nel pannello</b>'],
  '2fa_errato': ['pannello codice 2FA errato', '⚠️ <b>Codice della verifica in due passaggi sbagliato</b>'],
  accesso_ok: ['pannello accesso riuscito', '🔓 <b>Accesso al pannello riuscito</b>'],
};
async function eventoPannello(req, env, ip) {
  const b = await req.json().catch(() => ({}));
  const tipo = TIPI[b.tipo]; if (!tipo) return J({ ok: false }, 400);
  if (b.tipo === 'accesso_ok' && !(await eAdmin(req, env))) return J({ ok: false }, 401);
  const { n } = await env.DB.prepare("select count(*) n from eventi where ip = ? and ts > ? and motivo like 'pannello %'").bind(ip, Date.now() - 600e3).first();
  if (n >= 10) return J({ ok: false }, 429);
  const email = String(b.email || '').toLowerCase().replace(/[^a-z0-9@._+-]/g, '').slice(0, 120);
  const cf = req.cf || {}, ua = req.headers.get('user-agent') || '';
  const estranea = email && env.ADMIN_EMAIL && email !== String(env.ADMIN_EMAIL).toLowerCase();
  const motivo = estranea ? 'pannello tentativo con email non tua' : tipo[0];
  await env.DB.prepare('insert into eventi (ts, ip, paese, asn, metodo, percorso, ua, motivo) values (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(Date.now(), ip, cf.country || null, cf.asOrganization ? String(cf.asOrganization).slice(0, 80) : null, 'POST', email ? 'email: ' + email : '-', ua.slice(0, 300), motivo).run();
  // i tentativi sbagliati contano per il blocco automatico (se l'IP non è tra i consentiti)
  let bloccato = null;
  if (/errato|non tua/.test(motivo) && (await statoIp(env, ip))?.tipo !== 'consentito') {
    const url = new URL(req.url);
    bloccato = await registra(env, req, url, ip, ua, 'tentativo di accesso al pannello').catch(() => null);
  }
  await invia(env, `${estranea ? '🚨 <b>Tentativo di accesso al pannello con un\'email non tua</b>' : tipo[1]}${email ? '\nEmail: <code>' + h(email) + '</code>' : ''}\n${schedaIp(ip, cf, ua)}${bloccato ? '\n⛔ IP bloccato per 5 minuti' : ''}`, b.tipo === 'accesso_ok' ? undefined : pulsantiIp(ip)).catch(() => {});
  return J({ ok: true });
}
