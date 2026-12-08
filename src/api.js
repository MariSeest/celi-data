import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { offlineProduct } from './offline';
import { scoreProduct, ALLERGENS } from './score';

const { supabaseUrl, supabaseAnonKey } = Constants.expoConfig.extra;
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

// Estrae il GTIN da un QR GS1 Digital Link (…/01/08001234500011…) o da un EAN.
export function normalizeCode(raw) {
  const s = String(raw || '').trim();
  const dl = s.match(/\/01\/(\d{8,14})/);
  return (dl ? dl[1] : s).replace(/\D/g, '').replace(/^0+(?=\d{13}$)/, '');
}

const mapOFF = (p, ean) => ({
  ean,
  name: p.product_name_it || p.product_name || 'Prodotto senza nome',
  brand: p.brands || '',
  ingredients: (p.ingredients_text_it || p.ingredients_text || '').split(/,(?![^()]*\))/).map((x) => x.trim()).filter(Boolean),
  traces: (p.traces_tags || []).join(', '),
  allergensTags: p.allergens_tags || [],
  tracesTags: p.traces_tags || [],
  claimSG: (p.labels_tags || []).includes('en:gluten-free'),
  claimLF: (p.labels_tags || []).some((l) => ['en:lactose-free', 'en:no-lactose', 'it:senza-lattosio'].includes(l)),
  naturallyLF: (p.labels_tags || []).includes('it:naturalmente-privo-di-lattosio'),
  claimVegan: (p.labels_tags || []).includes('en:vegan'),
  veganCert: (p.labels_tags || []).some((l) => ['en:eu-vegetarian-union-vegan', 'en:vegan-society', 'en:v-label-vegan', 'en:certified-vegan'].includes(l)),
  categories: p.categories_tags || [],
  category: (p.categories_tags || []).slice(-1)[0],
  image: p.image_front_small_url || null,
  source: 'Open Food Facts',
});

const fromRow = (d) => ({
  ean: d.ean, name: d.name, brand: d.brand, ingredients: d.ingredients || [], traces: d.traces, categories: d.categories || [],
  claimSG: d.claim_sg, registro: d.registro, aic: d.aic, spiga: d.spiga, claimLF: d.claim_lf, naturallyLF: d.naturally_lf, claimVegan: d.claim_vegan, veganCert: d.vegan_cert,
  price: d.price, source: d.source,
});

// 1) prodotti aggiunti dalla community (Supabase)  2) catalogo offline  3) Open Food Facts in tempo reale (gratis)
// Il flag "erogabile SSN" arriva dal catalogo leggero su Supabase.
export async function getProduct(code) {
  const ean = normalizeCode(code);
  const [own, cat, reg] = await Promise.all([
    supabase.from('products').select('*').eq('ean', ean).maybeSingle(),
    supabase.from('catalog').select('registro,price,category,ingr_hash').eq('ean', ean).maybeSingle(),
    supabase.from('registro_by_ean').select('nome,codice,fonte').eq('ean', ean).limit(1).maybeSingle(),
  ]);
  // Nel Registro: per abbinamento nome+etichetta (catalogo) o per codice confermato da 2 utenti
  const inReg = !!cat.data?.registro || !!reg.data;
  const extra = Object.fromEntries(Object.entries({ registro: inReg, registroInfo: reg.data || undefined, price: cat.data?.price, category: cat.data?.category, ingrHash: cat.data?.ingr_hash })
    .filter(([, v]) => v != null));
  if (own.data) return { ...fromRow(own.data), ...extra, registro: own.data.registro || extra.registro };
  const off = await offlineProduct(ean).catch(() => null);
  if (off) return { ...off, ...extra };
  if (own.error) throw new Error('offline');  // senza rete e non nel catalogo offline
  const live = await offLive(ean);
  return live ? { ...live, ...extra } : null;
}

