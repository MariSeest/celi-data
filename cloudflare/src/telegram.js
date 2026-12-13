// Telegram per il guardiano: avvisi in tempo reale, riepilogo del mattino, pulsanti per sbloccare/bloccare e comandi.
// Segreti (npx wrangler secret put …): TELEGRAM_TOKEN (dal BotFather), TELEGRAM_CHAT (il tuo ID), ADMIN_EMAIL (facoltativo).

export const tgAttivo = (env) => !!(env.TELEGRAM_TOKEN && env.TELEGRAM_CHAT);
export const h = (t) => String(t ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const ora = (ts = Date.now()) => new Date(ts).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const bandiera = (cc) => (cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) + ' ' + cc : '🌐');

export async function segretoWebhook(env) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.TELEGRAM_TOKEN + ':celi-webhook'));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 48);
}

export async function tg(env, metodo, corpo) {
  if (!env.TELEGRAM_TOKEN) return null;
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${metodo}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo),
  }).catch(() => null);
  return r ? r.json().catch(() => null) : null;
}

export async function invia(env, testo, pulsanti) {
  if (!tgAttivo(env)) return false;
  const pezzi = [];
  for (let s = testo; s.length; s = s.slice(3900)) pezzi.push(s.slice(0, 3900));
  let ok = true;
  for (let i = 0; i < pezzi.length; i++) {
    const r = await tg(env, 'sendMessage', { chat_id: env.TELEGRAM_CHAT, text: pezzi[i], parse_mode: 'HTML', disable_web_page_preview: true,
      ...(pulsanti && i === pezzi.length - 1 ? { reply_markup: { inline_keyboard: pulsanti } } : {}) });
    ok = ok && !!r?.ok;
  }
  return ok;
}

export const pulsantiIp = (ip) => [[
  { text: '🚫 Malevolo', callback_data: 'm:' + ip }, { text: '✅ Sblocca', callback_data: 's:' + ip }, { text: '🤍 Consenti', callback_data: 'c:' + ip },
]];

// limite di avvisi in tempo reale (per istanza): sotto attacco non ti riempie il telefono, il resto va nel riepilogo
const inviati = [];
export function puoAvvisare(max = 15) {
  const t = Date.now(); while (inviati.length && t - inviati[0] > 3600e3) inviati.shift();
  if (inviati.length >= max) return false;
  inviati.push(t); return true;
}

export const schedaIp = (ip, cf = {}, ua = '') =>
  `IP: <code>${h(ip)}</code>\nDa: ${bandiera(cf.country)}${cf.city ? ' · ' + h(cf.city) : ''}${cf.asOrganization ? '\nRete: ' + h(cf.asOrganization) : ''}${ua ? '\nDispositivo: <i>' + h(String(ua).slice(0, 140)) + '</i>' : ''}`;

export async function avvisoBlocco(env, ip, cf, ua, motivo) {
  if (!tgAttivo(env) || !puoAvvisare()) return;
  const { results } = await env.DB.prepare("select percorso from eventi where ip = ? and percorso not in ('-') order by ts desc limit 5").bind(ip).all().catch(() => ({ results: [] }));
  await invia(env, `🚫 <b>Bloccato per 5 minuti</b>\nMotivo: ${h(motivo)}\n${schedaIp(ip, cf, ua)}${results?.length ? '\nUltime richieste:\n' + results.map((r) => '• <code>' + h(r.percorso) + '</code>').join('\n') : ''}\n🕒 ${ora()}`, pulsantiIp(ip));
}

export async function riepilogo(env) {
  if (!tgAttivo(env)) return;
  const da = Date.now() - 864e5;
  const tot = await env.DB.prepare("select count(*) n, count(distinct ip) ip from eventi where ts > ? and motivo not like 'pannello%'").bind(da).first();
  const blocchi = await env.DB.prepare("select count(*) n from eventi where ts > ? and motivo = 'BLOCCATO 5 MINUTI'").bind(da).first();
  const { results: motivi } = await env.DB.prepare("select motivo, count(*) n from eventi where ts > ? and motivo not in ('BLOCCATO 5 MINUTI') group by motivo order by n desc limit 8").bind(da).all();
  const { results: top } = await env.DB.prepare("select ip, max(paese) paese, max(asn) asn, count(*) n, group_concat(distinct motivo) m from eventi where ts > ? and motivo not like 'pannello%' group by ip order by n desc limit 5").bind(da).all();
  const { results: percorsi } = await env.DB.prepare("select percorso, count(*) n from eventi where ts > ? and percorso not in ('-') and motivo in ('percorso da scanner','honeypot') group by percorso order by n desc limit 6").bind(da).all();
  const { results: paesi } = await env.DB.prepare("select paese, count(distinct ip) n from eventi where ts > ? and paese is not null group by paese order by n desc limit 5").bind(da).all();
  const { results: pannello } = await env.DB.prepare("select ts, ip, paese, motivo, percorso from eventi where ts > ? and motivo like 'pannello%' and motivo not like 'pannello: %' order by ts desc limit 10").bind(da).all();
  const miele = await env.DB.prepare("select count(*) n, count(distinct ip) ip from eventi where ts > ? and motivo = 'honeypot'").bind(da).first();
  const lista = await env.BLOCCHI.list({ prefix: 'ip:' });
  let mal = 0, bloc = 0, cons = 0;
  for (const k of lista.keys) {
    const s = await env.BLOCCHI.get(k.name, 'json').catch(() => null);
    if (s?.tipo === 'malevolo') mal++; else if (s?.tipo === 'consentito') cons++; else if (s?.fino > Date.now()) bloc++;
  }
  const righe = [
    `🛡️ <b>Sicurezza di celiapp.it – ultime 24 ore</b>`,
    `Eventi sospetti: <b>${tot?.n || 0}</b> da <b>${tot?.ip || 0}</b> IP · blocchi automatici: <b>${blocchi?.n || 0}</b>`,
    `Ora: ${bloc} bloccati · ${mal} malevoli · ${cons} consentiti`,
    `🍯 Honeypot: <b>${miele?.n || 0}</b> visite da <b>${miele?.ip || 0}</b> IP`,
  ];
  if (pannello?.length) righe.push('', '🔐 <b>Pannello</b>', ...pannello.map((p) => `• ${ora(p.ts)} · ${h(p.motivo.replace('pannello ', ''))} · <code>${h(p.ip)}</code> ${bandiera(p.paese)}${p.percorso && p.percorso !== '-' ? ' · ' + h(p.percorso) : ''}`));
  if (motivi?.length) righe.push('', '<b>Motivi</b>', ...motivi.map((m) => `• ${h(m.motivo)}: ${m.n}`));
  if (top?.length) righe.push('', '<b>IP più attivi</b>', ...top.map((t) => `• <code>${h(t.ip)}</code> ${bandiera(t.paese)} ${t.asn ? '· ' + h(t.asn) : ''} · ${t.n} eventi`));
  if (percorsi?.length) righe.push('', '<b>Cosa cercavano</b>', ...percorsi.map((p) => `• <code>${h(p.percorso)}</code> ×${p.n}`));
  if (paesi?.length) righe.push('', '<b>Da dove</b>: ' + paesi.map((p) => `${bandiera(p.paese)} ${p.n}`).join(' · '));
  if (!tot?.n && !pannello?.length) righe.push('', 'Notte tranquilla ✨');
  righe.push('', 'Comandi: /stato · /bloccati · /aiuto');
  await invia(env, righe.join('\n'));
}

