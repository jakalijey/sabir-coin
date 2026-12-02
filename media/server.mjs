// Serves each soul of the bridge so that wallets, link previews and the soul's page can show it:
//   /<id>.svg   the picture, drawn with the engine the game itself embeds (web/index.html)
//   /<id>.png   a 1200x630 card with the picture, for link previews (X does not show SVG)
//   /<id>       a small share page whose tags point at the card; people are sent on to the soul's page in the app
//   /<id>/run   the record of the walk, so the soul's page can tell it again (GET reads; POST keeps the first one the walker's
//               wallet has signed, NEP-413, no money moves)
// It reads the soul from the chain.
// Usage: CONTRACT=sabircoin.near RPC=https://rpc.mainnet.fastnear.com RECORDS=/kayit PORT=8787 node media/server.mjs
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash, createPublicKey, verify as verifySignature } from 'node:crypto';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const CONTRACT = process.env.CONTRACT;
if (!CONTRACT) throw new Error('set CONTRACT');
const RPC = process.env.RPC || 'https://rpc.mainnet.fastnear.com';
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
// Where walk records are kept. Without it records can be neither kept nor read.
const RECORDS = process.env.RECORDS || null;
// The app a shared link leads to, and the serif the card is set in.
const APP = process.env.APP || 'https://dapp.sabir.heylogram.com/';
// Shared links and their cards are served from the site itself (/?ruh=<n>, /?kart=<n>), so a post never shows this service's address.
const SITE = process.env.SITE || 'https://sabir.heylogram.com/';
const SERIF = process.env.FONT_SERIF || 'Liberation Serif';
const KEEP_MS = 10 * 60 * 1000;
// A soul that does not exist yet may be minted any minute, so a miss is remembered only briefly.
const KEEP_MISS_MS = 60 * 1000;
const MAX_KEPT = 5000;
// Requests for made-up numbers must not turn into a flood of reads against the RPC.
const MAX_READS = 8;
const MAX_CARDS = 64;
const MAX_DRAWING = 2;
const RUN_MAX = 48 * 1024;

const page = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
const engine = page.match(/<!--SOULS--><script>([\s\S]*?)<\/script><!--\/SOULS-->/);
if (!engine) throw new Error('the drawing engine is not in web/index.html');
const sandbox = { window: {}, atob: (s) => Buffer.from(s, 'base64').toString('latin1') };
runInNewContext(engine[1], sandbox);
const SOULS = sandbox.window.SOULS;
// The game's own word lists, to give the Turkish name of a soul whose name the chain keeps in English.
const lists = {};
for (const k of ['ADJ', 'JOBS']) {
  const m = page.match(new RegExp('const ' + k + '=(\\{[^\\n]*?\\});\\n'));
  lists[k] = m ? runInNewContext('(' + m[1] + ')') : {};
}
function nameTr(en) {
  for (const group of Object.values(lists.ADJ)) for (const a of group) {
    if (!en.startsWith(a[0] + ' ')) continue;
    const rest = en.slice(a[0].length + 1);
    for (const jobs of Object.values(lists.JOBS)) for (const j of jobs) if (j[0] === rest) return a[1] + ' ' + j[1];
  }
  return en;
}

let Resvg = null;
try {
  ({ Resvg } = await import('@resvg/resvg-js'));
} catch (e) {
  console.log('no card renderer:', e.message);
}

async function view(method, args) {
  const body = JSON.stringify({
    jsonrpc: '2.0',
    id: 'soul',
    method: 'query',
    params: { request_type: 'call_function', finality: 'final', account_id: CONTRACT, method_name: method, args_base64: Buffer.from(JSON.stringify(args)).toString('base64') },
  });
  const reply = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(8000) });
  const json = await reply.json();
  if (!json.result || !json.result.result) throw new Error('rpc');
  return JSON.parse(Buffer.from(json.result.result).toString());
}

const getSoul = (id) => view('get_soul', { token_id: id });