async function offLive(ean) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name,product_name_it,brands,ingredients_text,ingredients_text_it,traces_tags,allergens_tags,labels_tags,categories_tags,image_front_small_url`, {
    headers: { 'User-Agent': 'Celi/0.1 (luisa.mele@outlook.com)' },
  });
  const j = await r.json();
  if (j.status !== 1) return null;
  return mapOFF(j.product, ean);
}

export async function searchProducts({ q = '', level = null, mode = 'glutine', page = 0 }) {
  const sc = { glutine: 'score', lattosio: 'lf_score', vegano: 'veg_score' }[mode];
  const lv = { glutine: 'level', lattosio: 'lf_level', vegano: 'veg_level' }[mode];
  if (!sc) return searchAllergen({ q, level, mode, page });
  let req = supabase.from('catalog').select(`ean,name,brand,score:${sc},level:${lv}`).order(sc, { ascending: false, nullsFirst: false }).range(page * 50, page * 50 + 49);
  q = q.replace(/[,()%*]/g, ' ').trim();
  if (q) req = req.or(`name.ilike.%${q}%,brand.ilike.%${q}%,ean.eq.${q.replace(/\D/g, '') || '0'}`);
  if (level) req = req.eq(lv, level);
  const { data, error } = await req;
  if (error) throw error;
  return data;
}

// Posti rimasti per i piani Tester (40) e Fondatori (200)
export async function getSeats() {
  const { data } = await supabase.rpc('seats_left');
  return data || { testers: 0, founders: 0 };
}

// Locali vicini: network AFC di AIC (con accordo) + locali segnalati da OpenStreetMap
export async function venuesNear(lat, lng, km = 5, onlyAIC = true) {
  const { data, error } = await supabase.rpc('venues_near', { p_lat: lat, p_lng: lng, p_km: km, p_only_aic: onlyAIC });
  if (error) throw error;
  return data;
}

// Recensioni dei prodotti
export async function getReviews(ean) {
  const { data } = await supabase.from('product_reviews').select('id,rating,text,created_at').eq('ean', ean).order('created_at', { ascending: false }).limit(30);
  return data || [];
}
export async function addReview(ean, rating, text) {
  const { data: { user } } = await supabase.auth.getUser();
  return supabase.from('product_reviews').upsert({ ean, user_id: user.id, rating, text });
}

// Quanti prodotti ha aggiunto l'utente con le foto
export async function myContributions() {
  const { data: { user } } = await supabase.auth.getUser();
  const { count } = await supabase.from('products').select('ean', { count: 'exact', head: true }).eq('contributed_by', user.id);
  return count || 0;
}

export async function getRecalls() {
  const { data } = await supabase.from('my_recalls').select('*').order('published_at', { ascending: false }).limit(50);
  return data || [];
}

// Aggiunge un prodotto letto dalla foto. Il punteggio si calcola qui, il server lo marca "da verificare".
export async function contributeProduct(p) {
  const g = scoreProduct(p, 'glutine'), l = scoreProduct(p, 'lattosio'), v = scoreProduct(p, 'vegano');
  const { error } = await supabase.rpc('contribute_product', {
    p_ean: p.ean, p_name: p.name || 'Prodotto aggiunto da foto', p_brand: p.brand || '', p_ingredients: p.ingredients, p_traces: p.traces || '',
    p_claim_sg: !!p.claimSG, p_claim_lf: !!p.claimLF, p_naturally_lf: !!p.naturallyLF,
    p_score: g.score, p_level: g.level, p_lf_score: l.score, p_lf_level: l.level,
    p_claim_vegan: !!p.claimVegan, p_veg_score: v.score, p_veg_level: v.level,
  });
  if (error) throw error;
}

// ---- Allergeni: la lista filtra sui tag allergeni/tracce del catalogo ----
async function searchAllergen({ q, level, mode, page }) {
  const tag = ALLERGENS[mode].tag;
  let req = supabase.from('catalog').select('ean,name,brand,allergens,traces,has_ingr').eq('has_ingr', true).order('name').range(page * 50, page * 50 + 49);
  q = q.replace(/[,()%*]/g, ' ').trim();
  if (q) req = req.or(`name.ilike.%${q}%,brand.ilike.%${q}%`);
  if (level === 'E') req = req.contains('allergens', [tag]);
  else { req = req.not('allergens', 'cs', `{${tag}}`); if (level === 'D') req = req.contains('traces', [tag]); if (level === 'C') req = req.not('traces', 'cs', `{${tag}}`); }
  if (level && !['C', 'D', 'E'].includes(level)) return [];
  const { data, error } = await req;
  if (error) throw error;
  return data.map((r) => {
    const lv = (r.allergens || []).includes(tag) ? 'E' : (r.traces || []).includes(tag) ? 'D' : 'C';
    return { ean: r.ean, name: r.name, brand: r.brand, level: lv, score: { C: 80, D: 25, E: 0 }[lv] };
  });
}

// ---- Alternative sicure: stessa categoria, bollino verde per il profilo ----
export async function getAlternatives(p, mode) {
  if (!p.category) return [];
  const col = { glutine: ['score', 'level'], lattosio: ['lf_score', 'lf_level'], vegano: ['veg_score', 'veg_level'] }[mode];
  let req = supabase.from('catalog').select('ean,name,brand').eq('category', p.category).neq('ean', p.ean).limit(5);
  if (col) req = req.in(col[1], ['A', 'B']).order(col[0], { ascending: false });
  else req = req.eq('has_ingr', true).not('allergens', 'cs', `{${ALLERGENS[mode].tag}}`).not('traces', 'cs', `{${ALLERGENS[mode].tag}}`);
  const { data } = await req;
  return data || [];
}

// ---- Dove l'ho trovato ----
export async function getSightings(ean) {
  const { data } = await supabase.from('sightings').select('id,store,city,created_at').eq('ean', ean).order('created_at', { ascending: false }).limit(10);
  return data || [];
}
export async function addSighting(ean, store, city) {
  const { data: { user } } = await supabase.auth.getUser();
  return supabase.from('sightings').insert({ ean, store: store.trim(), city: city.trim(), user_id: user.id });
}

// ---- Verifica dei prodotti aggiunti dalla community ----
export async function voteProduct(ean, ok) {
  const { data: { user } } = await supabase.auth.getUser();
  return supabase.from('product_votes').upsert({ ean, user_id: user.id, ok });
}

// ---- Badge: i numeri del tuo contributo ----
export async function myStats() {
  const { data } = await supabase.rpc('my_stats');
  return data || { added: 0, verified: 0, sightings: 0, reviews: 0, recipes: 0 };
}

// ---- Ricettario ----
export async function getRecipes(q = '') {
  let req = supabase.from('recipes').select('id,title,ingredients,steps,minutes,created_at').order('created_at', { ascending: false }).limit(100);
  q = q.replace(/[,()%*]/g, ' ').trim();
  if (q) req = req.ilike('title', `%${q}%`);
  const { data } = await req;
  return data || [];
}
export async function addRecipe(r) {
  const { data: { user } } = await supabase.auth.getUser();
  return supabase.from('recipes').insert({ ...r, user_id: user.id });
}

// ---- Registro nazionale alimenti senza glutine ----
export async function searchRegistro(q) {
  q = (q || '').replace(/[,()%*]/g, ' ').trim();
  if (q.length < 2) return { rows: [], aggiornato: '' };
  const { data, error } = await supabase.from('registro').select('id,nome,impresa,codice,aggiornato')
    .or(`nome.ilike.%${q}%,impresa.ilike.%${q}%`).order('nome').limit(100);
  if (error) throw error;
  return { rows: data, aggiornato: data[0]?.aggiornato || '' };
}
export async function getDaTrovare(q) {
  q = (q || '').replace(/[,()%*]/g, ' ').trim();
  let req = supabase.from('registro_da_trovare').select('id,nome,impresa,codice').order('nome').limit(100);
  if (q.length >= 2) req = req.or(`nome.ilike.%${q}%,impresa.ilike.%${q}%`);
  const { data, error } = await req;
  if (error) throw error;
  return { rows: data, aggiornato: '' };
}
// "Questo codice a barre è questo prodotto del Registro": diventa ufficiale quando lo confermano 2 utenti diversi
export async function linkRegistro(registroId, code) {
  const { data, error } = await supabase.rpc('link_registro', { p_registro_id: registroId, p_ean: normalizeCode(code) });
  if (error) throw error;
  return data;   // 'in_attesa' | 'confermato'
}
export async function getRegistroVariazioni() {
  const { data, error } = await supabase.from('registro_variazioni').select('id,nome,impresa,codice,tipo,aggiornato')
    .order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return { rows: data, aggiornato: data[0]?.aggiornato || '' };
}
