// Celì · Pannello – schede aggiuntive (P1–P22). Usa gli strumenti del pannello esposti in window.celi.
const { sb, rpc, quiet, toast, esc, dt, fnCall, $ } = window.celi;
const T = (window.celiTabs = {});
const go = (t) => document.querySelector(`#tabs button[data-t="${t}"]`)?.click();
const num = (n) => Number(n || 0).toLocaleString('it-IT');
const day = (s) => (s ? new Date(s).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) : '');
const csvOf = (rows) => {
  if (!rows?.length) return '';
  const cols = Object.keys(rows[0]);
  return [cols.join(';'), ...rows.map((r) => cols.map((c) => `"${String(typeof r[c] === 'object' && r[c] !== null ? JSON.stringify(r[c]) : r[c] ?? '').replace(/"/g, '""')}"`).join(';'))].join('\n');
};
const download = (name, text) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const loading = (el) => { el.innerHTML = '<div class="card">Carico…</div>'; };
const bars = (list, key, label) => {
  const max = Math.max(1, ...list.map((x) => x[key]));
  return `<div class="chart">${list.map((x) => `<div style="height:${Math.max(2, x[key] / max * 100)}%" data-t="${esc(label(x))}"></div>`).join('')}</div>`;
};
const romeToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());

// ---------------------------------------------------------------------------------------------
// Panoramica: persone di oggi, giorno del test chiuso, promemoria in scadenza
// ---------------------------------------------------------------------------------------------
window.celi.homeExtra = async () => {
  const [st, kv, todos, ric, uv] = await Promise.all([
    quiet('admin_stats', { p_days: 14 }, null),
    sb.from('admin_kv').select('key,value').in('key', ['test_chiuso_inizio']).then((r) => r.data || []),
    sb.from('admin_todos').select('*').eq('done', false).order('due', { ascending: true, nullsFirst: false }).limit(5).then((r) => r.data || []),
    quiet('admin_ricorrenti', { p_days: 7 }, null),
    quiet('admin_utenti_veri', undefined, null),
  ]);
  const inizio = kv.find((x) => x.key === 'test_chiuso_inizio')?.value;
  const giorno = inizio ? Math.floor((Date.parse(romeToday()) - Date.parse(inizio)) / 864e5) + 1 : null;
  const scad = todos.filter((t) => t.due && t.due <= romeToday());
  return `<div class="stats">
      <div class="card stat" data-go="stats"><span class="e">👥</span><div class="n">${num(uv ? uv.oggi : st?.oggi)}</div><div class="t">${uv ? 'Utenti attivi oggi' : 'Persone oggi'} (ieri ${num(uv ? uv.ieri : st?.ieri)})</div></div>
      <div class="card stat" data-go="stats"><span class="e">📅</span><div class="n">${num(uv ? uv.attivi7 : st?.attivi7)}</div><div class="t">${uv ? 'Utenti attivi negli ultimi 7 giorni' : 'Persone diverse negli ultimi 7 giorni'}</div></div>
      ${(uv ? uv.ricorrenti7 : ric) == null ? '' : `<div class="card stat" data-go="stats"><span class="e">🔁</span><div class="n">${num(uv ? uv.ricorrenti7 : ric)}</div><div class="t">Tornate in almeno 2 giorni diversi (7 giorni)</div></div>`}
      <div class="card stat ${giorno && giorno < 14 ? '' : 'okk'}" data-go="check"><span class="e">⏱️</span><div class="n">${giorno ? `${Math.min(giorno, 14)}/14` : '—'}</div><div class="t">${giorno ? (giorno >= 14 ? 'Test chiuso: 14 giorni fatti!' : 'Giorni di test chiuso') : 'Imposta l\'inizio del test in Checklist'}</div></div>
      <div class="card stat ${scad.length ? 'alert' : ''}" data-go="todo"><span class="e">📝</span><div class="n">${scad.length}</div><div class="t">Promemoria scaduti o di oggi</div></div>
    </div>
    ${st?.giorni?.length ? `<div class="card"><h2>Persone al giorno (ultimi 14 giorni)</h2>${bars(st.giorni, 'n', (x) => `${day(x.day)}: ${x.n} persone`)}</div>` : ''}
    ${todos.length ? `<div class="card"><h2>Prossimi promemoria</h2>${todos.map((t) => `<div class="row" style="justify-content:space-between"><span>${esc(t.text)}</span><span class="${t.due && t.due <= romeToday() ? 'pill warn' : 'pill'}">${t.due ? day(t.due) : 'senza data'}</span></div>`).join('')}</div>` : ''}`;
};

// Contatori aggiuntivi nel menu (ogni minuto)
async function moreCounts() {
  const [pq, bugs, todos, corr, off] = await Promise.all([quiet('admin_products_queue', undefined, null), quiet('admin_bugs', { p_status: 'aperte' }, []),
    sb.from('admin_todos').select('due').eq('done', false).lte('due', romeToday()).then((r) => r.data || []), quiet('admin_correzioni', { p_stato: 'in_attesa' }, []), quiet('admin_offensivi', { p_tutti: false }, [])]);
  const set = (k, n) => { const b = $('b-' + k); if (b) b.textContent = n || ''; };
  set('prod', (pq?.prodotti?.length || 0) + (pq?.punteggi?.length || 0) + (corr?.length || 0));
  set('bug', bugs.filter((b) => b.status === 'Ricevuta, in verifica').length);
  set('todo', todos.length);
  set('offesi', off?.length || 0);
}
setTimeout(moreCounts, 2500); setInterval(moreCounts, 60000);

// ---------------------------------------------------------------------------------------------
// P17 Ultimi contenuti pubblicati
// ---------------------------------------------------------------------------------------------
const KIND = { product_review: 'Recensione prodotto', venue_review: 'Recensione locale', recipe: 'Ricetta', domanda: 'Domanda (Chiedi)', risposta: 'Risposta (Chiedi)' };
T.cont = async (el) => {
  loading(el);
  const list = await rpc('admin_recent_content', { p_limit: 80 });
  el.innerHTML = `<div class="card"><h2>Ultimi contenuti pubblicati</h2><p class="mut">Tutto quello che è stato scritto di recente, anche se nessuno l'ha segnalato. "Nascondi" lo toglie subito dall'app.</p></div>
    ${list.map((c, i) => `<div class="card"><div class="row" style="justify-content:space-between"><b>${KIND[c.kind]}${c.rating ? ' · ' + '★'.repeat(c.rating) : ''}</b><span class="mut">${dt(c.created_at)}</span></div>
      <blockquote>${esc(c.text)}</blockquote>${c.hidden ? '<span class="pill warn">Nascosto</span> ' : ''}
      <div class="row">${c.hidden ? `<button class="green" data-h="${i}" data-v="0">Ripristina</button>` : `<button class="red" data-h="${i}" data-v="1">Nascondi</button>`}
      ${c.user_id ? `<button class="grey" data-u="${c.user_id}">Vedi autore</button>` : ''}</div></div>`).join('') || '<div class="card">Nessun contenuto</div>'}`;
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.u) { window.celi.userId = b.dataset.u; return go('users'); }
    const c = list[b.dataset.h]; if (!c) return;
    await rpc('admin_hide_content', { p_kind: c.kind, p_id: c.id, p_hidden: b.dataset.v === '1' });
    toast(b.dataset.v === '1' ? 'Nascosto' : 'Ripristinato'); T.cont(el);
  };
};

// ---------------------------------------------------------------------------------------------
// P5 Prodotti da verificare + punteggi segnalati (41) + P20 aggiunta dal pannello
// ---------------------------------------------------------------------------------------------
let scoreMod = null;
const scorer = async () => (scoreMod ||= await import('./score.js'));
const REASON = { contiene: 'Secondo l\'utente contiene l\'allergene', non_contiene: 'Secondo l\'utente NON lo contiene', ingredienti: 'Ingredienti sbagliati', altro: 'Altro' };

function editor(p = {}) {
  const ing = Array.isArray(p.ingredients) ? p.ingredients.join(', ') : (p.ingredients || '');
  return `<div class="card" id="ed"><h2>${p.ean ? 'Scheda prodotto ' + esc(p.ean) : 'Nuovo prodotto'}</h2>
    <div class="row"><input id="ed-ean" placeholder="Codice EAN" value="${esc(p.ean || '')}" inputmode="numeric" style="flex:1"><button class="grey" id="ed-off">Precompila da Open Food Facts</button></div>
    <div class="row" style="margin-top:6px"><input id="ed-name" placeholder="Nome" value="${esc(p.name || '')}" style="flex:2"><input id="ed-brand" placeholder="Marca" value="${esc(p.brand || '')}" style="flex:1"></div>
    <p><label>Ingredienti (separati da virgola)<textarea id="ed-ing">${esc(ing)}</textarea></label></p>
    <p><label>Tracce ("può contenere…")<input id="ed-tr" value="${esc(p.traces || '')}"></label></p>
    <div class="row">${[['claim_sg', 'Senza glutine in etichetta'], ['claim_lf', 'Senza lattosio'], ['naturally_lf', 'Naturalmente privo di lattosio'], ['claim_vegan', 'Vegano dichiarato']]
      .map(([k, l]) => `<label class="row" style="gap:6px"><input type="checkbox" id="ed-${k}" style="width:auto" ${p[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>
    <div id="ed-score" class="mut" style="margin:10px 0"></div>
    <div class="row"><button class="grey" id="ed-calc">Calcola punteggi</button><button class="green" id="ed-save">Salva e pubblica</button>${p.ean && p.verified === false ? '<button class="red" id="ed-rej">Rifiuta</button>' : ''}</div></div>`;
}
async function edValues() {
  const S = await scorer();
  const p = {
    ean: $('ed-ean').value.trim(), name: $('ed-name').value.trim(), brand: $('ed-brand').value.trim(),
    ingredients: $('ed-ing').value.split(',').map((x) => x.trim()).filter(Boolean), traces: $('ed-tr').value.trim(),
    claim_sg: $('ed-claim_sg').checked, claim_lf: $('ed-claim_lf').checked, naturally_lf: $('ed-naturally_lf').checked, claim_vegan: $('ed-claim_vegan').checked,
  };
  const input = { ...p, claimSG: p.claim_sg, claimLF: p.claim_lf, naturallyLF: p.naturally_lf, claimVegan: p.claim_vegan };
  const g = S.scoreProduct(input, 'glutine'), l = S.scoreProduct(input, 'lattosio'), v = S.scoreProduct(input, 'vegano');
  Object.assign(p, { score: g.score, level: g.level, lf_score: l.score, lf_level: l.level, veg_score: v.score, veg_level: v.level });
  $('ed-score').innerHTML = `Glutine: <b>${g.score ?? '—'} (${g.level})</b> · Lattosio: <b>${l.score ?? '—'} (${l.level})</b> · Vegano: <b>${v.score ?? '—'} (${v.level})</b><br>${(g.reasons || []).map((r) => esc(r.text)).join(' · ')}`;
  return p;
}
function bindEditor(el, after) {
  el.querySelector('#ed-calc').onclick = () => edValues();
  el.querySelector('#ed-off').onclick = async () => {
    const ean = $('ed-ean').value.trim(); if (!/^\d{8,14}$/.test(ean)) return toast('Scrivi un EAN valido');
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name_it,product_name,brands,ingredients_text_it,ingredients_text,traces,labels_tags`).then((x) => x.json()).catch(() => null);
    if (!r?.product) return toast('Non trovato su Open Food Facts');
    const P = r.product, labels = P.labels_tags || [];
    $('ed-name').value = P.product_name_it || P.product_name || ''; $('ed-brand').value = (P.brands || '').split(',')[0];
    $('ed-ing').value = (P.ingredients_text_it || P.ingredients_text || '').replace(/_/g, ''); $('ed-tr').value = (P.traces || '').replace(/en:|it:/g, '');
    $('ed-claim_sg').checked = labels.includes('en:no-gluten'); $('ed-claim_lf').checked = labels.includes('en:no-lactose'); $('ed-claim_vegan').checked = labels.includes('en:vegan');
    toast('Dati caricati: controllali'); edValues();
  };
  el.querySelector('#ed-save').onclick = async () => {
    const p = await edValues();
    if (!/^\d{8,14}$/.test(p.ean) || !p.name) return toast('Servono EAN e nome');
    if (!p.ingredients.length && !confirm('Nessun ingrediente: il punteggio sarà "?". Salvare comunque?')) return;
    await rpc('admin_product_save', { p });
    // la scheda salvata qui diventa quella valida: tolgo le vecchie correzioni su nome, ingredienti ed etichetta
    await quiet('admin_azzera_correzioni', { p_ean: p.ean }, null);
    toast('Prodotto pubblicato'); after();
  };
  const rej = el.querySelector('#ed-rej');
  if (rej) rej.onclick = async () => { if (!confirm('Rifiutare e togliere questo prodotto?')) return; await rpc('admin_product_reject', { p_ean: $('ed-ean').value.trim() }); toast('Prodotto rifiutato'); after(); };
}
// Correzioni dei dati proposte dagli utenti: si possono modificare prima di approvarle
const CAMPI_CORR = { name: 'Nome', brand: 'Marca', ingredients: 'Ingredienti', traces: 'Tracce', claim_sg: 'Scritta "senza glutine"', spiga: 'Spiga barrata',
  claim_lf: 'Scritta "senza lattosio"', claim_mf: 'Scritta "senza latte"', claim_vegan: 'Scritta "vegano"', energy_kcal: 'Energia (kcal/100 g)', fat: 'Grassi (g/100 g)',
  saturated_fat: 'di cui saturi', carbs: 'Carboidrati', sugars: 'di cui zuccheri', fiber: 'Fibre', proteins: 'Proteine', salt: 'Sale' };
const SINO_CORR = ['claim_sg', 'spiga', 'claim_lf', 'claim_mf', 'claim_vegan'];
function campoCorr(id, k, val) {
  const name = `c-${id}-${k}`;
  if (SINO_CORR.includes(k)) return `<select data-k="${k}" id="${name}"><option value="si" ${val === 'si' ? 'selected' : ''}>Sì</option><option value="no" ${val === 'no' ? 'selected' : ''}>No</option></select>`;
  if (k === 'ingredients') return `<textarea data-k="${k}" id="${name}" rows="4">${esc(val || '')}</textarea>`;
  return `<input data-k="${k}" id="${name}" value="${esc(val || '')}">`;
}
function bloccoCorrezioni(list) {
  const sino = (x) => (x === 'si' ? 'Sì' : x === 'no' ? 'No' : x);
  return `<div class="card"><h2>Correzioni dei dati proposte dagli utenti (${list.length})</h2>
    <p class="mut">Nella colonna di destra puoi modificare i valori prima di approvare: viene pubblicato quello che c'è scritto lì. I dati approvati prevalgono su catalogo e Open Food Facts.</p>
    ${list.map((r) => `<div class="corr" data-id="${r.id}" style="border-top:1px solid var(--line);padding:10px 0">
      <div class="row" style="justify-content:space-between"><div><b>${esc(r.name || 'Prodotto')}</b> ${r.brand ? '· ' + esc(r.brand) : ''} <span class="mut">EAN ${esc(r.ean)}</span></div><span class="mut">${dt(r.created_at)}</span></div>
      <div class="mut">Da ${esc(r.nick || 'utente senza nickname')} · correzioni approvate prima: ${r.approvate_prima} · rifiutate: ${r.rifiutate_prima}</div>
      ${r.nota ? `<blockquote>${esc(r.nota)}</blockquote>` : ''}
      <table style="width:100%;border-collapse:collapse;margin:6px 0"><tr><th style="text-align:left">Campo</th><th style="text-align:left">Ora nell'app</th><th style="text-align:left">Da pubblicare (modificabile)</th></tr>
      ${Object.entries(r.proposto || {}).map(([k, v]) => `<tr style="vertical-align:top"><td><b>${esc(CAMPI_CORR[k] || k)}</b></td><td class="mut" style="max-width:280px">${esc(sino(r.attuale?.[k] ?? '—') || '—')}</td><td>${campoCorr(r.id, k, v)}</td></tr>`).join('')}
      </table>
      <div class="row"><button class="green" data-ok="${r.id}">Approva e pubblica</button><button class="red" data-no="${r.id}">Rifiuta</button><button class="grey" data-open="${esc(r.ean)}">Apri la scheda completa</button></div>
    </div>`).join('') || '<p class="mut">Nessuna correzione in attesa 🎉</p>'}</div>`;
}
T.prod = async (el) => {
  loading(el);
  const [q, corr] = await Promise.all([rpc('admin_products_queue'), quiet('admin_correzioni', { p_stato: 'in_attesa' }, [])]);
  const pre = window.celi.prodEan; window.celi.prodEan = null;
  el.innerHTML = `<div class="card"><h2>Cerca o aggiungi un prodotto</h2><div class="row"><input id="pq" placeholder="Codice EAN" inputmode="numeric" style="flex:1" value="${esc(pre || '')}"><button id="pq-go">Apri scheda</button></div></div>
    <div id="pq-ed"></div>
    ${bloccoCorrezioni(corr || [])}
    <div class="card"><h2>Punteggi segnalati (${q.punteggi.length})</h2>${q.punteggi.map((r) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0">
      <div><b>${esc(r.name || r.ean)}</b> ${r.brand ? '· ' + esc(r.brand) : ''} <span class="pill">${esc(r.level || '?')} ${r.score ?? ''}</span><div class="mut">${REASON[r.reason] || r.reason}${r.mode ? ' · profilo ' + esc(r.mode) : ''} · ${dt(r.created_at)}</div>${r.note ? `<blockquote>${esc(r.note)}</blockquote>` : ''}</div>
      <div class="row"><button data-open="${esc(r.ean)}">Correggi</button><button class="grey" data-ign="${r.id}">Ignora</button></div></div>`).join('') || '<p class="mut">Nessuna segnalazione 🎉</p>'}</div>
    <div class="card"><h2>Prodotti aggiunti dagli utenti da verificare (${q.prodotti.length})</h2>${q.prodotti.map((p) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0">
      <div><b>${esc(p.name)}</b> ${p.brand ? '· ' + esc(p.brand) : ''} <span class="pill">${esc(p.level || '?')} ${p.score ?? ''}</span><div class="mut">EAN ${esc(p.ean)} · ${esc(p.nick || 'utente')} · ${dt(p.created_at)}</div>
      <div class="mut">${esc((p.ingredients || []).join(', ').slice(0, 220))}</div></div><button data-open="${esc(p.ean)}">Controlla</button></div>`).join('') || '<p class="mut">Nessun prodotto in attesa 🎉</p>'}</div>`;
  const open = async (ean) => {
    const r = await rpc('admin_product_get', { p_ean: ean });
    const p = r?.product || (r?.catalog ? { ...r.catalog } : { ean });
    $('pq-ed').innerHTML = editor({ ...p, ean }); bindEditor(el, () => T.prod(el));
    if (p.ingredients?.length) edValues();
    $('pq-ed').scrollIntoView({ behavior: 'smooth' });
  };
  $('pq-go').onclick = () => { const e = $('pq').value.trim(); if (/^\d{8,14}$/.test(e)) open(e); else toast('EAN non valido'); };
  if (pre) open(pre);
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.open) open(b.dataset.open);
    if (b.dataset.ign) { await rpc('admin_score_report', { p_id: Number(b.dataset.ign), p_status: 'ignorata' }); T.prod(el); }
    if (b.dataset.ok) {
      const box = el.querySelector(`.corr[data-id="${b.dataset.ok}"]`);
      const finale = Object.fromEntries([...box.querySelectorAll('[data-k]')].map((x) => [x.dataset.k, x.value.trim()]).filter(([, v]) => v));
      if (!Object.keys(finale).length) return toast('Nessun valore da pubblicare');
      const r = await rpc('admin_decidi_correzione', { p_id: Number(b.dataset.ok), p_ok: true, p_finale: finale, p_motivo: null });
      toast(r?.ok ? 'Correzione pubblicata ✓' : 'Non riuscito: ' + (r?.err || '')); T.prod(el);
    }
    if (b.dataset.no) {
      const motivo = prompt('Motivo del rifiuto (facoltativo, resta nel registro):', '');
      if (motivo === null) return;
      const r = await rpc('admin_decidi_correzione', { p_id: Number(b.dataset.no), p_ok: false, p_finale: null, p_motivo: motivo || null });
      toast(r?.ok ? 'Correzione rifiutata' : 'Non riuscito: ' + (r?.err || '')); T.prod(el);
    }
  };
};