// How long "a day" is on this copy of the contract, in seconds.
let dayLen = null;
async function getDayLen() {
  if (dayLen === null) {
    const params = await view('get_params', {});
    dayLen = 86400 / (Number(BigInt(params.daily_sabir) / 10n ** 12n) / 1e6);
  }
  return dayLen;
}

const kept = new Map();
let reading = 0;

function stillGood(entry) {
  return entry && Date.now() - entry.at < (entry.svg ? KEEP_MS : KEEP_MISS_MS);
}

// The soul and its picture, read from the chain at most every few minutes. 'busy' when too many reads are running.
async function soulOf(id) {
  let entry = kept.get(id);
  if (stillGood(entry)) return entry;
  if (reading >= MAX_READS) return 'busy';
  reading += 1;
  try {
    const soul = await getSoul(id);
    entry = { at: Date.now(), soul, svg: soul ? SOULS.pool(SOULS.fromChain(soul, await getDayLen())) : null };
  } finally {
    reading -= 1;
  }
  if (kept.size >= MAX_KEPT) kept.clear();
  kept.set(id, entry);
  return entry;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LAYER = { tr: ['Kaos Katı', 'Orta Kesim', 'Eşikte', 'İnşacı'], en: ['Chaos', 'Middle', 'Threshold', 'Builder'] };

// What a card and a share page say about a soul, in Turkish or English.
function about(soul, l) {
  const a = SOULS.fromChain(soul, dayLen || 86400);
  const tr = l === 'tr';
  const paid = BigInt(soul.toll || '0') > 0n;
  return {
    no: a.no,
    name: tr ? nameTr(a.title) : a.title,
    layer: LAYER[l][a.kat],
    walk: paid ? (tr ? `${a.t}. saniyede ödeyip geçti` : `Paid to cross at ${a.t} seconds`) : (tr ? `Köprüde ${a.t} saniye bekledi` : `Waited ${a.t} seconds on the bridge`),
    ask: tr ? 'Kırk gün dayanabilir misin?' : 'Can you last forty days?',
  };
}

function wrap(text, max) {
  const lines = [''];
  for (const w of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + w).length > max) lines.push(w);
    else lines[lines.length - 1] = cur ? cur + ' ' + w : w;
  }
  return lines;
}

function cardSvg(entry, l) {
  const x = about(entry.soul, l);
  const name = wrap(x.name, 22).slice(0, 3);
  const font = `font-family="${SERIF}, serif"`;
  const pic = entry.svg.replace('<svg ', '<svg x="70" y="35" width="400" height="560" ');
  const top = 170 + (name.length - 1) * 64;
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">' +
    '<rect width="1200" height="630" fill="#16120E"/>' +
    '<rect x="12" y="12" width="1176" height="606" rx="18" fill="none" stroke="#5C4A36" stroke-width="2"/>' +
    pic +
    `<text x="540" y="100" ${font} font-size="30" letter-spacing="10" fill="#D4A24A">SABIR</text>` +
    name.map((t, i) => `<text x="540" y="${170 + i * 64}" ${font} font-size="56" fill="#F3E9D7">${esc(t)}</text>`).join('') +
    `<text x="540" y="${top + 58}" ${font} font-size="30" fill="#E8BE72">${esc('No. ' + x.no + ' · ' + x.layer)}</text>` +
    `<text x="540" y="${top + 104}" ${font} font-size="28" fill="#B9AC96">${esc(x.walk)}</text>` +
    `<text x="540" y="${top + 190}" ${font} font-size="36" font-style="italic" fill="#F3E9D7">${esc(x.ask)}</text>` +
    `<text x="540" y="580" ${font} font-size="26" fill="#B9AC96">sabir.heylogram.com</text>` +
    '</svg>';
}

const cards = new Map();
let drawing = 0;