// Webhook: pulsanti e comandi. Accetta solo Telegram (segreto nell'intestazione) e solo la tua chat.
export async function webhook(req, env, azioni) {
  if (!tgAttivo(env)) return new Response('ok');
  if (req.headers.get('x-telegram-bot-api-secret-token') !== await segretoWebhook(env)) return new Response('no', { status: 403 });
  const u = await req.json().catch(() => ({}));
  const chat = String(u.callback_query?.message?.chat?.id ?? u.message?.chat?.id ?? '');
  const da = String(u.callback_query?.from?.id ?? u.message?.from?.id ?? '');
  if (chat !== String(env.TELEGRAM_CHAT) && da !== String(env.TELEGRAM_CHAT)) {
    if (u.message?.text === '/start' && u.message?.chat?.id) await tg(env, 'sendMessage', { chat_id: u.message.chat.id, text: 'Questo bot è privato.' });
    return new Response('ok');
  }
  if (u.callback_query) {
    const [k, ip] = String(u.callback_query.data || '').split(/:(.+)/);
    const nomi = { m: 'malevolo', s: 'sblocca', c: 'consenti' };
    let esito = 'Azione sconosciuta';
    if (nomi[k] && azioni.ipValido(ip)) { await azioni.esegui(nomi[k], ip, 'da Telegram'); esito = { m: '🚫 Segnato malevolo', s: '✅ Sbloccato', c: '🤍 Consentito sempre' }[k]; }
    await tg(env, 'answerCallbackQuery', { callback_query_id: u.callback_query.id, text: esito });
    const m = u.callback_query.message;
    if (m?.text) await tg(env, 'editMessageText', { chat_id: m.chat.id, message_id: m.message_id, text: h(m.text) + `\n\n<b>${esito}</b> · ${ora()}`, parse_mode: 'HTML', disable_web_page_preview: true });
    return new Response('ok');
  }
  const testo = String(u.message?.text || '').trim();
  if (/^\/(stato|start)/.test(testo)) await riepilogo(env);
  else if (/^\/bloccati/.test(testo)) {
    const lista = await env.BLOCCHI.list({ prefix: 'ip:' });
    const righe = [];
    for (const kk of lista.keys) {
      const s = await env.BLOCCHI.get(kk.name, 'json').catch(() => null); if (!s) continue;
      righe.push(`• <code>${h(kk.name.slice(3))}</code> · ${s.tipo === 'malevolo' ? '🚫 malevolo' : s.tipo === 'consentito' ? '🤍 consentito' : '⏳ fino alle ' + new Date(s.fino).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })}`);
    }
    await invia(env, righe.length ? '<b>Elenco dei blocchi</b>\n' + righe.join('\n') + '\n\nPer sbloccare: /sblocca IP' : 'Nessun IP bloccato o consentito.');
  } else if (/^\/(sblocca|malevolo|consenti)\s+/.test(testo)) {
    const [cmd, ip] = testo.slice(1).split(/\s+/);
    if (azioni.ipValido(ip)) { await azioni.esegui(cmd, ip, 'da Telegram'); await invia(env, `Fatto: <code>${h(ip)}</code> → ${h(cmd)}`); }
    else await invia(env, 'IP non valido.');
  } else {
    await invia(env, '<b>Comandi</b>\n/stato – riepilogo delle ultime 24 ore\n/bloccati – IP bloccati, malevoli e consentiti\n/sblocca IP · /malevolo IP · /consenti IP\n\nSotto ogni avviso trovi anche i pulsanti.');
  }
  return new Response('ok');
}