// ---------------------------------------------------------------------------------------------
// P3 Bug segnalati
// ---------------------------------------------------------------------------------------------
const BUG_STATI = ['Ricevuta, in verifica', 'In lavorazione', 'Risolta', 'Non riproducibile'];
T.bug = async (el, filtro = 'aperte') => {
  loading(el);
  const list = await rpc('admin_bugs', { p_status: filtro === 'tutte' ? null : filtro });
  el.innerHTML = `<div class="card"><h2>Bug segnalati</h2><div class="row">${['aperte', 'chiuse', 'tutte'].map((f) => `<button class="${f === filtro ? '' : 'grey'}" data-f="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
    <p class="mut">Quando salvi, l'utente riceve una notifica con lo stato e la tua risposta.</p></div>
    ${list.map((b, i) => `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(b.type)}</b><span class="mut">${dt(b.created_at)} · ${esc(b.platform || '')} ${esc(b.app_version || '')}</span></div>
      <p class="mut">${esc(b.nick || b.email || 'utente')}${b.ean ? ' · EAN ' + esc(b.ean) : ''}</p>
      <blockquote>${esc(b.description)}</blockquote>
      ${b.diagnostics ? `<details><summary class="mut">Diagnostica e registro errori</summary><pre class="sqlout">${esc(b.diagnostics)}</pre></details>` : ''}
      <div class="row" style="margin-top:8px"><select data-s="${i}" style="width:auto">${BUG_STATI.map((s) => `<option ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <p><textarea data-r="${i}" placeholder="Risposta per l'utente (facoltativa)">${esc(b.reply || '')}</textarea></p>
      <button data-save="${i}">Salva e avvisa</button></div>`).join('') || '<div class="card">Nessun bug 🎉</div>'}`;
  el.onclick = async (e) => {
    const btn = e.target.closest('button'); if (!btn) return;
    if (btn.dataset.f) return T.bug(el, btn.dataset.f);
    const i = btn.dataset.save; if (i == null) return;
    const b = list[i], status = el.querySelector(`[data-s="${i}"]`).value, reply = el.querySelector(`[data-r="${i}"]`).value.trim();
    btn.disabled = true;
    const r = await rpc('admin_bug_update', { p_id: b.id, p_status: status, p_reply: reply });
    // La risposta arriva anche come notifica push; il tocco apre "Segnala un problema" dove l'utente la legge
    if (!r?.user_id) toast('Salvato. Chi ha segnalato non ha un account: nessuna notifica possibile');
    else {
      const p = await fnCall('admin-push', { action: 'send', audience: 'utente', user_ids: [r.user_id], title: 'Celì: la tua segnalazione', body: `${status}${reply ? ' – ' + reply : ''}`.slice(0, 240), url: '/feedback' }).catch(() => ({ error: 'rete' }));
      toast(p.error ? 'Salvato, ma la notifica non è partita: ' + p.error : p.sent > 0 ? 'Salvato e notifica inviata ✓' : 'Salvato. Notifica non inviata: l\'utente non ha un telefono registrato per le notifiche');
    }
    T.bug(el, filtro);
  };
};

// ---------------------------------------------------------------------------------------------
// P4 Richieste di funzionalità
// ---------------------------------------------------------------------------------------------
const REQ_STATI = ['Nuova', 'In valutazione', 'In sviluppo', 'Fatto', 'Scartata'];
T.req = async (el) => {
  loading(el);
  const list = await rpc('admin_features');
  el.innerHTML = `<div class="card"><h2>Richieste di funzionalità</h2><p class="mut">Ordinate per voti. Lo stato che scegli si vede anche nell'app.</p></div>
    <div class="card"><table><tr><th>Voti</th><th>Idea</th><th>Stato</th></tr>${list.map((r, i) => `<tr><td><b>${r.votes}</b></td><td><b>${esc(r.title)}</b><div class="mut">${esc(r.description || '')}</div><div class="mut">${dt(r.created_at)}</div></td>
      <td><select data-i="${i}" style="width:auto">${REQ_STATI.map((s) => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td colspan="3">Nessuna richiesta</td></tr>'}</table></div>`;
  el.onchange = async (e) => { const s = e.target.closest('select[data-i]'); if (!s) return; await rpc('admin_feature_status', { p_id: list[s.dataset.i].id, p_status: s.value }); toast('Stato aggiornato'); };
};

// ---------------------------------------------------------------------------------------------
// P1 Cerca utente + P2 Utenti Premium
// ---------------------------------------------------------------------------------------------
async function userCard(id) {
  const u = await rpc('admin_user', { p_id: id });
  if (!u) return '<div class="card">Utente non trovato</div>';
  const prem = u.special ? (u.special === 'tester' ? 'Tester a vita' : 'Premium a vita') : u.premium_until && new Date(u.premium_until) > new Date() ? `Premium fino al ${dt(u.premium_until)}` : 'Gratuito';
  return `<div class="card" data-user="${u.id}"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(u.nick || u.email)}</h2>${u.admin ? '<span class="pill ok">admin</span>' : ''}</div>
    <p class="mut">${esc(u.email)} · iscritto il ${dt(u.created_at)} · ultimo login ${dt(u.last_sign_in_at) || '—'}</p>
    <div class="row"><span class="pill ${u.special || u.premium_until ? 'ok' : ''}">${prem}</span>${u.tester ? '<span class="pill">tester</span>' : ''}
      <span class="pill">${esc(u.piattaforma || '?')} ${esc(u.versione || '')}</span><span class="pill">${u.accessi} giorni di accesso · ultimo ${u.ultimo_accesso ? day(u.ultimo_accesso) : '—'}</span></div>
    <table style="margin-top:10px"><tr><th>Prodotti</th><th>Foto</th><th>Recensioni</th><th>Ricette</th><th>Commenti rimossi</th></tr>
      <tr><td>${u.prodotti}</td><td>${u.foto}</td><td>${u.recensioni}</td><td>${u.ricette}</td><td>${u.rimossi}</td></tr></table>
    ${u.sospensioni.length ? `<p class="mut">Sospensioni: ${u.sospensioni.map((s) => `${dt(s.until)} (${esc(s.reason || '')})${s.lifted_at ? ' revocata' : ''}`).join(' · ')}</p>` : ''}
    ${u.codici.length ? `<p class="mut">Codici usati: ${u.codici.map((c) => esc(c.code)).join(', ')}</p>` : ''}
    ${u.admin ? '' : `<div class="row" style="margin-top:10px"><input type="number" min="1" max="3650" value="30" id="ud-days" style="width:100px"><button class="green" data-act="days">Dai giorni di Premium</button>
      <button class="grey" data-act="revoke">Togli Premium</button><button class="grey" data-act="suspend">Sospendi</button><button class="red" data-act="delete">Elimina account</button></div>`}</div>`;
}
T.users = async (el) => {
  loading(el);
  const prem = await rpc('admin_premium_list');
  el.innerHTML = `<div class="card"><h2>Cerca utente</h2><div class="row"><input id="us-q" placeholder="Email o nickname (almeno 3 lettere)" style="flex:1"><button id="us-go">Cerca</button></div><div id="us-res"></div></div>
    <div id="us-card"></div>
    <div class="card"><h2>Utenti Premium (${prem.length})</h2><p class="mut">Gli abbonati con pagamento sono gestiti da RevenueCat e si vedono nella sua dashboard.</p>
      <table><tr><th>Utente</th><th>Tipo</th><th>Fino al</th><th></th></tr>${prem.map((p) => `<tr><td>${esc(p.nick || p.email)}<div class="mut">${esc(p.email)}</div></td><td>${p.tipo}</td><td>${p.fino ? dt(p.fino) : 'per sempre'}</td>
        <td><button class="grey" data-open="${p.id}">Apri</button></td></tr>`).join('') || '<tr><td colspan="4">Nessuno</td></tr>'}</table></div>`;
  const show = async (id) => { $('us-card').innerHTML = await userCard(id); $('us-card').scrollIntoView({ behavior: 'smooth' }); };
  const search = async () => {
    const r = await rpc('admin_user_search', { p_q: $('us-q').value });
    $('us-res').innerHTML = r.length ? `<table style="margin-top:8px">${r.map((u) => `<tr><td>${esc(u.nick || '—')}</td><td>${esc(u.email)}</td><td>${dt(u.created_at)}</td><td><button class="grey" data-open="${u.id}">Apri</button></td></tr>`).join('')}</table>` : '<p class="mut">Nessun risultato</p>';
  };
  $('us-go').onclick = search; $('us-q').onkeydown = (e) => { if (e.key === 'Enter') search(); };
  if (window.celi.userId) { show(window.celi.userId); window.celi.userId = null; }
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.open) return show(b.dataset.open);
    const id = e.target.closest('[data-user]')?.dataset.user; if (!id || !b.dataset.act) return;
    if (b.dataset.act === 'days') { const d = Number($('ud-days').value); await rpc('admin_grant_days', { p_user: id, p_days: d }); toast(`${d} giorni di Premium aggiunti`); }
    if (b.dataset.act === 'revoke' && confirm('Togliere il Premium (a vita e a giorni) a questo utente?')) { await rpc('admin_revoke_premium', { p_user: id }); toast('Premium tolto'); }
    if (b.dataset.act === 'suspend') { const d = Number(prompt('Per quanti giorni sospendere? (blocca tutta l\'app)', '1')); if (!d) return; await rpc('admin_suspend', { p_user: id, p_days: d, p_reason: prompt('Motivo (lo vede l\'utente)', 'Contenuti contrari alle regole della community') || 'Regole della community' }); toast('Utente sospeso'); }
    if (b.dataset.act === 'delete') {
      const email = el.querySelector('#us-card p.mut')?.textContent.split(' · ')[0];
      if (prompt(`Eliminare DEFINITIVAMENTE l'account?\nScrivi l'email per confermare: ${email}`) !== email) return toast('Eliminazione annullata');
      await rpc('admin_delete_user', { p_user: id }); toast('Account eliminato'); return T.users(el);
    }
    show(id);
  };
};

// ---------------------------------------------------------------------------------------------
// P6 Notifiche push
// ---------------------------------------------------------------------------------------------
const AUD = { tutti: 'Tutti', tester: 'Solo tester', premium: 'Solo Premium' };
T.push = async (el) => {
  loading(el);
  const { data: storia } = await sb.from('scheduled_push').select('*').order('send_at', { ascending: false }).limit(30);
  el.innerHTML = `<div class="card"><h2>Nuova notifica push</h2>
      <div class="row"><input id="pu-t" maxlength="60" placeholder="Titolo (max 60)" style="flex:1"></div>
      <p><textarea id="pu-b" maxlength="240" placeholder="Testo (max 240)"></textarea></p>
      <div class="row"><select id="pu-a" style="width:auto">${Object.entries(AUD).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select id="pu-p" style="width:auto"><option value="">Android e iPhone</option><option value="android">Solo Android</option><option value="ios">Solo iPhone</option></select>
        <label class="row" style="gap:6px"><input type="checkbox" id="pu-later" style="width:auto"> Programma</label><input type="datetime-local" id="pu-when" class="hide" style="width:auto"></div>
      <div class="card" style="margin:12px 0;max-width:380px;background:var(--card2)"><div class="mut">Anteprima</div><div class="row" style="align-items:flex-start;gap:10px;margin-top:6px"><div class="logo" style="width:30px;height:30px;font-size:15px;border-radius:8px">C</div>
        <div><b id="pv-t">Titolo</b><div id="pv-b" class="mut" style="color:var(--ink)">Testo della notifica</div></div></div></div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><span class="muted">Modelli:</span>
        <button class="grey" type="button" data-modello="ingr">Campagna ingredienti</button><button class="grey" type="button" data-modello="ingr-sg">Settimana dei prodotti senza glutine</button><button class="grey" type="button" data-modello="nuova">Nuova versione dell'app</button></div>
      <div class="row hide" id="pu-nv" style="gap:8px;margin-bottom:10px"><label class="muted">Numero di versione (versionCode) appena uscito:</label><input id="pu-build" type="number" min="2" style="width:90px" placeholder="es. 11"><span class="muted">La notifica va solo a chi ha una versione più vecchia.</span></div>
      <button class="green" id="pu-send">Invia</button></div>
    <div class="card"><h2>Inviate e programmate</h2><table><tr><th>Quando</th><th>Notifica</th><th>A chi</th><th>Stato</th><th></th></tr>${(storia || []).map((p) => `<tr><td>${dt(p.send_at)}</td><td><b>${esc(p.title)}</b><div class="mut">${esc(p.body)}</div></td>
      <td>${AUD[p.audience] || (p.audience === 'utente' ? 'Utenti scelti' : p.audience)}${p.platform ? ' · ' + p.platform : ''}</td><td>${p.sent_at ? `<span class="pill ok">inviata a ${p.sent_count ?? 0}</span>` : '<span class="pill">programmata</span>'}</td>
      <td>${p.sent_at ? '' : `<button class="grey" data-del="${p.id}">Annulla</button>`}</td></tr>`).join('') || '<tr><td colspan="5">Nessuna</td></tr>'}</table></div>`;
  const pv = () => { $('pv-t').textContent = $('pu-t').value || 'Titolo'; $('pv-b').textContent = $('pu-b').value || 'Testo della notifica'; };
  $('pu-t').oninput = pv; $('pu-b').oninput = pv;
  $('pu-later').onchange = () => $('pu-when').classList.toggle('hide', !$('pu-later').checked);
  $('pu-send').onclick = async () => {
    const title = $('pu-t').value.trim(), body = $('pu-b').value.trim(); if (!title || !body) return toast('Scrivi titolo e testo');
    const send_at = $('pu-later').checked && $('pu-when').value ? new Date($('pu-when').value).toISOString() : null;
    if (!confirm(`${send_at ? 'Programmare' : 'Inviare adesso'} la notifica a: ${AUD[$('pu-a').value]}${$('pu-p').value ? ' (' + $('pu-p').value + ')' : ''}?`)) return;
    $('pu-send').disabled = true;
    const nv = !$('pu-nv').classList.contains('hide'), build_sotto = nv ? parseInt($('pu-build').value, 10) : null;
    if (nv && !(build_sotto > 1)) { $('pu-send').disabled = false; return toast('Scrivi il numero della versione appena uscita (es. 11)'); }
    const r = await fnCall('admin-push', { action: 'send', title, body, audience: $('pu-a').value, platform: $('pu-p').value || null, send_at, ...(nv ? { build_sotto } : {}) }).catch(() => ({}));
    toast(r.scheduled ? 'Notifica programmata' : r.ok ? `Inviata a ${r.sent} telefoni su ${r.tokens}` : 'Errore: ' + (r.error || 'invio non riuscito')); T.push(el);
  };
  // Modelli pronti: campagne per completare gli ingredienti (la notifica apre "Completa i prodotti" solo se l'app gestisce il link)
  const MODELLI = {
    ingr: ['Ci aiuti a completare i prodotti?', 'Molti prodotti non hanno ancora gli ingredienti. Se ne hai uno in casa, apri Altro → Community → Completa i prodotti: basta una foto dell\'etichetta.'],
    nuova: ['Nuova versione di Celì 💚', 'È uscito un aggiornamento: apri il Play Store, cerca Celì e tocca Aggiorna.'],
    'ingr-sg': ['Settimana dei prodotti senza glutine', 'Questa settimana completiamo insieme i prodotti senza glutine più cercati: li trovi in Altro → Community → Completa i prodotti. Grazie!'],
  };
  el.onclick = async (e) => {
    const m = e.target.closest('button[data-modello]');
    if (m) { const [t, b] = MODELLI[m.dataset.modello]; $('pu-t').value = t; $('pu-b').value = b; pv(); $('pu-nv').classList.toggle('hide', m.dataset.modello !== 'nuova'); if (m.dataset.modello === 'nuova') $('pu-a').value = 'tutti'; return; }
    const b = e.target.closest('button[data-del]'); if (!b) return; await sb.from('scheduled_push').delete().eq('id', b.dataset.del); toast('Annullata'); T.push(el);
  };
};

// ---------------------------------------------------------------------------------------------
// P7 Annunci (93), Novità della versione (95), aggiornamento consigliato/obbligatorio (92)
// ---------------------------------------------------------------------------------------------
const GRAZIE = { title: 'Grazie di cuore! 💚', body: 'Stai aiutando Celì a nascere: ogni scansione, segnalazione e bug che ci mandi rende l\'app più sicura per chi ha la celiachia o altre restrizioni. Il tuo Premium resta attivo come ringraziamento. Se qualcosa non va, vai in Altro → Info e diagnostica e mandami lo screenshot. — Lù' };
T.ann = async (el) => {
  loading(el);
  const [{ data: ann }, { data: notes }, { data: cfg }] = await Promise.all([
    sb.from('announcements').select('*').order('starts_at', { ascending: false }).limit(30),
    sb.from('release_notes').select('*').order('created_at', { ascending: false }).limit(10),
    sb.from('app_config').select('latest_version,min_version,update_message,update_soft,affiliate_enabled,affiliate_amazon_tag').eq('id', 1).maybeSingle()]);
  const in30 = new Date(Date.now() + 30 * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  el.innerHTML = `<div class="card"><h2>Nuovo annuncio (banner nell'app)</h2>
      <div class="row"><input id="an-t" maxlength="80" placeholder="Titolo" style="flex:1"><button class="grey" id="an-thx">Usa "Grazie ai tester"</button></div>
      <p><textarea id="an-b" maxlength="600" placeholder="Testo"></textarea></p>
      <div class="row"><select id="an-a" style="width:auto">${Object.entries(AUD).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <label>Fino al <input type="datetime-local" id="an-end" value="${in30}" style="width:auto"></label><button class="green" id="an-save">Pubblica</button></div></div>
    <div class="card"><h2>Annunci</h2>${(ann || []).map((a) => { const att = (!a.ends_at || new Date(a.ends_at) > new Date()) && new Date(a.starts_at) <= new Date();
      return `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0"><div><b>${esc(a.title)}</b> <span class="pill">${AUD[a.audience]}</span> ${att ? '<span class="pill ok">attivo</span>' : '<span class="pill">scaduto</span>'}
        <div class="mut">${esc(a.body || '')}</div><div class="mut">dal ${dt(a.starts_at)}${a.ends_at ? ' al ' + dt(a.ends_at) : ''}</div></div>
        <div class="row">${att ? `<button class="grey" data-stop="${a.id}">Ferma</button>` : ''}<button class="red" data-del="${a.id}">Elimina</button></div></div>`; }).join('') || '<p class="mut">Nessun annuncio</p>'}</div>
    <div class="card"><h2>Novità della versione</h2><p class="mut">Compaiono una volta sola, alla prima apertura dopo l'aggiornamento a quella versione.</p>
      <div class="row"><input id="rn-v" placeholder="Versione, es. 0.2.0" style="width:180px"></div>
      <p><textarea id="rn-i" placeholder="Una novità per riga"></textarea></p><button class="green" id="rn-save">Salva novità</button>
      ${(notes || []).map((n) => `<div style="margin-top:10px"><b>${esc(n.version)}</b> <button class="grey" data-rn="${esc(n.version)}">Modifica</button><ul>${n.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="card"><h2>Aggiornamento dell'app</h2>
      <p class="mut">Chi ha una versione più vecchia dell'<b>ultima</b> vede il pop-up di aggiornamento. Se "solo consigliato" è spento, il pop-up non si può chiudere. Sotto la <b>minima</b> l'aggiornamento è sempre obbligatorio.</p>
      <div class="row"><label>Ultima versione <input id="up-l" value="${esc(cfg?.latest_version || '0.0.0')}" style="width:120px"></label><label>Minima <input id="up-m" value="${esc(cfg?.min_version || '0.0.0')}" style="width:120px"></label>
        <label class="row" style="gap:6px"><input type="checkbox" id="up-s" style="width:auto" ${cfg?.update_soft ? 'checked' : ''}> Solo consigliato</label></div>
      <p><textarea id="up-msg" maxlength="300" placeholder="Messaggio nel pop-up (facoltativo)">${esc(cfg?.update_message || '')}</textarea></p><button id="up-save">Salva</button></div>
    <div class="card"><h2>Link di affiliazione</h2>
      <p class="mut">Spenti di serie. Accendili solo quando avrai la partita IVA e un account Amazon Associates: nella scheda prodotto compare "Cercalo online" con la nota "link affiliato".</p>
      <div class="row"><label class="row" style="gap:6px"><input type="checkbox" id="af-on" style="width:auto" ${cfg?.affiliate_enabled ? 'checked' : ''}> Link attivi</label>
        <input id="af-tag" placeholder="Codice affiliato Amazon (es. celi-21)" value="${esc(cfg?.affiliate_amazon_tag || '')}" style="max-width:280px"><button id="af-save">Salva</button></div></div>`;
  $('an-thx').onclick = () => { $('an-t').value = GRAZIE.title; $('an-b').value = GRAZIE.body; $('an-a').value = 'tester'; };
  $('an-save').onclick = async () => {
    const title = $('an-t').value.trim(); if (title.length < 2) return toast('Scrivi un titolo');
    const { error } = await sb.from('announcements').insert({ title, body: $('an-b').value.trim() || null, audience: $('an-a').value, ends_at: $('an-end').value ? new Date($('an-end').value).toISOString() : null });
    toast(error ? 'Errore: ' + error.message : 'Annuncio pubblicato'); T.ann(el);
  };
  $('rn-save').onclick = async () => {
    const version = $('rn-v').value.trim(), items = $('rn-i').value.split('\n').map((x) => x.trim()).filter(Boolean);
    if (!/^\d+\.\d+\.\d+$/.test(version) || !items.length) return toast('Scrivi versione (es. 0.2.0) e almeno una novità');
    const { error } = await sb.from('release_notes').upsert({ version, items }); toast(error ? 'Errore: ' + error.message : 'Novità salvate'); T.ann(el);
  };
  $('up-save').onclick = async () => {
    await rpc('admin_set_update', { p_latest: $('up-l').value.trim(), p_min: $('up-m').value.trim(), p_message: $('up-msg').value.trim() || null, p_soft: $('up-s').checked });
    toast('Aggiornamento salvato');
  };
  $('af-save').onclick = async () => {
    if ($('af-on').checked && !confirm('Accendere i link di affiliazione per tutti gli utenti?')) return;
    try { await rpc('admin_set_affiliate', { p_enabled: $('af-on').checked, p_tag: $('af-tag').value.trim() || null }); toast('Salvato'); } catch { /* messaggio già mostrato */ }
  };
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.stop) { await sb.from('announcements').update({ ends_at: new Date().toISOString() }).eq('id', b.dataset.stop); T.ann(el); }
    if (b.dataset.del && confirm('Eliminare l\'annuncio?')) { await sb.from('announcements').delete().eq('id', b.dataset.del); T.ann(el); }
    if (b.dataset.rn) { const n = notes.find((x) => x.version === b.dataset.rn); $('rn-v').value = n.version; $('rn-i').value = n.items.join('\n'); $('rn-v').scrollIntoView({ behavior: 'smooth' }); }
  };
};

// ---------------------------------------------------------------------------------------------
// P8 Statistiche, P13 accessi giornalieri, P18 versioni, P20 "non trovati"
// ---------------------------------------------------------------------------------------------
T.stats = async (el, giorni = 30) => {
  loading(el);
  const s = await rpc('admin_stats', { p_days: giorni });
  const ric = await quiet('admin_ricorrenti', { p_days: 7 }, null);
  const uv = await quiet('admin_utenti_veri', undefined, null);
  // "Dall'inizio": si parte dal primo giorno in cui qualcuno ha aperto l'app (la prima release)
  const G0 = s.giorni || [];
  const primo = G0.findIndex((g) => g.n > 0);
  const G = giorni >= 365 && primo > 0 ? G0.slice(primo) : G0;
  const lungo = (d) => new Date(d).toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
  const righe = G.map((g) => ({ Giorno: g.day, Persone: g.n, Tester: g.tester, Altri: g.n - g.tester, Android: g.android, iPhone: g.ios, 'Nuovi account': g.nuovi, Scansioni: g.scansioni }));
  const picco = G.reduce((m, g) => (g.n > (m ? m.n : -1) ? g : m), null);
  const tot = (k) => G.reduce((a, g) => a + (g[k] || 0), 0);
  const andr = tot('android'), ios = tot('ios');
  const box = (n, t, e) => `<div class="card stat"><span class="e">${e}</span><div class="n">${n}</div><div class="t">${t}</div></div>`;
  el.innerHTML = `<div class="hero"><div><h2>Statistiche</h2><div class="mut">Ogni persona conta una volta al giorno. Dati anonimi.</div></div>
      <div class="row">${[7, 30, 90, 365].map((d) => `<button class="${d === giorni ? '' : 'grey'}" data-d="${d}">${d === 365 ? 'Dall\'inizio' : d + ' giorni'}</button>`).join('')}</div></div>
    ${uv ? `<div class="stats">${box(num(uv.registrati), 'Utenti registrati (con email)', '👤')}${box(num(uv.oggi), 'Utenti attivi oggi', '👥')}${box(num(uv.ieri), 'Utenti attivi ieri', '🕐')}${box(num(uv.attivi7), 'Utenti attivi in 7 giorni', '📅')}
      ${box(num(uv.ricorrenti7), 'Tornati in 2+ giorni (7 gg)', '🔁')}${box(num(uv.attivi30), 'Utenti attivi in 30 giorni', '🗓️')}${box(num(s.premium), 'Premium', '⭐')}${box(num(uv.anonimi), 'Account anonimi (senza email)', '👻')}</div>
      <div class="mut" style="margin:6px 2px 14px">Gli utenti veri sono quelli con email. Gli anonimi nascono a ogni installazione o cancellazione dati: una persona può averne più d'uno, per questo sono tenuti a parte.</div>` : `<div class="stats">${box(num(s.oggi), 'Persone oggi', '👥')}${box(num(s.ieri), 'Persone ieri', '🕐')}${box(num(s.media7), 'Media al giorno (7 gg)', '📊')}
      ${box(num(s.attivi7), 'Persone diverse in 7 giorni', '📅')}${ric === null ? '' : box(num(ric), 'Tornate in 2+ giorni (7 gg)', '🔁')}${box(num(s.attivi30), 'Attivi in 30 giorni', '🗓️')}${box(num(s.utenti), 'Account registrati', '👤')}${box(num(s.premium), 'Premium', '⭐')}</div>`}
    <div class="card"><h2>Persone al giorno</h2>${bars(G, 'n', (x) => `${day(x.day)}: ${x.n} persone (${x.tester} tester)`)}</div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2>Accessi giorno per giorno</h2><button class="grey" data-csv="1">Scarica CSV (Excel)</button></div>
      <p class="mut">${G.length ? `Dal ${lungo(G[0].day)} a oggi: ${G.length} giorni.${picco && picco.n ? ` Giorno con più persone: ${lungo(picco.day)} (${num(picco.n)}).` : ''}` : 'Ancora nessun accesso.'} Ogni persona conta una volta al giorno.</p>
      <div style="max-height:420px;overflow:auto"><table><tr><th>Giorno</th><th>Persone</th><th>di cui tester</th><th>Android</th><th>iPhone</th><th>Nuovi account</th><th>Scansioni</th></tr>${[...G].reverse().map((g) => `<tr><td>${lungo(g.day)}</td><td><b>${num(g.n)}</b></td><td>${num(g.tester)}</td><td>${num(g.android)}</td><td>${num(g.ios)}</td><td>${num(g.nuovi)}</td><td>${num(g.scansioni)}</td></tr>`).join('') || '<tr><td colspan="7">Nessun dato</td></tr>'}</table></div></div>
    <div class="card"><h2>Nuovi account al giorno</h2>${bars(G, 'nuovi', (x) => `${day(x.day)}: ${x.nuovi} nuovi`)}</div>
    <div class="card"><h2>Scansioni al giorno</h2>${bars(G, 'scansioni', (x) => `${day(x.day)}: ${x.scansioni} scansioni`)}</div>
    <div class="card"><h2>Telefoni (accessi nel periodo)</h2><div class="row" style="justify-content:space-between"><span>🤖 Android ${num(andr)}</span><span>🍏 iPhone ${num(ios)}</span></div>
      <div class="bar"><i style="width:${andr + ios ? andr / (andr + ios) * 100 : 0}%"></i></div><p class="mut">Di cui accessi di tester: ${num(tot('tester'))} su ${num(tot('n'))}</p></div>
    <div class="card"><h2>Versioni dell'app in uso (ultimi 7 giorni)</h2><table><tr><th>Versione</th><th>Persone</th></tr>${s.versioni.map((v) => `<tr><td>${esc(v.version || '?')}</td><td>${v.n}</td></tr>`).join('') || '<tr><td colspan="2">Nessun dato</td></tr>'}</table>
      <p class="mut">Per rendere obbligatorio l'aggiornamento vai in <a href="#" data-go="ann">Annunci e novità</a>.</p></div>
    <div class="card"><h2>Lingue (30 giorni)</h2>${s.lingue.map((l) => `<span class="pill">${esc(l.lang)}: ${l.n}</span>`).join(' ') || '<p class="mut">Nessun dato</p>'}</div>
    <div class="card"><h2>Prodotti più scansionati</h2><table><tr><th>Prodotto</th><th>Scansioni</th></tr>${s.top.map((p) => `<tr><td>${esc(p.name || p.ean)} <span class="mut">${esc(p.brand || '')}</span></td><td>${p.n}</td></tr>`).join('') || '<tr><td colspan="2">Nessun dato</td></tr>'}</table></div>
    <div class="card"><h2>Non trovati più cercati</h2><p class="mut">Prodotti scansionati ma assenti dal catalogo: aggiungili con un tocco (i dati arrivano da Open Food Facts, tu controlli e pubblichi).</p>
      <table><tr><th>EAN</th><th>Scansioni</th><th></th></tr>${s.non_trovati.map((p) => `<tr><td>${esc(p.ean)}</td><td>${p.n}</td><td><button data-add="${esc(p.ean)}">Aggiungi</button></td></tr>`).join('') || '<tr><td colspan="3">Nessuno 🎉</td></tr>'}</table></div>`;
  el.onclick = (e) => {
    const b = e.target.closest('button, a[data-go]'); if (!b) return;
    if (b.dataset.d) return T.stats(el, Number(b.dataset.d));
    if (b.dataset.csv) return download('accessi-celi.csv', csvOf(righe));
    if (b.dataset.add) { window.celi.prodEan = b.dataset.add; return go('prod'); }
    if (b.dataset.go) { e.preventDefault(); go(b.dataset.go); }
  };
};

// ---------------------------------------------------------------------------------------------
// P10 Esportazioni
// ---------------------------------------------------------------------------------------------
T.exp = async (el) => {
  el.innerHTML = `<div class="card"><h2>Esportazioni (CSV per Excel)</h2><p class="mut">Ogni esportazione viene registrata nel registro delle azioni. Tieni questi file al sicuro: contengono email.</p>
    <div class="row links">${[['utenti', '👤 Utenti'], ['tester', '🧪 Tester e codici'], ['codici', '🎟️ Codici'], ['prodotti', '🥫 Prodotti aggiunti'], ['accessi', '📈 Accessi giornalieri']]
      .map(([k, l]) => `<button class="grey" data-x="${k}">${l}</button>`).join('')}</div></div>`;
  el.onclick = async (e) => {
    const b = e.target.closest('button[data-x]'); if (!b) return;
    let rows;
    if (b.dataset.x === 'tester') {
      const [q, codes] = await Promise.all([rpc('admin_queues'), rpc('admin_tester_codes')]);
      rows = q.tester.map((t) => ({ nome: t.name, email: t.email, telefono: t.platform, modello: t.model, invitato: t.invited, codice: codes[t.email.toLowerCase()]?.code || '', usato: codes[t.email.toLowerCase()]?.used || false, data: t.created_at }));
    } else rows = await rpc('admin_export', { p_what: b.dataset.x });
    if (!rows?.length) return toast('Niente da esportare');
    download(`celi-${b.dataset.x}-${romeToday()}.csv`, csvOf(rows)); toast(`${rows.length} righe esportate`);
  };
};

// ---------------------------------------------------------------------------------------------
// P12 Stato dei servizi (+ limiti)
// ---------------------------------------------------------------------------------------------
T.srv = async (el) => {
  loading(el);
  const [s, lim] = await Promise.all([fnCall('admin-status', {}).catch(() => null), quiet('admin_limits', undefined, null)]);
  const sem = (ok, warn) => (ok ? '🟢' : warn ? '🟠' : '🔴');
  const MB = (b) => (b / 1048576).toFixed(0);
  const catDate = s?.catalogo?.date ? new Date(s.catalogo.date) : null;
  const catOld = catDate && Date.now() - catDate.getTime() > 9 * 864e5;
  el.innerHTML = `<div class="card"><h2>Stato dei servizi</h2>${!s ? '<p>🔴 Non riesco a contattare la funzione admin-status: è pubblicata?</p>' : `
    <table><tr><th></th><th>Servizio</th><th>Dettagli</th></tr>
    <tr><td>${sem(s.db.ok && s.db.ms < 1500, s.db.ok)}</td><td>Database Supabase</td><td>risponde in ${s.db.ms} ms</td></tr>
    <tr><td>${s.mail_oggi == null ? '⚪' : sem(s.mail_oggi < 80, s.mail_oggi < 100)}</td><td>Mail (Resend)</td><td>${s.mail_oggi == null ? 'conteggio non disponibile' : `${s.mail_oggi} inviate oggi su 100 gratuite`}</td></tr>
    <tr><td>${s.catalogo ? sem(!catOld, true) : '🔴'}</td><td>Catalogo offline</td><td>${s.catalogo ? `versione ${esc(s.catalogo.version)} del ${dt(s.catalogo.date)} · ${num(s.catalogo.count)} prodotti` : 'non trovato su GitHub'}</td></tr>
    <tr><td>${s.registro ? '🟢' : '🟠'}</td><td>Registro senza glutine</td><td>${s.registro ? 'aggiornato al ' + esc(s.registro) : 'data non disponibile'}</td></tr>
    ${lim ? `<tr><td>${sem(lim.db_bytes < 300 * 1048576, lim.db_bytes < 400 * 1048576)}</td><td>Spazio database</td><td>${MB(lim.db_bytes)} MB su 500</td></tr>
    <tr><td>${sem(lim.storage_bytes < 600 * 1048576, lim.storage_bytes < 800 * 1048576)}</td><td>Spazio foto</td><td>${MB(lim.storage_bytes)} MB su 1024</td></tr>` : ''}
    </table>`}</div>
    ${s?.cron?.length ? `<div class="card"><h2>Attività pianificate</h2><table><tr><th></th><th>Nome</th><th>Quando</th><th>Ultima esecuzione</th></tr>${s.cron.map((c) => `<tr><td>${c.status === 'succeeded' ? '🟢' : c.status ? '🔴' : '⚪'}</td>
      <td>${esc(c.jobname)}</td><td><code>${esc(c.schedule)}</code></td><td>${c.last_run ? dt(c.last_run) : 'mai'}${c.status && c.status !== 'succeeded' ? `<div class="mut">${esc(c.message || c.status)}</div>` : ''}</td></tr>`).join('')}</table></div>` : ''}
    <div class="card"><h2>Da controllare fuori dal pannello</h2><div class="row links">
      <a target="_blank" rel="noopener" href="https://supabase.com/dashboard/project/phwongvzznvsykgkfqym/functions">⚡ Funzioni Supabase</a>
      <a target="_blank" rel="noopener" href="https://supabase.com/dashboard/org/_/usage">📊 Traffico e chiamate</a>
      <a target="_blank" rel="noopener" href="https://github.com/MariSeest/celi-data/actions">⚙️ Catalogo settimanale</a>
      <a target="_blank" rel="noopener" href="https://github.com/MariSeest/celi-app/actions/workflows/backup-db.yml">💾 Backup</a></div></div>`;
};

// ---------------------------------------------------------------------------------------------
// P22 Console SQL
// ---------------------------------------------------------------------------------------------
const isDestructive = (q) => {
  const c = q.replace(/'(?:[^']|'')*'/g, ' ').replace(/"(?:[^"]|"")*"/g, ' x ').replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').toLowerCase();
  return /\b(drop|truncate|delete|execute|do)\b/.test(c) || c.split(';').some((st) => /\bupdate\b/.test(st) && !/\bwhere\b/.test(st));
};
function resultTables(r) {
  return r.results.map((x, i) => {
    const cols = x.rows.length ? Object.keys(x.rows[0]) : [];
    return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(x.command || 'Risultato')} ${r.results.length > 1 ? i + 1 : ''}</b><span class="mut">${num(x.count)} righe${x.truncated ? ' (mostrate 1000)' : ''}</span>
      ${x.rows.length ? `<button class="grey" data-csv="${i}">Scarica CSV</button>` : ''}</div>
      ${cols.length ? `<table style="margin-top:8px"><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${x.rows.map((row) => `<tr>${cols.map((c) => `<td>${esc(typeof row[c] === 'object' && row[c] !== null ? JSON.stringify(row[c]) : row[c])}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="mut">Eseguito.</p>'}</div>`;
  }).join('');
}
T.sql = async (el) => {
  loading(el);
  const [st, { data: saved }] = await Promise.all([rpc('admin_passphrase_status'), sb.from('admin_queries').select('*').order('name')]);
  el.innerHTML = `<div class="card"><h2>Console SQL</h2>
      <p class="mut"><b>Lettura</b>: le query non possono modificare niente (massimo 15 secondi). <b>Scrittura</b>: chiede di nuovo il codice a 6 cifre. <b>DROP, DELETE, TRUNCATE, UPDATE senza WHERE, DO/EXECUTE</b>: chiedono anche la password di sicurezza.</p>
      ${st.set ? (st.locked_until ? `<p class="pill warn">🔒 Comandi distruttivi bloccati fino alle ${dt(st.locked_until)}</p>` : '<span class="pill ok">🔐 Password di sicurezza impostata</span> <button class="grey" id="pp-change">Cambia</button>') : '<p class="pill warn">⚠️ Imposta la password di sicurezza per poter usare i comandi distruttivi</p>'}
      <div id="pp-box" class="${st.set ? 'hide' : ''}" style="margin-top:10px">
        ${st.set ? '<input type="password" id="pp-old" placeholder="Password attuale" autocomplete="off" style="margin-bottom:6px">' : ''}
        <input type="password" id="pp-new" placeholder="Nuova password (almeno 18 caratteri)" autocomplete="new-password" style="margin-bottom:6px">
        <input type="password" id="pp-new2" placeholder="Ripeti la nuova password" autocomplete="new-password" style="margin-bottom:6px">
        <p class="mut">Usa una frase lunga che ricordi, salvala nel password manager e non scriverla mai in chat o email.</p><button id="pp-save">Salva password di sicurezza</button></div></div>
    <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Query</h2>
        <div class="row"><select id="sq-saved" style="width:auto"><option value="">Le mie query…</option>${(saved || []).map((q) => `<option value="${q.id}">${esc(q.name)}</option>`).join('')}</select>
        <label class="grey" style="cursor:pointer"><input type="file" id="sq-file" accept=".sql,.txt" class="hide"><span class="pill">📂 Carica file .sql</span></label></div></div>
      <p><textarea id="sq" class="code" spellcheck="false" placeholder="select * from app_opens order by day desc limit 20;"></textarea></p>
      <div class="row"><label class="row" style="gap:6px"><input type="checkbox" id="sq-w" style="width:auto"> <b>Modalità scrittura</b></label>
        <span id="sq-totp-box" class="hide row"><input id="sq-totp" inputmode="numeric" maxlength="6" placeholder="Codice a 6 cifre" style="width:150px"></span>
        <span id="sq-pp-box" class="hide row"><input type="password" id="sq-pp" placeholder="Password di sicurezza" autocomplete="off" style="width:240px"></span>
        <button id="sq-run">Esegui</button><button class="grey" id="sq-save">Salva query</button><button class="grey hide" id="sq-del">Elimina query salvata</button></div>
      <p class="mut" id="sq-info"></p></div>
    <div id="sq-out"></div>`;
  let last = null, factorId = null;
  const upd = () => {
    const w = $('sq-w').checked, d = isDestructive($('sq').value);
    $('sq-totp-box').classList.toggle('hide', !w); $('sq-pp-box').classList.toggle('hide', !(w && d));
    $('sq').classList.toggle('danger', w);
    $('sq-info').textContent = d ? '⚠️ Comando distruttivo: serve la modalità scrittura e la password di sicurezza.' : w ? 'Modalità scrittura: la query può modificare il database.' : '';
  };
  $('sq').oninput = upd; $('sq-w').onchange = upd;
  $('sq-file').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 200000) return toast('File troppo grande'); $('sq').value = await f.text(); upd(); toast('File caricato: controllalo prima di eseguire'); };
  $('sq-saved').onchange = () => { const q = (saved || []).find((x) => String(x.id) === $('sq-saved').value); if (q) $('sq').value = q.sql; $('sq-del').classList.toggle('hide', !q); upd(); };
  $('sq-save').onclick = async () => { const name = prompt('Nome della query'); if (!name) return; await sb.from('admin_queries').insert({ name, sql: $('sq').value }); toast('Query salvata'); T.sql(el); };
  $('sq-del').onclick = async () => { if (!confirm('Eliminare la query salvata?')) return; await sb.from('admin_queries').delete().eq('id', $('sq-saved').value); T.sql(el); };
  if ($('pp-change')) $('pp-change').onclick = () => $('pp-box').classList.toggle('hide');
  $('pp-save').onclick = async () => {
    const n = $('pp-new').value; if (n.length < 18) return toast('Almeno 18 caratteri'); if (n !== $('pp-new2').value) return toast('Le due password non coincidono');
    try { await rpc('admin_set_passphrase', { p_old: $('pp-old')?.value || null, p_new: n }); toast('Password di sicurezza salvata'); T.sql(el); } catch { /* messaggio già mostrato */ }
  };
  $('sq-run').onclick = async () => {
    const query = $('sq').value.trim(); if (!query) return;
    const write = $('sq-w').checked, d = isDestructive(query);
    if (d && !write) return toast('Attiva la modalità scrittura');
    if (write) {
      const code = $('sq-totp').value.trim();
      if (!/^\d{6}$/.test(code)) return toast('Inserisci il codice a 6 cifre');
      if (!factorId) { const { data: f } = await sb.auth.mfa.listFactors(); factorId = (f?.totp || []).find((x) => x.status === 'verified')?.id; }
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
      if (error) return toast('Codice a 6 cifre non valido');
      if (d && !$('sq-pp').value) return toast('Inserisci la password di sicurezza');
      if (!confirm(`Stai per MODIFICARE il database${d ? ' con un comando DISTRUTTIVO' : ''}. Confermi?`)) return;
    }
    $('sq-run').disabled = true; $('sq-out').innerHTML = '<div class="card">Eseguo…</div>';
    const r = await fnCall('sql-console', { query, write, passphrase: write && d ? $('sq-pp').value : undefined }).catch(() => ({ error: 'rete', message: 'Funzione non raggiungibile' }));
    $('sq-run').disabled = false; $('sq-pp').value = ''; $('sq-totp').value = '';
    if (!r.ok) { $('sq-out').innerHTML = `<div class="card danger"><b>Errore</b><pre class="sqlout">${esc(r.message || r.error)}</pre></div>`; return; }
    last = r; $('sq-out').innerHTML = `<p class="mut">Eseguita in ${r.ms} ms</p>` + resultTables(r);
  };
  el.onclick = (e) => { const b = e.target.closest('button[data-csv]'); if (b && last) download(`celi-query-${romeToday()}.csv`, csvOf(last.results[b.dataset.csv].rows)); };
};

// ---------------------------------------------------------------------------------------------
// P9 Registro delle azioni
// ---------------------------------------------------------------------------------------------
T.log = async (el) => {
  loading(el);
  const list = await rpc('admin_log_list', { p_limit: 400 });
  el.innerHTML = `<div class="card"><h2>Registro delle azioni</h2><input id="lg-f" placeholder="Filtra (es. sql, codice, premium)"></div>
    <div class="card"><table id="lg-t"><tr><th>Quando</th><th>Azione</th><th>Dettagli</th></tr>${list.map((l) => `<tr><td>${dt(l.created_at)}</td><td><span class="pill ${/rifiutata|distruttiva|eliminato/.test(l.action) ? 'warn' : ''}">${esc(l.action)}</span></td>
      <td class="mut">${esc(JSON.stringify(l.details || {})).slice(0, 300)}</td></tr>`).join('') || '<tr><td colspan="3">Vuoto</td></tr>'}</table></div>`;
  $('lg-f').oninput = () => { const f = $('lg-f').value.toLowerCase(); $('lg-t').querySelectorAll('tr').forEach((tr, i) => { if (i) tr.classList.toggle('hide', !tr.textContent.toLowerCase().includes(f)); }); };
};

// ---------------------------------------------------------------------------------------------
// P11 Promemoria personali
// ---------------------------------------------------------------------------------------------
T.todo = async (el) => {
  loading(el);
  const { data: list } = await sb.from('admin_todos').select('*').order('done').order('due', { ascending: true, nullsFirst: false });
  const oggi = romeToday();
  el.innerHTML = `<div class="card"><h2>Promemoria</h2><div class="row"><input id="td-t" placeholder="Es. Rinnovare la firma di Martina" style="flex:1"><input type="date" id="td-d" style="width:auto"><button id="td-add">Aggiungi</button></div></div>
    <div class="card">${(list || []).map((t) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0">
      <label class="row" style="gap:8px;flex:1"><input type="checkbox" data-done="${t.id}" style="width:auto" ${t.done ? 'checked' : ''}><span style="${t.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(t.text)}</span></label>
      ${t.due ? `<span class="pill ${!t.done && t.due <= oggi ? 'warn' : ''}">${day(t.due)}</span>` : ''}<button class="grey" data-del="${t.id}">✕</button></div>`).join('') || '<p class="mut">Nessun promemoria</p>'}</div>`;
  const add = async () => { const text = $('td-t').value.trim(); if (!text) return; await sb.from('admin_todos').insert({ text, due: $('td-d').value || null }); T.todo(el); moreCounts(); };
  $('td-add').onclick = add; $('td-t').onkeydown = (e) => { if (e.key === 'Enter') add(); };
  el.onchange = async (e) => { const c = e.target.closest('[data-done]'); if (!c) return; await sb.from('admin_todos').update({ done: c.checked }).eq('id', c.dataset.done); T.todo(el); moreCounts(); };
  el.onclick = async (e) => { const b = e.target.closest('button[data-del]'); if (!b) return; await sb.from('admin_todos').delete().eq('id', b.dataset.del); T.todo(el); moreCounts(); };
};

// ---------------------------------------------------------------------------------------------
// P21 Checklist di pubblicazione
// ---------------------------------------------------------------------------------------------
const CHECK = [
  ['Test chiuso', [
    ['t12', 'Almeno 12 tester iscritti al test chiuso', 'https://play.google.com/console'],
    ['t14', '14 giorni consecutivi di test chiuso completati', null],
    ['tfb', 'Feedback dei tester raccolti e bug principali risolti', null]]],
  ['Scheda Google Play', [
    ['sch', 'Descrizione breve e completa, icona, grafica in primo piano', 'https://play.google.com/console'],
    ['scr', 'Screenshot del telefono (almeno 2) e del tablet se previsto', null],
    ['cat', 'Categoria, email di contatto e sito web', null]]],
  ['Norme e contenuti', [
    ['pri', 'Informativa privacy pubblicata su celiapp.it', 'https://celiapp.it/privacy.html'],
    ['del', 'Pagina di eliminazione dell\'account', 'https://celiapp.it/elimina-account.html'],
    ['ds', 'Sicurezza dei dati (Data Safety) compilata', null],
    ['rat', 'Classificazione dei contenuti', null],
    ['aud', 'Pubblico di destinazione (13+) e dichiarazione salute', null],
    ['ads', 'Dichiarazione annunci (nessun annuncio) e ID pubblicità', null]]],
  ['Tecnica', [
    ['aab', 'AAB di produzione con versione aggiornata', 'https://github.com/MariSeest/celi-app/actions'],
    ['bak', 'Backup automatico del database attivo', 'https://github.com/MariSeest/celi-app/actions/workflows/backup-db.yml'],
    ['crn', 'Attività pianificate verdi in "Stato dei servizi"', null]]],
  ['Apple (quando apri l\'account)', [
    ['apd', 'Account Apple Developer attivo', 'https://developer.apple.com/programs/'],
    ['asc', 'App creata su App Store Connect e TestFlight', 'https://appstoreconnect.apple.com/'],
    ['apr', 'Privacy "nutrition label" compilata', null]]],
];
T.check = async (el) => {
  loading(el);
  const { data: kv } = await sb.from('admin_kv').select('key,value').in('key', ['checklist', 'test_chiuso_inizio']);
  const done = kv?.find((x) => x.key === 'checklist')?.value || {};
  const inizio = kv?.find((x) => x.key === 'test_chiuso_inizio')?.value || '';
  const all = CHECK.flatMap(([, it]) => it), n = all.filter(([k]) => done[k]).length;
  const giorno = inizio ? Math.floor((Date.parse(romeToday()) - Date.parse(inizio)) / 864e5) + 1 : null;
  el.innerHTML = `<div class="card"><h2>Checklist di pubblicazione</h2><div class="row" style="justify-content:space-between"><span>${n} su ${all.length} completate</span><span class="mut">${Math.round(n / all.length * 100)}%</span></div>
      <div class="bar"><i style="width:${n / all.length * 100}%"></i></div>
      <div class="row" style="margin-top:12px"><label>Inizio del test chiuso <input type="date" id="ck-start" value="${esc(inizio)}" style="width:auto"></label>
      ${giorno ? `<span class="pill ${giorno >= 14 ? 'ok' : ''}">Giorno ${Math.min(giorno, 14)} di 14${giorno >= 14 ? ' ✓' : ` · fine il ${day(new Date(Date.parse(inizio) + 13 * 864e5))}`}</span>` : ''}</div></div>
    ${CHECK.map(([g, it]) => `<div class="card"><h2>${g}</h2>${it.map(([k, l, u]) => `<label class="row" style="gap:8px;padding:6px 0"><input type="checkbox" data-k="${k}" style="width:auto" ${done[k] ? 'checked' : ''}>
      <span style="flex:1;${done[k] ? 'text-decoration:line-through;opacity:.6' : ''}">${l}</span>${u ? `<a href="${u}" target="_blank" rel="noopener" class="pill">apri</a>` : ''}</label>`).join('')}</div>`).join('')}`;
  const save = (key, value) => sb.from('admin_kv').upsert({ key, value, updated_at: new Date().toISOString() });
  $('ck-start').onchange = async () => { await save('test_chiuso_inizio', $('ck-start').value || null); T.check(el); };
  el.onchange = async (e) => { const c = e.target.closest('[data-k]'); if (!c) return; done[c.dataset.k] = c.checked; await save('checklist', done); T.check(el); };
};

// ---------------------------------------------------------------------------------------------
// Email con l'indirizzo di Celì (le risposte arrivano alla tua Gmail)
// ---------------------------------------------------------------------------------------------
T.mail = async (el) => {
  loading(el);
  const [info, { data: storia }] = await Promise.all([fnCall('admin-mail', { action: 'info' }).catch(() => ({})), sb.from('admin_mails').select('*').order('created_at', { ascending: false }).limit(30)]);
  el.innerHTML = `<div class="card"><h2>Scrivi una mail</h2>
      <p class="mut">Parte da <b>${esc(info.from || 'indirizzo di Celì')}</b>. Le risposte arrivano a <b>${esc(info.reply_to || '—')}</b> (puoi cambiarlo qui sotto). Massimo 10 destinatari in A e Cc, fino a 50 in Ccn (nessuno vede gli indirizzi in Ccn). Con Resend gratuito hai 100 mail al giorno in tutto, e ogni destinatario conta come una mail.</p>
      <p><input id="ml-to" placeholder="A: email, separate da virgola"></p>
      <p><input id="ml-cc" placeholder="Cc (facoltativo)"></p>
      <p><input id="ml-bcc" placeholder="Ccn: indirizzi nascosti, separati da virgola (fino a 50)"></p>
      <p class="row" style="gap:8px;flex-wrap:wrap"><button class="grey" id="ml-bcc-t" type="button">Metti tutti i tester in Ccn</button><button class="grey" id="ml-bcc-x" type="button">Svuota Ccn</button><span class="mut" id="ml-bcc-n"></span></p>
      <p><input id="ml-rt" placeholder="Rispondi a" value="${esc(info.reply_to || '')}"></p>
      <p><input id="ml-sub" maxlength="200" placeholder="Oggetto"></p>
      <p><textarea id="ml-txt" style="min-height:240px" placeholder="Testo della mail (i link diventano cliccabili)"></textarea></p>
      <div class="row" style="flex-wrap:wrap;gap:10px">
        <label class="row" style="gap:6px">Mittente <select id="ml-from" style="width:auto">${Object.entries(info.nomi || { celi: 'Celì' }).map(([k, v]) => `<option value="${k}"${k === 'personale' ? ' selected' : ''}>${esc(v)}${info.address ? ' &lt;' + esc(info.address) + '&gt;' : ''}</option>`).join('')}</select></label>
        <label class="row" style="gap:6px"><input type="checkbox" id="ml-sign" style="width:auto" checked> La mia firma con il logo</label>
        <button class="green" id="ml-send">Invia</button></div></div>
    <div class="card"><h2>Anteprima</h2><p class="mut">Così la vede chi la riceve.</p>
      <div style="border:1px solid var(--line,#ddd);border-radius:12px;padding:10px 14px;margin-bottom:8px;font-size:14px"><div><b id="pv-from"></b></div><div class="mut" id="pv-to"></div><div style="font-weight:700;margin-top:4px" id="pv-sub"></div></div>
      <iframe id="ml-prev" sandbox="" title="Anteprima della mail" style="width:100%;min-height:340px;border:1px solid var(--line,#ddd);border-radius:12px;background:#fff"></iframe></div>
    <div class="card"><h2>Inviate</h2><table><tr><th>Quando</th><th>A</th><th>Oggetto</th><th></th></tr>${(storia || []).map((m, i) => `<tr><td>${dt(m.created_at)}</td><td>${esc(m.to_list)}${m.cc_list ? `<div class="mut">cc ${esc(m.cc_list)}</div>` : ''}</td><td>${esc(m.subject)}</td>
      <td><button class="grey" data-re="${i}">Riusa</button></td></tr>`).join('') || '<tr><td colspan="4">Nessuna mail inviata</td></tr>'}</table></div>`;
  // Anteprima: stesso HTML che costruisce il server (testo semplice, link cliccabili, firma)
  const pv = () => {
    const txt = $('ml-txt').value, nome = (info.nomi || {})[$('ml-from').value] || 'Celì';
    const body = esc(txt || 'Scrivi il testo qui sopra…').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>');
    $('ml-prev').srcdoc = `<!doctype html><meta charset="utf-8"><body style="margin:14px"><div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:15px;line-height:1.55;color:#141414">${body}</div>${$('ml-sign').checked ? (info.firma_html || '') : ''}</body>`;
    $('pv-from').textContent = `${nome}${info.address ? ' <' + info.address + '>' : ''}`;
    $('pv-to').textContent = 'A: ' + ($('ml-to').value || '(tu stessa)') + ($('ml-cc').value ? ' · Cc: ' + $('ml-cc').value : '') + ($('ml-bcc').value.trim() ? ` · Ccn: ${$('ml-bcc').value.split(/[,;\s]+/).filter(Boolean).length} nascosti` : '');
    $('pv-sub').textContent = $('ml-sub').value || '(senza oggetto)';
  };
  ['ml-txt', 'ml-to', 'ml-cc', 'ml-bcc', 'ml-sub'].forEach((id) => $(id).addEventListener('input', pv));
  ['ml-from', 'ml-sign'].forEach((id) => $(id).addEventListener('change', pv));
  pv();
  // Tutti i tester in Ccn: gli indirizzi restano nascosti ai destinatari (massimo 50 per mail)
  $('ml-bcc-t').onclick = async () => {
    const b = $('ml-bcc-t'); b.disabled = true;
    try {
      const q = await rpc('admin_queues');
      const tutti = [...new Set((q.tester || []).map((t) => String(t.email || '').trim().toLowerCase()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)))];
      const { data: bl } = await sb.from('email_non_contattare').select('email');
      const bloccate = new Set((bl || []).map((r) => String(r.email).toLowerCase()));
      const lista = tutti.filter((x) => !bloccate.has(x)).slice(0, 50);
      const gia = $('ml-bcc').value.split(/[,;\s]+/).filter(Boolean).map((x) => x.toLowerCase());
      $('ml-bcc').value = [...new Set([...gia, ...lista])].slice(0, 50).join(', ');
      $('ml-bcc-n').textContent = tutti.length > 50 ? `Ne ho messi 50 su ${tutti.length}: manda una seconda mail per gli altri ${tutti.length - 50}.` : `${lista.length} tester in Ccn, nascosti ai destinatari.`;
      pv();
    } catch { toast('Non riesco a leggere i tester'); }
    b.disabled = false;
  };
  $('ml-bcc-x').onclick = () => { $('ml-bcc').value = ''; $('ml-bcc-n').textContent = ''; pv(); };
  $('ml-send').onclick = async () => {
    const to = $('ml-to').value.trim(), subject = $('ml-sub').value.trim(), text = $('ml-txt').value.trim();
    let bcc = $('ml-bcc').value.trim();
    try {
      const { data: bl } = await sb.from('email_non_contattare').select('email');
      const bloccate = new Set((bl || []).map((r) => String(r.email).toLowerCase()));
      const prima = bcc;
      bcc = bcc.split(/[,;\s]+/).filter((x) => x && !bloccate.has(x.toLowerCase())).join(', ');
      if (bcc !== prima) { $('ml-bcc').value = bcc; toast('Tolti dal Ccn gli indirizzi che non vogliono più mail'); }
    } catch { /* se non legge l'elenco, invia comunque */ }
    if ((!to && !bcc) || !subject || !text) return toast('Servono destinatario (A o Ccn), oggetto e testo');
    if (!confirm(`Inviare la mail "${subject}" a: ${to || 'te stessa'}${$('ml-cc').value ? ' (cc ' + $('ml-cc').value + ')' : ''}${bcc ? ` e ${bcc.split(/[,;\s]+/).filter(Boolean).length} persone in Ccn` : ''}?`)) return;
    $('ml-send').disabled = true;
    const r = await fnCall('admin-mail', { to, cc: $('ml-cc').value.trim(), bcc, reply_to: $('ml-rt').value.trim(), subject, text, signature: $('ml-sign').checked, from_name: $('ml-from').value }).catch(() => ({ error: 'rete' }));
    if (r.ok) { toast('Mail inviata ✓'); T.mail(el); } else { toast(r.error || 'Invio non riuscito'); $('ml-send').disabled = false; }
  };
  el.onclick = (e) => {
    const b = e.target.closest('button[data-re]'); if (!b) return;
    const m = storia[b.dataset.re]; $('ml-to').value = m.to_list; $('ml-cc').value = m.cc_list || ''; $('ml-sub').value = m.subject; $('ml-txt').value = m.body || ''; pv();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
};