function sharePage(id, entry, l) {
  const x = about(entry.soul, l);
  const tr = l === 'tr';
  const title = `SABIR No. ${x.no} · ${x.name}`;
  const desc = `${x.layer}. ${x.walk}. ${x.ask}`;
  const page = `${SITE}?ruh=${id}&lang=${l}`, card = `${SITE}?kart=${id}&lang=${l}`;
  const go = `${APP}?ruh=${id}&lang=${l}`;
  const script = `location.replace(${JSON.stringify(go)})`;
  const hash = createHash('sha256').update(script).digest('base64');
  const meta = (k, v, prop) => `<meta ${prop ? 'property' : 'name'}="${k}" content="${esc(v)}">`;
  const html = `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${esc(title)}</title>` + meta('description', desc) + meta('robots', 'noindex') +
    meta('og:type', 'website', 1) + meta('og:site_name', 'SABIR', 1) + meta('og:title', title, 1) + meta('og:description', desc, 1) +
    meta('og:url', page, 1) + meta('og:image', card, 1) + meta('og:image:width', '1200', 1) +
    meta('og:image:height', '630', 1) + meta('og:image:alt', title, 1) +
    meta('twitter:card', 'summary_large_image') + meta('twitter:title', title) + meta('twitter:description', desc) + meta('twitter:image', card) +
    `<script>${script}</script></head><body style="background:#16120E;color:#F3E9D7;font-family:Georgia,serif;text-align:center;padding:48px 16px">` +
    `<p><a style="color:#E8BE72" href="${esc(go)}">${esc(title)}</a></p></body></html>`;
  return { html, csp: `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'` };
}

// ---- walk records ----
// Only what the soul's page needs is kept, and only in the shapes the game writes, so nothing else can ride along.
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const words = (v) => typeof v === 'string' && v.length <= 60 && /^[\p{L} -]+$/u.test(v);
const C_KEYS = ['walkedBy', 'generous', 'glyphOk', 'glyphFail', 'cheated', 'resisted', 'forkHard', 'forkEasy', 'bloomed', 'grabbed', 'balance', 'balanceTried', 'lightCarried', 'lightDied', 'selfPatient', 'selfBrave', 'selfHonest', 'decSum', 'decN'];
const Q_KEYS = ['O', 'C', 'E', 'A', 'N', 'R', 'Iv', 'Ar', 'So', 'En', 'Cv', 'risk', 'sabir', 'durtu', 'n', 'silent', 'rt'];
const EV = { answer: 'n', away: 'n', cancel: '', open: 'm', silent: '', tempt: '', trial: 't' };

function cleanRun(b) {
  if (!b || typeof b !== 'object') return null;
  const m = b.M;
  if (!m || typeof m !== 'object' || !m.s || !m.b) return null;
  const M = { s: {}, b: {} };
  for (const k of ['sabirI', 'zekaI']) { if (!num(m[k], 0, 1)) return null; M[k] = m[k]; }
  for (const k of ['kat', 'fi', 'stage']) { if (!Number.isInteger(m[k]) || m[k] < 0 || m[k] > 3) return null; M[k] = m[k]; }
  if (!num(m.t, 0, 300)) return null;
  M.t = m.t;
  M.crossed = !!m.crossed;
  if (!['shN', 'shS', 'shC', 'shF'].includes(m.shadow)) return null;
  M.shadow = m.shadow;
  if (!Array.isArray(m.trace) || m.trace.length !== 150 || !m.trace.every((v) => num(v, 0, 1))) return null;
  M.trace = m.trace;
  if (!Array.isArray(m.color) || m.color.length !== 3 || !m.color.every((v) => num(v, 0, 1))) return null;
  M.color = m.color;
  if (!Array.isArray(m.seals) || m.seals.length > 8) return null;
  M.seals = m.seals.map(Boolean);
  for (const k of ['title', 'titleEn', 'titleTr']) { if (!words(m[k])) return null; M[k] = m[k]; }
  for (const k of ['O', 'C', 'E', 'A', 'N']) { if (!num(m.s[k], -100, 100)) return null; M.s[k] = m.s[k]; }
  for (const k of ['tempt', 'cancel', 'away', 'awayN', 'idle', 'fidget', 'calm', 'answered', 'silent']) { if (!num(m.b[k], 0, 100000)) return null; M.b[k] = m.b[k]; }
  const C = {};
  for (const k of C_KEYS) { if (!num(b.C && b.C[k], -1, 100000)) return null; C[k] = b.C[k]; }
  C.overheld = !!(b.C && b.C.overheld);
  const Q = {};
  for (const k of Q_KEYS) { if (!num(b.Q && b.Q[k], -100000, 100000)) return null; Q[k] = b.Q[k]; }
  const r = b.REC;
  if (!r || typeof r !== 'object' || !Array.isArray(r.a) || r.a.length > 301 || !r.a.every((v) => num(v, 0, 100000))) return null;
  if (!Array.isArray(r.ev) || r.ev.length > 160) return null;
  const ev = [];
  for (const e of r.ev) {
    if (!e || typeof e !== 'object' || !Object.hasOwn(EV, e.k) || !Number.isInteger(e.t) || e.t < 0 || e.t > 400) return null;
    const want = EV[e.k];
    if (want === 'n' && !num(e.v, 0, 100000)) return null;
    if (want === 'm' && !(typeof e.v === 'string' && /^[0-9.,]{1,12}$/.test(e.v))) return null;
    if (want === 't' && !(typeof e.v === 'string' && /^[a-z]{2,12}_[a-z]{2,12}$/.test(e.v))) return null;
    if (want === '' && e.v !== undefined && e.v !== null) return null;
    ev.push(want ? { t: e.t, k: e.k, v: e.v } : { t: e.t, k: e.k });
  }
  const REC = { a: r.a, ev };
  for (const k of ['tempt', 'cancels', 'awayN', 'away', 'idleMax', 'payOpens']) { if (!num(r[k], 0, 100000)) return null; REC[k] = r[k]; }
  if (r.first === null || r.first === undefined) REC.first = null;
  else if (num(r.first, 0, 300)) REC.first = r.first;
  else return null;
  if (!num(b.t, 0, 100000) || typeof b.skipped !== 'boolean') return null;
  if (!(b.skipT === null || (Number.isInteger(b.skipT) && b.skipT >= 0 && b.skipT <= 300))) return null;
  if (typeof b.seed !== 'string' || !/^[0-9A-Za-z_-]{0,128}$/.test(b.seed)) return null;
  if (typeof b.who !== 'string' || !/^[a-z0-9._-]{2,64}$/.test(b.who)) return null;
  return { v: 1, who: b.who, M, C, Q, REC, t: b.t, skipped: b.skipped, skipT: b.skipT, seed: b.seed };
}

function readBody(req, max) {
  return new Promise((ok, no) => {
    let n = 0;
    const parts = [];
    req.on('data', (c) => {
      n += c.length;
      if (n <= max) parts.push(c);
    });
    req.on('end', () => (n > max ? no(new Error('too big')) : ok(Buffer.concat(parts).toString('utf8'))));
    req.on('error', no);
  });
}