// ---------------------------------------------------------------------------------------------
// Sicurezza del sito: scansioni rilevate dal guardiano (Cloudflare Worker) e blocchi degli IP
// ---------------------------------------------------------------------------------------------
const secApi = async (azione, { metodo = 'GET', corpo, query = '' } = {}) => {   // chiamate al guardiano
  const { data } = await sb.auth.getSession();
  const r = await fetch(`/__celi/sicurezza/${azione}${query}`, {
    method: metodo, headers: { authorization: 'Bearer ' + (data.session?.access_token || ''), ...(corpo ? { 'content-type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (r.status === 404 && !(r.headers.get('content-type') || '').includes('json')) throw new Error('assente');
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'errore ' + r.status);
  return j;
};
const secPill = (s) => !s ? '<span class="pill">libero</span>'
  : s.tipo === 'malevolo' ? '<span class="pill" style="background:#d7263d;color:#fff">malevolo · bloccato</span>'
  : s.tipo === 'consentito' ? '<span class="pill ok">consentito sempre</span>'
  : s.fino > Date.now() ? `<span class="pill warn">bloccato fino alle ${new Date(s.fino).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</span>` : '<span class="pill">libero</span>';
const quando = (ts) => ts ? new Date(ts).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

// Statistiche dell'honeypot: barre orizzontali semplici, nessuna libreria
const hpBarre = (righe, etichetta, max = Math.max(1, ...righe.map((r) => r.n))) => righe.length
  ? righe.map((r) => `<div style="margin:8px 0"><div class="row" style="justify-content:space-between;gap:10px"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${etichetta(r)}</span>
      <span class="mut" style="white-space:nowrap"><b style="color:var(--ink)">${r.n}</b> · ${r.ip} IP</span></div><div class="bar"><i style="width:${r.n / max * 100}%;background:var(--red)"></i></div></div>`).join('')
  : '<p class="mut">Niente nel periodo.</p>';
function secHoneypot(hp) {
  const t = hp.tot || {}, ip = hp.ip || {};
  if (!t.n) return `<h2>Honeypot</h2><p class="mut">Nessuno è atterrato sull'esca negli ultimi ${hp.giorni === 1 ? 'giorno' : hp.giorni + ' giorni'}.</p>`;
  // un giorno per colonna, anche quelli senza visite
  const mappa = Object.fromEntries((hp.perGiorno || []).map((g) => [g.giorno, g]));
  const giorni = [];
  for (let i = hp.giorni - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); const k = d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); giorni.push({ k, d, g: mappa[k] || { n: 0, ip: 0 } }); }
  const max = Math.max(1, ...giorni.map((x) => x.g.n));
  const colonne = hp.giorni > 1 ? `<div style="display:flex;align-items:flex-end;gap:3px;height:90px;margin:14px 0 4px" role="img" aria-label="Visite al giorno">${giorni.map((x) =>
      `<div title="${x.d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}: ${x.g.n} visite da ${x.g.ip} IP" style="flex:1;min-width:2px;border-radius:4px 4px 0 0;background:${x.g.n ? 'var(--red)' : 'var(--chip)'};height:${x.g.n ? Math.max(6, x.g.n / max * 100) : 3}%"></div>`).join('')}</div>
    <div class="row mut" style="justify-content:space-between;font-size:12px"><span>${giorni[0].d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}</span><span>oggi</span></div>` : '';
  const testa = (x) => `<code>${esc(x.ip)}</code> ${esc(x.paese || '')}`;
  return `<h2>Honeypot</h2>
    <p class="mut">L'esca è <code>/area-riservata/</code> (indicata come vietata in robots.txt, quindi la apre solo chi legge robots.txt per curiosare) più i finti pannelli <code>/wp-admin</code>, <code>/admin</code>, <code>/phpmyadmin</code>… Chi ci arriva vede la pagina del miele e la visita conta come evento sospetto. I motori di ricerca noti non vengono contati.</p>
    <div class="row" style="flex-wrap:wrap;gap:10px;margin:10px 0">
      <span class="pill">Visite: <b>${t.n}</b></span><span class="pill">IP diversi: <b>${t.ip}</b></span>
      <span class="pill">Tornati più volte: <b>${ip.ripetuti || 0}</b></span>
      <span class="pill warn">Poi bloccati: <b>${ip.bloccatiPoi || 0}</b></span>
      <span class="pill" style="background:#d7263d;color:#fff">Malevoli: <b>${ip.malevoli || 0}</b></span>
      <span class="pill ok">Solo l'esca, nient'altro: <b>${ip.soloMiele || 0}</b></span></div>
    ${colonne}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px 28px;margin-top:14px">
      <div><h3 style="margin:0 0 4px">Dove sono atterrati</h3>${hpBarre(hp.percorsi || [], (r) => `<code>${esc(r.p || '/')}</code>`)}</div>
      <div><h3 style="margin:0 0 4px">Con cosa</h3>${hpBarre(hp.strumenti || [], (r) => esc(r.s))}</div>
      <div><h3 style="margin:0 0 4px">Da dove</h3>${hpBarre(hp.paesi || [], (r) => esc(r.paese))}</div>
      <div><h3 style="margin:0 0 4px">Reti</h3>${hpBarre(hp.reti || [], (r) => esc(r.asn))}</div>
    </div>
    <h3 style="margin:18px 0 6px">IP più assidui</h3>
    <table><tr><th>IP</th><th>Visite</th><th>Altro di sospetto</th><th>Ultima</th><th>Stato</th><th></th></tr>
      ${(ip.top || []).map((x) => `<tr><td style="white-space:nowrap">${testa({ ip: x.ip })}</td><td>${x.n}${x.blocchi ? `<div class="mut">${x.blocchi} blocchi</div>` : ''}</td>
        <td>${x.altri ? `${x.altri} eventi` : '<span class="mut">no</span>'}</td><td>${quando(x.ultimo)}</td><td>${secPill(x.stato)}</td>
        <td style="white-space:nowrap">${x.stato?.tipo !== 'malevolo' ? `<button class="red" data-sa="malevolo" data-ip="${esc(x.ip)}">Malevolo</button>` : `<button class="green" data-sa="sblocca" data-ip="${esc(x.ip)}">Sblocca</button>`}</td></tr>`).join('')}</table>
    <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Ultime ${(hp.ultime || []).length} visite</summary>
      <table style="font-size:13px;margin-top:8px"><tr><th>Quando</th><th>IP</th><th>Percorso</th><th>Browser / strumento</th></tr>
      ${(hp.ultime || []).map((v) => `<tr><td style="white-space:nowrap">${quando(v.ts)}</td><td style="white-space:nowrap">${testa(v)}<div class="mut">${esc(v.asn || '')}</div></td><td><code>${esc(v.percorso)}</code></td><td class="mut" style="max-width:320px;word-break:break-all">${esc(v.ua || '—')}</td></tr>`).join('')}</table></details>`;
}

T.sec = async (el, giorni = 7) => {
  loading(el);
  let d;
  try { d = await secApi('elenco', { query: `?giorni=${giorni}` }); }
  catch (e) {
    el.innerHTML = e.message === 'assente'
      ? `<div class="card"><h2>Sicurezza del sito</h2><p>Il guardiano del sito non è ancora attivo. Funziona quando celiapp.it passa da Cloudflare e il worker <b>celi-guardiano</b> è pubblicato: segui le istruzioni in <code>celi-data/cloudflare/LEGGIMI.md</code>.</p></div>`
      : `<div class="card"><h2>Sicurezza del sito</h2><p class="mut">Non riesco a leggere i dati: ${esc(e.message)}</p></div>`;
    return;
  }
  const ips = d.ips || [];
  const bloccati = ips.filter((x) => x.stato && (x.stato.tipo === 'malevolo' || (x.stato.tipo === 'blocco' && x.stato.fino > Date.now())));
  const malevoli = ips.filter((x) => x.stato?.tipo === 'malevolo');
  el.innerHTML = `<div class="card"><h2>Sicurezza del sito</h2>
      <p class="mut">Il guardiano blocca per 5 minuti chi fa scansioni insistenti (percorsi da attacco come <code>/.env</code> o <code>/wp-login.php</code>, strumenti di scansione, raffiche di richieste, molte pagine inesistenti) e gli mostra la pagina "Attività sospetta". Gli IP che segni come <b>malevoli</b> restano bloccati finché non li sblocchi. Gli eventi si cancellano da soli dopo 30 giorni.</p>
      <div class="row" style="flex-wrap:wrap;gap:10px;margin:10px 0">
        <span class="pill">Ultime 24 ore: <b>${d.oggi?.n || 0}</b> eventi da <b>${d.oggi?.ip || 0}</b> IP</span>
        <span class="pill warn">Bloccati ora: <b>${bloccati.length}</b></span>
        <span class="pill" style="background:#d7263d;color:#fff">Malevoli: <b>${malevoli.length}</b></span>
      </div>
      <p>Il tuo IP adesso: <code>${esc(d.tuo_ip)}</code> <button class="grey" data-sa="consenti" data-ip="${esc(d.tuo_ip)}">Consenti sempre il mio IP</button></p>
      <div class="row" style="flex-wrap:wrap;gap:8px"><input id="sec-ip" placeholder="IP da bloccare o sbloccare" style="max-width:260px">
        <button class="red" id="sec-mal">Segna malevolo</button><button class="grey" id="sec-blk">Blocca 1 ora</button><button class="green" id="sec-sbl">Sblocca</button>
        <select id="sec-gg" style="width:auto;margin-left:auto">${[1, 7, 30].map((g) => `<option value="${g}"${g === giorni ? ' selected' : ''}>ultimi ${g === 1 ? '1 giorno' : g + ' giorni'}</option>`).join('')}</select></div></div>
    <div class="card" id="sec-hp"><h2>Honeypot</h2><p class="mut">Carico le visite all'esca…</p></div>
    <div class="card" id="sec-tg"><h2>Avvisi su Telegram</h2><p class="mut">Controllo il collegamento…</p></div>
    <div class="card"><h2>IP con attività sospetta (${ips.length})</h2>
      ${ips.length ? `<table><tr><th>IP</th><th>Da dove</th><th>Eventi</th><th>Motivi</th><th>Ultimo</th><th>Stato</th><th></th></tr>
      ${ips.map((x) => `<tr><td style="white-space:nowrap"><code>${esc(x.ip)}</code></td><td>${esc(x.paese || '')}<div class="mut">${esc(x.asn || '')}</div></td><td>${x.eventi || 0}${x.blocchi ? `<div class="mut">${x.blocchi} blocchi</div>` : ''}</td>
        <td class="mut" style="max-width:260px">${esc((x.motivi || '').split(',').filter((m) => !m.startsWith('pannello')).join(', '))}</td><td>${quando(x.ultimo)}</td><td>${secPill(x.stato)}</td>
        <td style="white-space:nowrap"><button class="grey" data-sd="${esc(x.ip)}">Dettagli</button>
          ${x.stato ? `<button class="green" data-sa="sblocca" data-ip="${esc(x.ip)}">${x.stato.tipo === 'consentito' ? 'Togli' : 'Sblocca'}</button>` : ''}
          ${x.stato?.tipo !== 'malevolo' ? `<button class="red" data-sa="malevolo" data-ip="${esc(x.ip)}">Malevolo</button>` : ''}
          ${!x.stato ? `<button class="grey" data-sa="consenti" data-ip="${esc(x.ip)}">Consenti</button>` : ''}</td></tr>
        <tr class="hide" id="sd-${esc(x.ip).replace(/[^0-9a-z]/gi, '_')}"><td colspan="7"></td></tr>`).join('')}</table>`
      : '<p class="mut">Nessuna attività sospetta nel periodo scelto. 🎉</p>'}</div>`;
  const agisci = async (azione, ip, extra = {}) => {
    if (!ip) return toast('Scrivi un IP');
    const testi = { malevolo: `Segnare ${ip} come malevolo? Resterà bloccato finché non lo sblocchi.`, sblocca: `Sbloccare ${ip}?`, consenti: `Consentire sempre ${ip}? Non verrà mai bloccato, neanche se fa scansioni.`, blocca: `Bloccare ${ip} per 1 ora?` };
    if (!confirm(testi[azione])) return;
    try { await secApi(azione, { metodo: 'POST', corpo: { ip, ...extra } }); toast('Fatto ✓'); T.sec(el, giorni); } catch (e) { toast(e.message); }
  };
  // Honeypot: chi atterra sull'esca (/area-riservata/ in robots.txt e i finti pannelli /wp-admin, /admin, /phpmyadmin…)
  secApi('honeypot', { query: `?giorni=${giorni}` }).then((hp) => { $('sec-hp').innerHTML = secHoneypot(hp); })
    .catch((e) => { $('sec-hp').innerHTML = `<h2>Honeypot</h2><p class="mut">${e.message === 'azione sconosciuta' ? 'Pubblica la nuova versione del guardiano (<code>npx wrangler deploy</code> nella cartella cloudflare) per vedere queste statistiche.' : 'Non disponibile: ' + esc(e.message)}</p>`; });
  // Telegram: stato del collegamento, pulsanti collega e prova
  secApi('telegram').then((tgs) => {
    $('sec-tg').innerHTML = `<h2>Avvisi su Telegram</h2>
      <p>${tgs.configurato ? (tgs.webhook ? '🟢 Collegato: ricevi avvisi in tempo reale, il riepilogo del mattino e puoi sbloccare o bloccare dai pulsanti dei messaggi.' : '🟠 Bot configurato ma non ancora collegato: premi "Collega Telegram".') : '⚪ Non configurato: servono i segreti <code>TELEGRAM_TOKEN</code> e <code>TELEGRAM_CHAT</code> del worker.'}</p>
      ${tgs.errore ? `<p class="mut">Ultimo errore di Telegram: ${esc(tgs.errore)}</p>` : ''}
      <div class="row" style="gap:8px">${tgs.configurato ? '<button id="tg-col">Collega Telegram</button><button class="grey" id="tg-prova">Messaggio di prova</button>' : ''}</div>`;
    const c = $('tg-col'), pr = $('tg-prova');
    if (c) c.onclick = async () => { try { const r = await secApi('telegram-collega', { metodo: 'POST', corpo: {} }); toast(r.ok ? 'Telegram collegato ✓' : 'Non riuscito: ' + (r.dettaglio || '')); T.sec(el, giorni); } catch (e) { toast(e.message); } };
    if (pr) pr.onclick = async () => { try { const r = await secApi('telegram-prova', { metodo: 'POST', corpo: {} }); toast(r.ok ? 'Inviato ✓' : 'Non inviato'); } catch (e) { toast(e.message); } };
  }).catch(() => { $('sec-tg').innerHTML = '<h2>Avvisi su Telegram</h2><p class="mut">Stato non disponibile.</p>'; });
  $('sec-mal').onclick = () => agisci('malevolo', $('sec-ip').value.trim(), { nota: 'segnato a mano' });
  $('sec-blk').onclick = () => agisci('blocca', $('sec-ip').value.trim(), { minuti: 60 });
  $('sec-sbl').onclick = () => agisci('sblocca', $('sec-ip').value.trim());
  $('sec-gg').onchange = () => T.sec(el, Number($('sec-gg').value));
  el.onclick = async (e) => {
    const a = e.target.closest('button[data-sa]');
    if (a) return agisci(a.dataset.sa, a.dataset.ip, a.dataset.sa === 'malevolo' ? { nota: 'scansione malevola' } : {});
    const b = e.target.closest('button[data-sd]'); if (!b) return;
    const riga = $('sd-' + b.dataset.sd.replace(/[^0-9a-z]/gi, '_'));
    if (!riga.classList.contains('hide')) { riga.classList.add('hide'); return; }
    riga.classList.remove('hide'); riga.firstElementChild.innerHTML = '<span class="mut">Carico…</span>';
    try {
      const det = await secApi('dettaglio', { query: '?ip=' + encodeURIComponent(b.dataset.sd) });
      riga.firstElementChild.innerHTML = `<table style="font-size:13px"><tr><th>Quando</th><th>Motivo</th><th>Richiesta</th><th>Browser / strumento</th></tr>${det.eventi.map((v) => `<tr><td>${quando(v.ts)}</td><td>${esc(v.motivo)}</td><td><code>${esc(v.metodo)} ${esc(v.percorso)}</code></td><td class="mut" style="max-width:320px;word-break:break-all">${esc(v.ua)}</td></tr>`).join('')}</table>`;
    } catch (err) { riga.firstElementChild.innerHTML = `<span class="mut">${esc(err.message)}</span>`; }
  };
};

// ---------------------------------------------------------------------------------------------
// Conformità: documenti (archivio privato "documenti") e registri ISO 27001 / NIS2
// ---------------------------------------------------------------------------------------------
const gg = (d) => (d ? new Date(d).toLocaleDateString('it-IT') : '—');
const scaduto = (d, giorni = 0) => d && new Date(d) <= new Date(Date.now() + giorni * 864e5);

T.doc = async (el) => {
  loading(el);
  const { data: docs, error } = await sb.from('isms_documenti').select('*').order('codice');
  if (error) { el.innerHTML = `<div class="card"><h2>Documenti</h2><p class="mut">Manca la tabella: esegui <code>supabase/conformita.sql</code> nel SQL Editor. (${esc(error.message)})</p></div>`; return; }
  const gruppi = [['GDPR', 'Privacy (GDPR)'], ['ISO', 'Sistema di gestione ISO/IEC 27001'], ['NIS2', 'NIS2 (D.Lgs. 138/2024)'], ['', 'Altri documenti']];
  const di = (c) => gruppi.find(([k]) => k && c.startsWith(k + '-'))?.[0] || '';
  const mancano = docs.filter((d) => !d.caricato_il).length;
  el.innerHTML = `<div class="card"><h2>Documenti</h2>
      <p class="mut">Archivio privato: solo tu, con la verifica in due passaggi. ${docs.length} documenti, ${mancano ? `<b>${mancano} da caricare</b>` : 'tutti caricati ✓'}. I PDF si chiamano con il loro codice (per esempio <code>ISO-05.pdf</code>): puoi caricarli tutti insieme.</p>
      <div class="row" style="flex-wrap:wrap;gap:8px"><label class="pill" style="cursor:pointer">📤 Carica PDF (anche più di uno)<input type="file" id="doc-up" accept="application/pdf" multiple style="display:none"></label>
        <button class="grey" id="doc-new">Nuovo documento</button></div><p id="doc-msg" class="mut"></p></div>
    ${gruppi.map(([k, nome]) => { const l = docs.filter((d) => di(d.codice) === k); return l.length ? `<div class="card"><h2>${nome}</h2><table><tr><th>Codice</th><th>Titolo</th><th>Versione</th><th>Riesame</th><th></th></tr>
      ${l.map((d) => `<tr><td><b>${esc(d.codice)}</b></td><td>${esc(d.titolo)}<div class="mut">${esc(d.norma || '')}</div></td><td>${esc(d.versione)}<div class="mut">${gg(d.approvato)}</div></td>
        <td>${scaduto(d.prossimo_riesame) ? `<span class="pill" style="background:#d7263d;color:#fff">${gg(d.prossimo_riesame)}</span>` : scaduto(d.prossimo_riesame, 30) ? `<span class="pill warn">${gg(d.prossimo_riesame)}</span>` : gg(d.prossimo_riesame)}</td>
        <td style="white-space:nowrap">${d.caricato_il ? `<button data-apri="${esc(d.codice)}">Apri</button>` : '<span class="pill warn">da caricare</span>'}
          <label class="pill" style="cursor:pointer">${d.caricato_il ? 'Sostituisci' : 'Carica'}<input type="file" accept="application/pdf" data-uno="${esc(d.codice)}" style="display:none"></label>
          <button class="grey" data-riesame="${esc(d.codice)}">Riesaminato</button></td></tr>`).join('')}</table></div>` : ''; }).join('')}`;
  const carica = async (codice, file) => {
    if (file.type !== 'application/pdf') throw new Error(`${file.name}: non è un PDF`);
    if (file.size > 10 * 1048576) throw new Error(`${file.name}: oltre 10 MB`);
    const { error: e1 } = await sb.storage.from('documenti').upload(`${codice}.pdf`, file, { upsert: true, contentType: 'application/pdf' });
    if (e1) throw new Error(`${file.name}: ${e1.message}`);
    const { error: e2 } = await sb.from('isms_documenti').update({ caricato_il: new Date().toISOString(), file: `${codice}.pdf` }).eq('codice', codice);
    if (e2) throw new Error(e2.message);
  };
  $('doc-up').onchange = async (e) => {
    const files = [...e.target.files]; let ok = 0; const err = [];
    for (const f of files) {
      const codice = f.name.replace(/\.pdf$/i, '').toUpperCase();
      if (!docs.some((d) => d.codice === codice)) { err.push(`${f.name}: nessun documento con codice ${codice}`); continue; }
      $('doc-msg').textContent = `Carico ${f.name}…`;
      try { await carica(codice, f); ok++; } catch (x) { err.push(x.message); }
    }
    toast(`Caricati ${ok} di ${files.length}`); if (err.length) alert(err.join('\n'));
    T.doc(el);
  };
  $('doc-new').onclick = async () => {
    const codice = (prompt('Codice del documento (es. AUD-2027, VERB-RIESAME-2027):') || '').trim().toUpperCase();
    if (!/^[A-Z0-9-]{2,30}$/.test(codice)) return codice && toast('Codice non valido: lettere, numeri e trattini');
    const titolo = (prompt('Titolo:') || '').trim(); if (!titolo) return;
    const oggi = new Date(), anno = new Date(Date.now() + 365 * 864e5);
    const { error: e } = await sb.from('isms_documenti').insert({ codice, titolo, versione: '1.0', approvato: oggi.toISOString().slice(0, 10), prossimo_riesame: anno.toISOString().slice(0, 10) });
    if (e) return toast(e.message);
    T.doc(el);
  };
  el.onchange = async (e) => {
    const inp = e.target.closest('input[data-uno]'); if (!inp || !inp.files[0]) return;
    try { await carica(inp.dataset.uno, inp.files[0]); toast('Caricato ✓'); T.doc(el); } catch (x) { toast(x.message); }
  };
  el.onclick = async (e) => {
    const a = e.target.closest('button[data-apri]');
    if (a) {
      const w = window.open('about:blank', '_blank');
      const { data, error: er } = await sb.storage.from('documenti').createSignedUrl(`${a.dataset.apri}.pdf`, 300);
      if (er) { if (w) w.close(); return toast(er.message); }
      if (w) { w.opener = null; w.location = data.signedUrl; } else location.href = data.signedUrl;
      return;
    }
    const r = e.target.closest('button[data-riesame]'); if (!r) return;
    const d = docs.find((x) => x.codice === r.dataset.riesame);
    const v = prompt(`Nuova versione di ${d.codice} dopo il riesame (lascia uguale se non è cambiato):`, d.versione); if (v === null) return;
    const anno = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
    const { error: er } = await sb.from('isms_documenti').update({ versione: v.trim().slice(0, 10) || d.versione, approvato: new Date().toISOString().slice(0, 10), prossimo_riesame: anno }).eq('codice', d.codice);
    if (er) return toast(er.message);
    await sb.from('admin_log').insert({ action: 'documento_riesaminato', details: { codice: d.codice, versione: v } }).then(() => {}, () => {});
    toast('Riesame registrato ✓'); T.doc(el);
  };
};

const TIPI_ISMS = { rischio: 'Rischi', incidente: 'Incidenti e violazioni', non_conformita: 'Non conformità e azioni correttive', audit: 'Audit', riesame: 'Riesami della direzione', accessi: 'Riesame degli accessi', fornitori: 'Fornitori', formazione: 'Formazione', attivita: 'Attività pianificate' };
const STATI_ISMS = { aperto: 'Aperto', in_corso: 'In corso', chiuso: 'Chiuso' };
T.isms = async (el, filtro = 'tutti', anche = false) => {
  loading(el);
  let q = sb.from('isms_registro').select('*').order('scadenza', { ascending: true, nullsFirst: false }).limit(500);
  if (filtro !== 'tutti') q = q.eq('tipo', filtro);
  if (!anche) q = q.neq('stato', 'chiuso');
  const { data: voci, error } = await q;
  if (error) { el.innerHTML = `<div class="card"><h2>ISO 27001 e NIS2</h2><p class="mut">Manca la tabella: esegui <code>supabase/conformita.sql</code>. (${esc(error.message)})</p></div>`; return; }
  const inRitardo = voci.filter((v) => v.stato !== 'chiuso' && scaduto(v.scadenza)).length;
  el.innerHTML = `<div class="card"><h2>ISO/IEC 27001 e NIS2</h2>
      <p class="mut">Registri del sistema di gestione: rischi, incidenti e violazioni, non conformità, audit, riesami, accessi, fornitori, formazione e attività. Sono le registrazioni che un auditor chiede di vedere. I documenti sono nella sezione <a href="#" data-go="doc">Documenti</a>. NIS2: oggi Celì non è soggetta al D.Lgs. 138/2024 (NIS2-01) e applica le misure in modo volontario.</p>
      <div class="row" style="flex-wrap:wrap;gap:8px;margin:8px 0">${inRitardo ? `<span class="pill" style="background:#d7263d;color:#fff">In ritardo: ${inRitardo}</span>` : '<span class="pill ok">Nessuna scadenza superata</span>'}
        <select id="is-f" style="width:auto"><option value="tutti">Tutti i registri</option>${Object.entries(TIPI_ISMS).map(([k, v]) => `<option value="${k}"${k === filtro ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <label class="row" style="gap:6px"><input type="checkbox" id="is-c" style="width:auto"${anche ? ' checked' : ''}> mostra anche i chiusi</label>
        <button class="grey" id="is-csv">Esporta CSV per l'auditor</button></div></div>
    <div class="card"><h2>Nuova registrazione</h2>
      <div class="row" style="flex-wrap:wrap;gap:8px"><select id="is-t" style="width:auto">${Object.entries(TIPI_ISMS).map(([k, v]) => `<option value="${k}"${k === filtro ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <input id="is-ti" maxlength="200" placeholder="Titolo" style="flex:1;min-width:220px"><input id="is-l" maxlength="40" placeholder="Livello / gravità" style="max-width:160px"><input id="is-s" type="date" style="max-width:170px" title="Scadenza"></div>
      <p><textarea id="is-d" maxlength="4000" placeholder="Descrizione: cosa, perché, azioni, evidenze" style="min-height:80px"></textarea></p><button id="is-add">Aggiungi</button></div>
    <div class="card"><h2>${filtro === 'tutti' ? 'Registrazioni' : TIPI_ISMS[filtro]} (${voci.length})</h2>
      ${voci.length ? `<table><tr><th>Registro</th><th>Titolo</th><th>Livello</th><th>Scadenza</th><th>Stato</th></tr>${voci.map((v) => `<tr><td class="mut">${TIPI_ISMS[v.tipo]}</td>
        <td><b>${esc(v.titolo)}</b>${v.descrizione ? `<div class="mut" style="white-space:pre-wrap">${esc(v.descrizione)}</div>` : ''}<div class="mut">registrato il ${gg(v.created_at)}${v.chiuso_il ? ' · chiuso il ' + gg(v.chiuso_il) : ''}</div></td>
        <td>${esc(v.livello || '')}</td><td>${v.stato !== 'chiuso' && scaduto(v.scadenza) ? `<span class="pill" style="background:#d7263d;color:#fff">${gg(v.scadenza)}</span>` : gg(v.scadenza)}</td>
        <td><select data-stato="${v.id}" style="width:auto">${Object.entries(STATI_ISMS).map(([k, s]) => `<option value="${k}"${k === v.stato ? ' selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table>` : '<p class="mut">Niente da mostrare.</p>'}</div>`;
  $('is-f').onchange = () => T.isms(el, $('is-f').value, $('is-c').checked);
  $('is-c').onchange = () => T.isms(el, $('is-f').value, $('is-c').checked);
  $('is-add').onclick = async () => {
    const r = { tipo: $('is-t').value, titolo: $('is-ti').value.trim(), descrizione: $('is-d').value.trim() || null, livello: $('is-l').value.trim() || null, scadenza: $('is-s').value || null };
    if (r.titolo.length < 3) return toast('Scrivi un titolo');
    const { error: e } = await sb.from('isms_registro').insert(r); if (e) return toast(e.message);
    toast('Registrato ✓'); T.isms(el, filtro, anche);
  };
  $('is-csv').onclick = async () => {
    const { data: tutte } = await sb.from('isms_registro').select('*').order('created_at');
    const cel = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const csv = ['registro;titolo;descrizione;livello;stato;scadenza;registrato;chiuso'].concat((tutte || []).map((v) => [TIPI_ISMS[v.tipo], v.titolo, v.descrizione, v.livello, STATI_ISMS[v.stato], v.scadenza, v.created_at?.slice(0, 10), v.chiuso_il].map(cel).join(';'))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = `registri-sgsi-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    await sb.from('admin_log').insert({ action: 'export_registri_sgsi', details: { righe: (tutte || []).length } }).then(() => {}, () => {});
  };
  el.onchange = async (e) => {
    const s = e.target.closest('select[data-stato]'); if (!s) return;
    const { error: er } = await sb.from('isms_registro').update({ stato: s.value, chiuso_il: s.value === 'chiuso' ? new Date().toISOString().slice(0, 10) : null }).eq('id', s.dataset.stato);
    toast(er ? er.message : 'Aggiornato ✓');
  };
  el.onclick = (e) => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); document.querySelector(`#tabs button[data-t="${g.dataset.go}"]`).click(); } };
};

// ---------------------------------------------------------------------------------------------
// P2 Dati e community: uso dell'app (contatori anonimi), prodotti non trovati, etichette poco chiare
// da mandare ai produttori, foto dei piatti da approvare, domande della community
// ---------------------------------------------------------------------------------------------
const MOTIVI = { tracce_vaghe: 'tracce poco chiare', allergeni_non_evidenziati: 'allergeni non evidenziati', scritte_piccole: 'scritte troppo piccole', senza_glutine_non_chiaro: 'non si capisce se è senza glutine', altro: 'altro' };
T.p2 = async (el) => {
  loading(el);
  const [uso, nt, et, piatti, dom, marche] = await Promise.all([
    quiet('admin_uso', { p_giorni: 30 }, []), quiet('admin_non_trovati', { p_giorni: 30 }, []), quiet('admin_etichette', undefined, []),
    fnCall('image-decide', { action: 'list_piatti' }).catch(() => []), quiet('domande_lista', { p_ean: null }, []),
    quiet('admin_ingredienti_per_marca', { p_max: 40 }, []),
  ]);
  // "Chiedi al produttore": domande arrivate dall'app (le scrivi tu all'azienda, poi inserisci la risposta)
  const prod = await quiet('admin_domande_produttore', { p_stato: null }, []);
  const altre = await quiet('admin_altre_segnalazioni', {}, []);   // nomi in classifica e foto dei piatti segnalati (norme_play.sql)
  const TIPI_P = { contaminazione: 'Rischio di contaminazione con il glutine', linea: 'Linea separata o stabilimento senza glutine', tracce: 'Significato dell\'avviso sulle tracce', ingrediente: 'Un ingrediente non chiaro', altro: 'Altra domanda' };
  const letteraProd = (d) => encodeURIComponent(`Gentile ${d.marca || 'produttore'},\n\nsono Maria Luisa Mele e sviluppo Celì, un'app gratuita per persone con celiachia, intolleranze e allergie (https://celiapp.it).\n\nAlcune persone che usano l'app ci chiedono informazioni sul vostro prodotto "${d.prodotto || ''}" (EAN ${d.ean}):\n\n${TIPI_P[d.tipo]}${d.testo ? `\nDettagli: "${d.testo}"` : ''}\n\nCi aiutereste con una risposta? Con il vostro permesso la mostreremo nell'app citando la fonte, sempre con l'invito a leggere l'etichetta.\n\nGrazie per l'attenzione,\nMaria Luisa Mele – Celì`);
  // Più cercati senza ingredienti (90 giorni), e la stessa classifica per marca: a chi scrivere per primo
  const cercati = await quiet('admin_cercati_senza_dati', { p_giorni: 90, p_max: 500 }, []);
  const perMarca = Object.values(cercati.filter((x) => x.marca).reduce((o, x) => {
    const k = x.marca.toLowerCase();
    o[k] = o[k] || { marca: x.marca, n: 0, ricerche: 0, prodotti: [] };
    o[k].n += 1; o[k].ricerche += x.ricerche; o[k].prodotti.push({ ean: x.ean, nome: x.nome, ricerche: x.ricerche });
    return o;
  }, {})).sort((a, b) => b.ricerche - a.ricerche).slice(0, 15);
  // Lettera ai produttori: chiede di pubblicare le schede su Open Food Facts (dati aperti) o di mandarcele con il permesso di usarle
  const letteraDati = (m) => encodeURIComponent(`Gentile ${m.marca},\n\nsono Maria Luisa Mele e sviluppo Celì, un'app gratuita per persone con celiachia, intolleranze e allergie (https://celiapp.it). L'app dice in un secondo se un prodotto è adatto leggendo gli ingredienti e le avvertenze sulle tracce.\n\nPer ${m.n} vostri prodotti non abbiamo ancora la lista degli ingredienti, quindi non possiamo indicarli come adatti alle persone che li cercano${m.ricerche ? `: negli ultimi mesi sono stati cercati ${m.ricerche} volte nell'app` : ''}. Vi allego l'elenco dei codici EAN.\n\nVi chiediamo, se possibile, una di queste due cose:\n1. pubblicare o aggiornare le schede dei prodotti su Open Food Facts (https://it.openfoodfacts.org), il database aperto da cui leggiamo i dati: è gratuito e serve anche ad altre app e ai ricercatori;\n2. oppure mandarci ingredienti e avvertenze, con il permesso di mostrarli nell'app citando la fonte.\n\nI dati restano sempre con l'avviso di controllare l'etichetta della confezione.\n\nGrazie per l'attenzione,\nMaria Luisa Mele – Celì`);
  const lettera = (m) => encodeURIComponent(`Gentile ${m.marca},\n\nvi scriviamo per conto delle persone che usano Celì, l'app per chi ha celiachia, intolleranze e allergie. Negli ultimi mesi ${m.n} persone hanno trovato poco chiara l'etichetta di ${m.prodotti} vostri prodotti:\n\n${m.voci.slice(0, 15).map((v) => `- ${v.prodotto || v.ean} (EAN ${v.ean}): ${MOTIVI[v.motivo] || v.motivo}${v.nota ? ` – "${v.nota}"` : ''}`).join('\n')}\n\nUn'indicazione più chiara di allergeni e possibili tracce aiuterebbe molte famiglie a scegliere i vostri prodotti con serenità.\n\nGrazie per l'attenzione,\nMaria Luisa Mele – Celì (celiapp.it)`);
  el.innerHTML = `
    <div class="card"><h2>Uso dell'app, ultimi 30 giorni</h2><p class="muted">Solo contatori per giorno: nessun utente, nessun dispositivo.</p>
      ${uso.length ? uso.map((u) => `<div class="row" style="justify-content:space-between"><span>${esc(u.evento.replace(/_/g, ' '))}</span><b>${num(u.n)}</b></div>`).join('') : '<p>Ancora nessun dato.</p>'}</div>
    <div class="card"><h2>Prodotti cercati e non trovati (30 giorni)</h2>
      ${nt.length ? `<p><button id="p2-csv">Scarica CSV</button></p>${nt.slice(0, 30).map((x) => `<div class="row" style="justify-content:space-between"><a href="https://it.openfoodfacts.org/prodotto/${esc(x.ean)}" target="_blank" rel="noopener">${esc(x.ean)}</a><span>${num(x.n)} ricerche · ultima ${day(x.ultimo)}</span></div>`).join('')}` : '<p>Nessuno.</p>'}</div>
    <div class="card"><h2>Più cercati senza ingredienti (90 giorni)</h2>
      <p class="muted">Solo conteggi anonimi delle scansioni: nessun utente. Prima la classifica per marca (a chi scrivere per primo), poi i singoli prodotti.</p>
      ${perMarca.length ? perMarca.map((m, i) => `<div class="row" style="justify-content:space-between;align-items:center;border-top:1px solid var(--line,#e6e6e6);padding:8px 0;gap:10px;flex-wrap:wrap">
        <span><b>${esc(m.marca)}</b> · ${num(m.ricerche)} ricerche su ${num(m.n)} prodotti senza ingredienti</span>
        <span class="row" style="gap:6px"><a style="display:inline-block;padding:8px 14px;border-radius:10px;background:var(--red);color:#fff;text-decoration:none;font-weight:600" href="mailto:?subject=${encodeURIComponent('Ingredienti dei vostri prodotti per chi ha celiachia e intolleranze')}&body=${letteraDati(m)}">Scrivi</a>
        <button class="grey" data-ean-cercati="${i}">EAN</button></span></div>`).join('') : '<p class="muted">Nessuna ricerca di prodotti senza ingredienti con marca nota. Se è la prima volta, esegui cercati_senza_dati.sql.</p>'}
      ${cercati.length ? `<details style="margin-top:10px"><summary>I ${Math.min(cercati.length, 40)} prodotti più cercati</summary>${cercati.slice(0, 40).map((x) => `<div class="row" style="justify-content:space-between;gap:10px"><span>${esc(x.nome || 'Senza nome')}${x.marca ? ` · ${esc(x.marca)}` : ''} <span class="muted">${esc(x.ean)}${x.nel_catalogo ? '' : ' · non nel catalogo'}</span></span><span>${num(x.ricerche)} ricerche · ultima ${day(x.ultima)}</span></div>`).join('')}<p><button id="p2-cercati-csv">Scarica CSV</button></p></details>` : ''}</div>
    <div class="card"><h2>Chiedi i dati ai produttori</h2>
      <p class="muted">Marche con più prodotti senza ingredienti, prima quelle senza glutine e senza lattosio. "Scrivi" apre l'email già pronta (aggiungi tu l'indirizzo del produttore), "EAN" scarica l'elenco da allegare.</p>
      ${marche.length ? marche.map((m, i) => `<div class="row" style="justify-content:space-between;align-items:center;border-top:1px solid var(--line,#e6e6e6);padding:8px 0;gap:10px;flex-wrap:wrap">
        <span><b>${esc(m.marca)}</b> · ${num(m.n)} prodotti senza ingredienti${m.sgsl ? ` (${num(m.sgsl)} senza glutine o lattosio)` : ''} · ${num(m.ricerche)} ricerche</span>
        <span class="row" style="gap:6px"><a style="display:inline-block;padding:8px 14px;border-radius:10px;background:var(--red);color:#fff;text-decoration:none;font-weight:600" href="mailto:?subject=${encodeURIComponent('Ingredienti dei vostri prodotti per chi ha celiachia e intolleranze')}&body=${letteraDati(m)}">Scrivi</a>
        <button class="grey" data-ean-marca="${i}">EAN</button></span></div>`).join('') : '<p class="muted">Nessuna marca con almeno 3 prodotti senza ingredienti. Se è la prima volta, esegui ingredienti_extra.sql.</p>'}</div>
    <div class="card"><h2>Etichette poco chiare, per marca</h2>
      ${et.length ? et.map((m) => `<div class="row" style="justify-content:space-between;align-items:center"><span><b>${esc(m.marca)}</b> · ${num(m.n)} segnalazioni su ${num(m.prodotti)} prodotti</span><a style="display:inline-block;padding:8px 14px;border-radius:10px;background:var(--red);color:#fff;text-decoration:none;font-weight:600" href="mailto:?subject=${encodeURIComponent('Etichette dei vostri prodotti: segnalazioni dalle persone celiache e allergiche')}&body=${lettera(m)}">Scrivi al produttore</a></div>`).join('') : '<p>Nessuna segnalazione.</p>'}</div>
    <div class="card"><h2>Foto dei piatti da approvare</h2>
      ${piatti?.length ? piatti.map((f) => `<div class="row" style="gap:12px;align-items:center">${f.preview ? `<img src="${esc(f.preview)}" alt="" style="width:110px;height:110px;object-fit:cover;border-radius:12px">` : ''}<span style="flex:1">${esc(f.locale || f.venue_key)}<br><span class="muted">${esc(f.piatto || '')}</span></span><button data-pz="${f.id}" data-a="approve_piatto">Approva</button><button data-pz="${f.id}" data-a="reject_piatto">Rifiuta</button></div>`).join('') : '<p>Nessuna foto in attesa.</p>'}</div>
    <div class="card"><h2>Chiedi alla community: ultime domande</h2>
      ${dom.length ? dom.slice(0, 20).map((d) => `<div style="border-top:1px solid var(--line,#e6e6e6);padding:8px 0"><b>${esc(d.prodotto || '')}</b> ${esc(d.testo)} <button data-nd="domanda" data-id="${d.id}">Nascondi</button>${d.risposte.map((r) => `<div class="muted" style="margin-left:16px">↳ ${esc(r.testo)} <button data-nd="risposta" data-id="${r.id}">Nascondi</button></div>`).join('')}</div>`).join('') : '<p>Nessuna domanda.</p>'}</div>
    <div class="card"><h2>Domande ai produttori</h2>
      <p class="muted">Arrivano dall'app ("Chiedi al produttore"). Scrivi all'azienda, segna "Inviata", poi inserisci la risposta: chi aveva chiesto riceve una notifica. "Pubblica" la mostra nella scheda del prodotto, dentro l'app.</p>
      ${prod?.length ? prod.map((d, i) => `<div style="border-top:1px solid var(--line,#e6e6e6);padding:10px 0;display:grid;gap:6px">
        <span><b>${esc(d.prodotto || 'Prodotto')}</b>${d.marca ? ` · ${esc(d.marca)}` : ''} <span class="muted">${esc(d.ean)} · ${day(d.created_at)} · ${esc(d.stato)}${d.richieste > 1 ? ` · chiesto da ${num(d.richieste)} persone` : ''}</span></span>
        <span>${esc(TIPI_P[d.tipo] || d.tipo)}${d.testo ? ` – <i>${esc(d.testo)}</i>` : ''}</span>
        <span class="row" style="gap:6px;flex-wrap:wrap"><a style="display:inline-block;padding:8px 14px;border-radius:10px;background:var(--red);color:#fff;text-decoration:none;font-weight:600" href="mailto:?subject=${encodeURIComponent('Domanda sul vostro prodotto da chi ha celiachia o allergie')}&body=${letteraProd(d)}">Scrivi</a>
          ${d.stato === 'aperta' ? `<button class="grey" data-dp="${i}" data-st="inviata">Segna inviata</button>` : ''}<button class="grey" data-dp="${i}" data-st="chiusa">Chiudi senza risposta</button></span>
        <textarea id="dp-r-${i}" rows="2" maxlength="2000" placeholder="Risposta del produttore (com'è arrivata, con la data)" style="width:100%"></textarea>
        <label class="row" style="gap:6px"><input type="checkbox" id="dp-p-${i}" checked> Pubblica nella scheda del prodotto</label>
        <span><button data-dp="${i}" data-st="risposta">Salva risposta e avvisa</button></span></div>`).join('') : '<p class="muted">Nessuna domanda aperta. Se è la prima volta, esegui funzioni_2.sql.</p>'}</div>
    <div class="card"><h2>Nomi e foto segnalati</h2>
      <p class="muted">Nomi della classifica "Caccia ai codici" e foto dei piatti segnalati dagli utenti. "Rimuovi" cancella il nome o toglie la foto.</p>
      ${altre?.length ? altre.map((a, i) => `<div class="row" style="justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--line,#e6e6e6);padding:8px 0;flex-wrap:wrap">
        <span><b>${a.tipo === 'nome' ? 'Nome' : 'Foto piatto'}</b>: ${esc(a.tipo === 'nome' ? a.rif : (a.piatto || '#' + a.rif))} <span class="muted">${num(a.quante)} segnalazioni · ${esc((a.motivi || []).join(', '))} · ${day(a.ultima)}</span></span>
        <span class="row" style="gap:6px"><button data-alt="${i}" data-rm="1">Rimuovi</button><button class="grey" data-alt="${i}" data-rm="0">Ignora</button></span></div>`).join('') : '<p class="muted">Nessuna segnalazione. Se è la prima volta, esegui norme_play.sql.</p>'}</div>`;
  el.onclick = async (e) => {
    const al = e.target.closest('button[data-alt]');
    if (al) { const a = altre[Number(al.dataset.alt)]; al.disabled = true; await rpc('admin_decidi_altro', { p_tipo: a.tipo, p_rif: a.rif, p_rimuovi: al.dataset.rm === '1' }); toast('Fatto'); return T.p2(el); }
    const dp = e.target.closest('button[data-dp]');
    if (dp) {
      const d = prod[Number(dp.dataset.dp)], st = dp.dataset.st;
      const risposta = st === 'risposta' ? ($('dp-r-' + dp.dataset.dp)?.value || '').trim() : null;
      if (st === 'risposta' && !risposta) return toast('Scrivi prima la risposta');
      dp.disabled = true;
      const r = await rpc('admin_rispondi_produttore', { p_id: d.id, p_stato: st, p_risposta: risposta, p_pubblica: st === 'risposta' ? !!$('dp-p-' + dp.dataset.dp)?.checked : false });
      if (st === 'risposta' && r?.user_ids?.length) await fnCall('admin-push', { action: 'send', audience: 'utente', user_ids: r.user_ids, title: 'Ha risposto il produttore', body: `${d.prodotto || 'Il prodotto'}: ${risposta}`.slice(0, 240) }).catch(() => {});
      toast(st === 'risposta' ? `Salvata${r?.user_ids?.length ? ` e ${r.user_ids.length} persone avvisate` : ''}` : 'Fatto'); return T.p2(el);
    }
    if (e.target.id === 'p2-csv') return download(`non-trovati-${romeToday()}.csv`, csvOf(nt));
    if (e.target.id === 'p2-cercati-csv') return download(`cercati-senza-ingredienti-${romeToday()}.csv`, csvOf(cercati));
    const ec = e.target.closest('button[data-ean-cercati]');
    if (ec) { const m = perMarca[Number(ec.dataset.eanCercati)]; return download(`ean-cercati-${m.marca.replace(/[^\w]+/g, '-').toLowerCase()}-${romeToday()}.csv`, csvOf(m.prodotti)); }
    const em = e.target.closest('button[data-ean-marca]');
    if (em) { const m = marche[Number(em.dataset.eanMarca)]; return download(`ean-${m.marca.replace(/[^\w]+/g, '-').toLowerCase()}-${romeToday()}.csv`, csvOf(m.prodotti)); }
    const pz = e.target.closest('button[data-pz]');
    if (pz) { pz.disabled = true; const r = await fnCall('image-decide', { action: pz.dataset.a, id: Number(pz.dataset.pz) }).catch(() => ({})); toast(r?.ok ? 'Fatto' : (r?.error || 'Errore')); return T.p2(el); }
    const nd = e.target.closest('button[data-nd]');
    if (nd) { nd.disabled = true; await rpc('admin_nascondi', { p_tipo: nd.dataset.nd, p_id: Number(nd.dataset.id) }); toast('Nascosto'); return T.p2(el); }
  };
  const b = $('b-p2'); if (b) b.textContent = piatti?.length || '';
};

// ---------------------------------------------------------------------------------------------
// Richiami inseriti a mano: per quelli pubblicati prima da catene, AIC o giornali che il Ministero non ha ancora messo sul portale.
// Si salvano come gli altri richiami: chi ha quel prodotto tra i salvati riceve subito la notifica,
// e l'app controlla la dispensa sul telefono. Quando il Ministero lo pubblica arriva anche quello ufficiale.
// ---------------------------------------------------------------------------------------------
T.ric = async (el) => {
  loading(el);
  const { data: lista } = await sb.from('recalls').select('id,brand,product,reason,lotti,scadenza,published_at,url,ean').eq('fonte', 'manuale').order('published_at', { ascending: false }).limit(50);
  const campo = (id, label, ph, extra = '') => `<label style="display:block;margin:10px 0 4px;font-weight:600">${label}</label><input id="${id}" placeholder="${ph}" ${extra}>`;
  el.innerHTML = `<div class="card"><h2>Aggiungi un richiamo a mano</h2>
      <p class="muted">Per i richiami annunciati da catene, AIC o giornali prima che compaiano sul portale del Ministero della Salute. Chi ha il prodotto tra i salvati riceve subito una notifica; la dispensa viene controllata sul telefono. Inserisci solo richiami ufficiali, con il link alla fonte.</p>
      ${campo('rc-b', 'Marchio', "Vita Good, IN's Mercato", 'maxlength="160"')}<p class="muted" style="margin:4px 0 0">Più marchi separati da virgola: il marchio sulla confezione e la catena che lo vende.</p>
      ${campo('rc-p', 'Prodotto', 'Gluten Free Protein Bar gusto Cioccolato 23% 55 g', 'maxlength="200"')}
      <div class="row" style="gap:12px;flex-wrap:wrap"><div style="flex:1;min-width:180px">${campo('rc-l', 'Lotto o lotti', '034386', 'maxlength="300"')}</div>
        <div style="flex:1;min-width:180px">${campo('rc-s', 'Scadenza o TMC', '21/08/2027', 'maxlength="120"')}</div>
        <div style="flex:1;min-width:140px">${campo('rc-f', 'Formato', '55 g', 'maxlength="80"')}</div></div>
      ${campo('rc-m', 'Motivo', 'Glutine oltre 20 mg/kg in prodotto etichettato senza glutine', 'maxlength="200"')}
      <div class="row" style="gap:12px;flex-wrap:wrap"><div style="flex:2;min-width:240px">${campo('rc-u', 'Link alla fonte', 'https://…', 'maxlength="500" inputmode="url"')}</div>
        <div style="flex:1;min-width:180px">${campo('rc-e', 'Codice EAN (se lo conosci)', '8001234567890', 'inputmode="numeric" maxlength="14"')}</div></div>
      <div class="row" style="gap:10px;margin-top:16px"><button id="rc-prova">Vedi a chi arriva</button><button class="red" id="rc-invia">Pubblica il richiamo e avvisa</button></div>
      <div id="rc-esito" style="margin-top:12px"></div></div>
    <div class="card"><h2>Richiami inseriti a mano</h2>
      ${lista?.length ? `<table><tr><th>Data</th><th>Prodotto</th><th>Lotti</th><th>Motivo</th><th></th></tr>${lista.map((r) => `<tr><td style="white-space:nowrap">${dt(r.published_at)}</td>
        <td><b>${esc(r.brand)}</b><div>${esc(r.product)}</div>${r.url.startsWith('https://') ? `<a href="${esc(r.url.replace(/#manuale$/, ''))}" target="_blank" rel="noopener">fonte</a>` : ''}</td>
        <td>${esc(r.lotti || '—')}${r.scadenza ? `<div class="muted">${esc(r.scadenza)}</div>` : ''}</td><td>${esc(r.reason)}</td>
        <td><button class="grey" data-rdel="${r.id}">Elimina</button></td></tr>`).join('')}</table>` : '<p class="muted">Nessuno per ora.</p>'}</div>`;
  const dati = () => ({ brand: $('rc-b').value, product: $('rc-p').value, lotti: $('rc-l').value, scadenza: $('rc-s').value, formato: $('rc-f').value, reason: $('rc-m').value, url: $('rc-u').value.trim(), ean: $('rc-e').value });
  const esito = (html) => { $('rc-esito').innerHTML = html; };
  $('rc-prova').onclick = async () => {
    const d = dati(); if (!d.brand.trim() || !d.product.trim()) return toast('Scrivi almeno marchio e prodotto');
    esito('<p class="muted">Cerco tra i prodotti salvati…</p>');
    const r = await fnCall('recall-manual', { action: 'anteprima', ...d }).catch(() => ({ error: 'rete' }));
    if (r.error) return esito(`<p style="color:var(--red)">${esc(r.error)}</p>`);
    esito(`<p><b>${num(r.persone)}</b> ${r.persone === 1 ? 'persona ha' : 'persone hanno'} un prodotto corrispondente tra i salvati.</p>
      ${r.prodotti.length ? `<ul>${r.prodotti.map((p) => `<li>${esc(p.brand || '')} · ${esc(p.name)} <span class="muted">${esc(p.ean)} · ${p.match}</span></li>`).join('')}</ul>` : ''}
      <p class="muted">Controlla che siano davvero lo stesso prodotto: se ce ne sono di diversi, rendi più preciso il nome o aggiungi l'EAN.</p>`);
  };
  $('rc-invia').onclick = async () => {
    const d = dati(); if (!d.brand.trim() || !d.product.trim() || !d.reason.trim()) return toast('Servono marchio, prodotto e motivo');
    if (!d.url) return toast('Aggiungi il link alla fonte ufficiale');
    if (!confirm(`Pubblicare il richiamo "${d.brand} · ${d.product}" e mandare la notifica a chi ha il prodotto?`)) return;
    $('rc-invia').disabled = true;
    const r = await fnCall('recall-manual', { action: 'crea', ...d }).catch(() => ({ error: 'rete' }));
    $('rc-invia').disabled = false;
    if (r.error) return esito(`<p style="color:var(--red)">${esc(r.error)}</p>`);
    toast(`Richiamo pubblicato: ${r.persone} persone avvisate, ${r.notifiche} notifiche inviate`); T.ric(el);
  };
  el.onclick = async (e) => {
    const b = e.target.closest('button[data-rdel]'); if (!b) return;
    if (!confirm('Eliminare questo richiamo? Sparisce anche dall\'app di chi era stato avvisato.')) return;
    const r = await fnCall('recall-manual', { action: 'elimina', id: Number(b.dataset.rdel) }).catch(() => ({ error: 'rete' }));
    toast(r.ok ? 'Eliminato' : 'Errore: ' + (r.error || '')); if (r.ok) T.ric(el);
  };
};

// ---------------------------------------------------------------------------------------------
// Aggiungi locali a mano: per esempio quelli che AIC annuncia come nuovi aderenti al network AFC.
// La posizione si trova con Nominatim (OpenStreetMap, gratuito: una ricerca alla volta) e si controlla sulla mappa
// prima di salvare. Ogni locale tiene il link alla fonte pubblica.
// ---------------------------------------------------------------------------------------------
const FONTE_AIC_MARCHE = 'https://www.instagram.com/aic_marche/';
// Annunci di AIC Marche (dicembre 2026): si tocca "Compila" e si controlla la posizione
const DA_AGGIUNGERE = [
  ['Zeneat', 'ristorante', 'Via Napoli 97/A, 63100 Ascoli Piceno'],
  ['ANburger', 'ristorante', 'Piazza del Plebiscito 59, 60121 Ancona'],
  ['Il Chiosco', 'bar', 'Piazza Cavour, 60121 Ancona'],
  ['Apnea Coffe & More', 'bar', 'Via del Campo Sportivo 3, 60019 Marzocca, Senigallia'],
  ['Ristorante Hotel La Ginestra', 'ristorante', 'Via Furlo 15, 61041 Acqualagna'],
  ['Ristorante Club Nautico Pesaro', 'ristorante', 'Strada tra i Due Porti 22, 61121 Pesaro'],
  ['Antichi Sapori', 'ristorante', 'Contrada Piane Chienti 37, Civitanova Marche'],
  ['Celiacool', 'locale', 'Via Trentino 95, 63821 Porto Sant\'Elpidio'],
  ['Pata-Truck', 'street food', 'Via del Commercio 5, Fermo'],
  ["Roby's pizzeria gelateria", 'pizzeria', 'Colli al Metauro'],
];
let ultimaRicerca = 0;
async function trovaPosizione(q) {
  // Nominatim chiede al massimo una richiesta al secondo
  const attesa = 1100 - (Date.now() - ultimaRicerca); if (attesa > 0) await new Promise((r) => setTimeout(r, attesa));
  ultimaRicerca = Date.now();
  const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=it&limit=5&accept-language=it&q=${encodeURIComponent(q)}`;
  const r = await fetch(u, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error('ricerca non riuscita (' + r.status + ')');
  return r.json();
}
T.lam = async (el) => {
  loading(el);
  const { data: miei } = await sb.from('venues').select('id,name,address,source,gf,lat,lng,fonte_url').in('source', ['AIC', 'utente']).order('id', { ascending: false }).limit(60);
  const giaNomi = new Set((miei || []).map((v) => v.name.toLowerCase()));
  el.innerHTML = `<div class="card"><h2>Aggiungi un locale</h2>
      <p class="muted">Scrivi nome e indirizzo, poi "Trova sulla mappa": scegli il risultato giusto (aprilo su OpenStreetMap per controllare) e salva. Il segno "Network AFC – AIC" va messo solo se AIC lo ha annunciato pubblicamente: metti il link alla fonte.</p>
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <input id="la-n" placeholder="Nome del locale" maxlength="120" style="flex:2;min-width:200px">
        <input id="la-t" placeholder="Tipo (ristorante, pizzeria, bar…)" maxlength="40" style="flex:1;min-width:160px"></div>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px">
        <input id="la-i" placeholder="Indirizzo, CAP e città" maxlength="200" style="flex:3;min-width:240px">
        <button id="la-cerca" type="button">Trova sulla mappa</button></div>
      <div id="la-ris" style="margin:10px 0"></div>
      <div class="row" style="gap:12px;flex-wrap:wrap;align-items:center">
        <label class="row" style="gap:6px"><input type="checkbox" id="la-afc" checked style="width:auto"> Network AFC – AIC</label>
        <select id="la-gf" style="width:auto"><option value="yes">Ha opzioni senza glutine</option><option value="only">100% senza glutine</option></select>
        <input id="la-f" placeholder="Link alla fonte (https://…)" value="${FONTE_AIC_MARCHE}" style="flex:1;min-width:240px"></div>
      <p class="muted" id="la-pos" style="margin:10px 0">Posizione: non ancora scelta</p>
      <button class="green" id="la-salva" type="button" disabled>Aggiungi alla mappa</button></div>
    <div class="card"><h2>Annunci da aggiungere</h2><p class="muted">Dagli annunci di AIC Marche. "Compila" riempie il modulo sopra e cerca la posizione.</p>
      ${DA_AGGIUNGERE.map(([n, t, i], k) => `<div class="row" style="justify-content:space-between;align-items:center;border-top:1px solid var(--line,#e6e6e6);padding:8px 0;gap:10px">
        <span><b>${esc(n)}</b> · ${esc(i)}</span>${giaNomi.has(n.toLowerCase()) ? '<span class="pill ok">già in mappa</span>' : `<button class="grey" data-comp="${k}" type="button">Compila</button>`}</div>`).join('')}</div>
    <div class="card"><h2>Locali aggiunti a mano</h2>
      ${miei?.length ? `<table><tr><th>Locale</th><th>Tipo</th><th>Posizione</th><th></th></tr>${miei.map((v) => `<tr><td><b>${esc(v.name)}</b><div class="muted">${esc(v.address || '')}</div>${v.fonte_url ? `<a href="${esc(v.fonte_url)}" target="_blank" rel="noopener">fonte</a>` : ''}</td>
        <td>${v.source === 'AIC' ? '<span class="pill ok">Network AFC</span>' : 'Segnalato'}${v.gf === 'only' ? '<div class="muted">100% senza glutine</div>' : ''}</td>
        <td><a href="https://www.openstreetmap.org/?mlat=${v.lat}&mlon=${v.lng}#map=18/${v.lat}/${v.lng}" target="_blank" rel="noopener">mappa</a></td>
        <td><button class="grey" data-togli="${v.id}" type="button">Togli</button></td></tr>`).join('')}</table>` : '<p class="muted">Nessuno per ora.</p>'}</div>`;
  let pos = null;
  const scegli = (p) => { pos = p; $('la-pos').innerHTML = p ? `Posizione: <b>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</b> · <a href="https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=18/${p.lat}/${p.lng}" target="_blank" rel="noopener">controlla sulla mappa</a>` : 'Posizione: non ancora scelta'; $('la-salva').disabled = !p; };
  const cerca = async () => {
    const n = $('la-n').value.trim(), i = $('la-i').value.trim(); if (!i) return toast('Scrivi l\'indirizzo');
    $('la-ris').innerHTML = '<p class="muted">Cerco…</p>'; scegli(null);
    try {
      // prima con il nome del locale (se è su OpenStreetMap è il più preciso), poi solo l'indirizzo, poi senza numero civico
      let ris = n ? await trovaPosizione(`${n}, ${i}`) : [];
      if (!ris.length) ris = await trovaPosizione(i);
      if (!ris.length) ris = await trovaPosizione(i.replace(/\s\d+[\w/-]*\s*,/, ','));
      if (!ris.length) { $('la-ris').innerHTML = '<p style="color:var(--red)">Nessun risultato: prova a scrivere l\'indirizzo in un altro modo (es. "Via Roma 1, Ancona").</p>'; return; }
      $('la-ris').innerHTML = ris.map((r, k) => `<label class="row" style="gap:8px;align-items:flex-start;padding:4px 0"><input type="radio" name="la-r" value="${k}" style="width:auto;margin-top:4px">
        <span>${esc(r.display_name)} <a href="https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=18/${r.lat}/${r.lon}" target="_blank" rel="noopener">mappa</a></span></label>`).join('');
      $('la-ris').onchange = (e) => { const r = ris[Number(e.target.value)]; scegli({ lat: Number(r.lat), lng: Number(r.lon) }); };
      if (ris.length === 1) { $('la-ris').querySelector('input').checked = true; scegli({ lat: Number(ris[0].lat), lng: Number(ris[0].lon) }); }
    } catch (e) { $('la-ris').innerHTML = `<p style="color:var(--red)">${esc(e.message)}</p>`; }
  };
  $('la-cerca').onclick = cerca;
  $('la-salva').onclick = async () => {
    if (!pos) return;
    const r = await quiet('admin_aggiungi_locale', { p_nome: $('la-n').value, p_tipo: $('la-t').value, p_indirizzo: $('la-i').value, p_lat: pos.lat, p_lng: pos.lng,
      p_gf: $('la-gf').value, p_rete_afc: $('la-afc').checked, p_fonte: $('la-f').value.trim() || null }, null);
    if (!r?.ok) return toast('Non aggiunto: ' + (r?.err || 'errore'));
    toast('Locale aggiunto: si vede subito nell\'app'); T.lam(el);
  };
  el.onclick = async (e) => {
    const c = e.target.closest('button[data-comp]');
    if (c) { const [n, t, i] = DA_AGGIUNGERE[Number(c.dataset.comp)]; $('la-n').value = n; $('la-t').value = t; $('la-i').value = i; $('la-afc').checked = true; $('la-f').value = FONTE_AIC_MARCHE; window.scrollTo({ top: 0, behavior: 'smooth' }); return cerca(); }
    const d = e.target.closest('button[data-togli]');
    if (d && confirm('Togliere questo locale dalla mappa?')) { await quiet('admin_togli_locale', { p_id: Number(d.dataset.togli) }, null); toast('Tolto'); T.lam(el); }
  };
};

// ---------------------------------------------------------------------------------------------
// Linguaggio offensivo: chi ha provato a scrivere parole vietate in qualunque campo dell'app.
// Stesse regole dei commenti: ogni "violazione" conta come un commento rimosso; la scala suggerisce la sospensione.
// ---------------------------------------------------------------------------------------------
const SCALA_TXT = '3 violazioni → 1 giorno, 4 → 10 giorni, 5 → 1 mese, 6 → 3 mesi, 7 o più → 1 anno';
const evidenzia = (testo, parola) => {
  const s = esc(testo || '');
  const w = String(parola || '').replace(/[*~]/g, '').trim();
  if (w.length < 2) return s;
  const i = s.toLowerCase().indexOf(w.toLowerCase());
  return i < 0 ? s : `${s.slice(0, i)}<mark>${s.slice(i, i + w.length)}</mark>${s.slice(i + w.length)}`;
};
T.offesi = async (el, tutti = false) => {
  loading(el);
  const list = await rpc('admin_offensivi', { p_tutti: tutti });
  el.innerHTML = `<div class="card"><h2>Linguaggio offensivo</h2>
      <p class="mut">Persone che hanno provato a scrivere parole o frasi vietate in un qualunque campo dell'app (anche in altre lingue). Il testo non è mai stato pubblicato: l'app l'ha bloccato. Stesse regole dei commenti: ${SCALA_TXT}. Per i casi gravi (minacce, odio) puoi sospendere subito.</p>
      <label class="row" style="gap:6px"><input type="checkbox" id="off-tutti" style="width:auto" ${tutti ? 'checked' : ''}> Mostra anche quelli già valutati</label></div>
    ${list.map((u) => `<div class="card" data-u="${u.user_id}">
      <div class="row" style="justify-content:space-between"><div><b>${esc(u.nick || 'senza nickname')}</b> <span class="mut">${esc(u.email || '')}</span></div><span class="mut">ultimo ${dt(u.ultimo)}</span></div>
      <p class="mut">${u.tentativi} ${u.tentativi === 1 ? 'tentativo' : 'tentativi'} · violazioni già registrate: <b>${u.violazioni}</b>${u.sospeso_fino ? ` · <span class="pill warn">sospeso fino al ${dt(u.sospeso_fino)}</span>` : ''}</p>
      <table style="width:100%"><tr><th style="text-align:left">Quando</th><th style="text-align:left">Dove</th><th style="text-align:left">Testo</th></tr>
      ${(u.elenco || []).map((a) => `<tr style="vertical-align:top"><td class="mut">${dt(a.quando)}</td><td class="mut">${esc(a.dove)}</td><td>${evidenzia(a.testo, a.parola)}${a.esito ? ` <span class="pill">${a.esito}</span>` : ''}</td></tr>`).join('')}</table>
      <div class="row" style="margin-top:8px">
        <button class="red" data-viol="${u.user_id}">Conta come violazione</button>
        <button class="red" data-sosp="${u.user_id}">Sospendi subito…</button>
        <button class="grey" data-ign="${u.user_id}">Ignora</button>
        <button class="grey" data-scheda="${u.user_id}">Scheda utente</button>
      </div></div>`).join('') || '<div class="card">Nessun tentativo da valutare 🎉</div>'}`;
  $('off-tutti').onchange = (e) => T.offesi(el, e.target.checked);
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.scheda) { window.celi.userId = b.dataset.scheda; return go('users'); }
    if (b.dataset.ign) {
      const r = await rpc('admin_offensivi_decidi', { p_user: b.dataset.ign, p_violazione: false });
      toast(r?.ok ? 'Ignorato' : 'Niente da valutare'); return T.offesi(el, tutti);
    }
    if (b.dataset.viol) {
      b.disabled = true;
      const r = await rpc('admin_offensivi_decidi', { p_user: b.dataset.viol, p_violazione: true });
      if (!r?.ok) { toast('Niente da valutare'); return T.offesi(el, tutti); }
      const g = r.suggested_days;
      if (g > 0 && confirm(`Violazione registrata. Ora le violazioni sono ${r.strikes}.\nSecondo la scala la sospensione è di ${g === 1 ? '1 giorno' : g + ' giorni'}.\n\nVuoi sospendere adesso? (Blocca tutta l'app, anche con Premium.)`)) {
        await rpc('admin_suspend', { p_user: r.author, p_days: g, p_reason: 'Linguaggio offensivo, contrario alle regole della community' });
        toast('Utente sospeso');
      } else toast(g > 0 ? 'Violazione registrata, nessuna sospensione' : `Violazione registrata (${r.strikes}/3: alla terza scatta la sospensione)`);
      return T.offesi(el, tutti);
    }
    if (b.dataset.sosp) {
      const d = Number(prompt('Per quanti giorni sospendere? Valori ammessi: 1, 10, 30, 90, 365', '10'));
      if (![1, 10, 30, 90, 365].includes(d)) return toast('Durata non valida');
      await quiet('admin_offensivi_decidi', { p_user: b.dataset.sosp, p_violazione: true }, null);
      await rpc('admin_suspend', { p_user: b.dataset.sosp, p_days: d, p_reason: prompt('Motivo (lo vede l\'utente)', 'Linguaggio offensivo, contrario alle regole della community') || 'Linguaggio offensivo' });
      toast('Utente sospeso'); return T.offesi(el, tutti);
    }
  };
};