const OPEN = { 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' };
const say = (res, code, obj) => res.writeHead(code, Object.assign({ 'content-type': 'application/json', 'cache-control': 'no-store' }, OPEN)).end(JSON.stringify(obj));

// NEP-413: the walker's wallet signs "SABIR walk <id> <sha256 of the record>" for this contract. Nothing is sent to the chain.
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function fromB58(s) {
  let n = 0n;
  for (const c of s) {
    const i = B58.indexOf(c);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  let h = n ? n.toString(16) : '';
  if (h.length % 2) h = '0' + h;
  let zeros = 0;
  while (zeros < s.length && s[zeros] === '1') zeros += 1;
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(h, 'hex')]);
}
const borshStr = (s) => {
  const b = Buffer.from(s, 'utf8');
  const len = Buffer.alloc(4);
  len.writeUInt32LE(b.length);
  return Buffer.concat([len, b]);
};
function nep413(message, nonce, recipient) {
  const tag = Buffer.alloc(4);
  tag.writeUInt32LE(2 ** 31 + 413);
  return createHash('sha256').update(Buffer.concat([tag, borshStr(message), nonce, borshStr(recipient), Buffer.from([0])])).digest();
}
const SPKI_ED25519 = Buffer.from('302a300506032b6570032100', 'hex');
// Points of small order (libsodium's list, sign bit ignored): as a key or as the signature's R they can let a forged signature pass.
const SMALL_ORDER = [
  '0000000000000000000000000000000000000000000000000000000000000000', '0100000000000000000000000000000000000000000000000000000000000000',
  '26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc05', 'c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a',
  'ecffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f', 'edffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f',
  'eeffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f',
].map((h) => Buffer.from(h, 'hex'));
const smallOrder = (p) => SMALL_ORDER.some((b) => p.subarray(0, 31).equals(b.subarray(0, 31)) && (p[31] & 0x7f) === b[31]);
function signatureHolds(sig) {
  try {
    const pub = fromB58(String(sig.publicKey).replace(/^ed25519:/, ''));
    const nonce = Buffer.from(String(sig.nonce), 'base64');
    let signature = Buffer.from(String(sig.signature), 'base64');
    if (signature.length !== 64) signature = fromB58(String(sig.signature).replace(/^ed25519:/, '')) || Buffer.alloc(0);
    if (!pub || pub.length !== 32 || nonce.length !== 32 || signature.length !== 64) return false;
    if (smallOrder(pub) || smallOrder(signature.subarray(0, 32))) return false;
    const key = createPublicKey({ key: Buffer.concat([SPKI_ED25519, pub]), format: 'der', type: 'spki' });
    return verifySignature(null, nep413(String(sig.message), nonce, String(sig.recipient)), key, signature);
  } catch (e) {
    return false;
  }
}
// The key that signed must be a full access key of the walker's account.
async function walkersKey(account, publicKey) {
  const body = JSON.stringify({ jsonrpc: '2.0', id: 'key', method: 'query', params: { request_type: 'view_access_key', finality: 'final', account_id: account, public_key: publicKey } });
  const reply = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(8000) });
  const json = await reply.json();
  return !!(json.result && json.result.permission === 'FullAccess');
}

async function keepRun(id, req, res) {
  if (!RECORDS) return say(res, 503, { error: 'records are off' });
  const file = join(RECORDS, `${id}.json`);
  if (existsSync(file)) return say(res, 409, { error: 'already kept' });
  let body;
  try { body = JSON.parse(await readBody(req, RUN_MAX)); } catch (e) { return say(res, 413, { error: 'bad or too big' }); }
  const text = body && body.run;
  const sig = body && body.sig;
  if (typeof text !== 'string' || !sig || typeof sig !== 'object') return say(res, 422, { error: 'not a signed walk' });
  const hash = createHash('sha256').update(text, 'utf8').digest('hex');
  if (sig.message !== `SABIR walk ${id} ${hash}` || sig.recipient !== CONTRACT) return say(res, 422, { error: 'not this record' });
  if (!signatureHolds(sig)) return say(res, 403, { error: 'bad signature' });
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) { return say(res, 422, { error: 'not a walk' }); }
  const run = cleanRun(Object.assign({}, parsed, { who: String(sig.accountId || (parsed && parsed.who) || '') }));
  if (!run) return say(res, 422, { error: 'not a walk' });
  const publicKey = /^ed25519:/.test(String(sig.publicKey)) ? String(sig.publicKey) : 'ed25519:' + sig.publicKey;
  if (reading >= MAX_READS) return say(res, 503, { error: 'busy' });
  reading += 1;
  let soul;
  let keyOk = false;
  try {
    soul = await getSoul(id);
    if (soul && soul.crossed_by === run.who) keyOk = await walkersKey(run.who, publicKey);
  } finally {
    reading -= 1;
  }
  if (!soul) return say(res, 404, { error: 'no such soul' });
  if (soul.crossed_by !== run.who) return say(res, 403, { error: 'not the walker' });
  if (!keyOk) return say(res, 403, { error: "not the walker's key" });
  // The walk must be the one the soul was made from: packed the same way, it gives the same bytes the chain keeps.
  if (Buffer.from(SOULS.encodeSketch(run.M)).toString('base64') !== soul.sketch) return say(res, 422, { error: 'not this walk' });
  run.sig = { message: sig.message, nonce: String(sig.nonce), recipient: sig.recipient, publicKey, signature: String(sig.signature) };
  try {
    writeFileSync(file, JSON.stringify(run), { flag: 'wx' });
  } catch (e) {
    return say(res, e.code === 'EEXIST' ? 409 : 500, { error: e.code === 'EEXIST' ? 'already kept' : 'not kept' });
  }
  return say(res, 201, { ok: true });
}

function readRun(id, res) {
  const file = RECORDS && join(RECORDS, `${id}.json`);
  if (!file || !existsSync(file)) return res.writeHead(404, Object.assign({ 'cache-control': 'no-store' }, OPEN)).end();
  res.writeHead(200, Object.assign({ 'content-type': 'application/json', 'cache-control': 'public, max-age=300' }, OPEN));
  return res.end(readFileSync(file));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname;
  const l = url.searchParams.get('l') === 'tr' ? 'tr' : 'en';
  const get = req.method === 'GET' || req.method === 'HEAD';
  try {
    let m = /^\/(\d{1,10})\/run$/.exec(path);
    if (m) {
      const id = String(Number(m[1]));
      if (req.method === 'POST') return await keepRun(id, req, res);
      if (req.method === 'OPTIONS') return res.writeHead(204, Object.assign({ 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }, OPEN)).end();
      if (get) return readRun(id, res);
      return res.writeHead(405).end();
    }
    m = /^\/(\d{1,10})(\.svg|\.png)?$/.exec(path);
    if (!m || !get) return res.writeHead(404).end();
    const id = String(Number(m[1]));
    const entry = await soulOf(id);
    if (entry === 'busy') return res.writeHead(503, { 'retry-after': '5' }).end();
    if (!entry.svg) return res.writeHead(404, { 'cache-control': 'public, max-age=60' }).end();
    if (m[2] === '.svg') {
      res.writeHead(200, {
        'content-type': 'image/svg+xml',
        'cache-control': 'public, max-age=600',
        'access-control-allow-origin': '*',
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
        'x-content-type-options': 'nosniff',
      });
      return res.end(entry.svg);
    }
    if (m[2] === '.png') {
      if (!Resvg) return res.writeHead(501).end();
      const key = id + '|' + l;
      let card = cards.get(key);
      if (!card || Date.now() - card.at > KEEP_MS) {
        if (drawing >= MAX_DRAWING) return res.writeHead(503, { 'retry-after': '5' }).end();
        drawing += 1;
        try {
          const png = new Resvg(cardSvg(entry, l), { fitTo: { mode: 'original' }, font: { loadSystemFonts: true, defaultFontFamily: SERIF, serifFamily: SERIF } }).render().asPng();
          card = { at: Date.now(), png };
        } finally {
          drawing -= 1;
        }
        if (cards.size >= MAX_CARDS) cards.delete(cards.keys().next().value);
        cards.set(key, card);
      }
      res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=600', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' });
      return res.end(card.png);
    }
    const share = sharePage(id, entry, l);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600', 'content-security-policy': share.csp, 'x-content-type-options': 'nosniff' });
    return res.end(share.html);
  } catch (e) {
    if (!res.headersSent) res.writeHead(502).end();
  }
});

server.listen(PORT, HOST, () => console.log(`souls of ${CONTRACT} on ${HOST}:${PORT}` + (RECORDS ? `, walk records in ${RECORDS}` : '') + (Resvg ? ', cards on' : ', cards off')));
