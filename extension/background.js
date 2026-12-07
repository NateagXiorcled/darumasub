// DarumaSub — service worker.
// 1) Recherche automatique de sous-titres japonais sur Jimaku (jimaku.cc) pour les sites
//    qui n'en fournissent pas (ADN, Crunchyroll…).
// 2) Rechargement de l'extension en développement.
// 3) Page de bienvenue à l'installation.

const JIMAKU = 'https://jimaku.cc/api';
const SUB_OK = /\.(srt|ass|ssa|vtt)$/i;

chrome.runtime.onInstalled.addListener((d) => {
  if (d.reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  refreshBadge();
});

// ---- Interrupteur général : badge « OFF » sur l'icône + raccourci Alt+Maj+D
async function refreshBadge() {
  const { power } = await chrome.storage.sync.get({ power: true });
  await chrome.action.setBadgeBackgroundColor({ color: '#6b6b6b' });
  await chrome.action.setBadgeText({ text: power === false ? 'OFF' : '' });
  await chrome.action.setTitle({ title: power === false ? 'DarumaSub (désactivé)' : 'DarumaSub' });
}
chrome.runtime.onStartup.addListener(refreshBadge);
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'sync' && ch.power) refreshBadge(); });
chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'toggle-power') return;
  const { power } = await chrome.storage.sync.get({ power: true });
  await chrome.storage.sync.set({ power: power === false });
});
refreshBadge();

async function jimaku(path, key) {
  const r = await fetch(JIMAKU + path, { headers: { Authorization: key, 'X-Client-Id': 'DarumaSub/1.3' } });
  if (r.status === 401) throw new Error('cle');
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}

const norm = (s) => (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9぀-ヿ一-鿿]+/g, ' ').trim();

// Choisit l'entrée dont un des noms ressemble le plus au titre
function bestEntry(entries, title, season) {
  const t = norm(title);
  let best = null, bestScore = -1;
  for (const e of entries) {
    const names = [e.name, e.english_name, e.japanese_name].map(norm).filter(Boolean);
    let score = 0;
    for (const n of names) {
      if (n === t) score = Math.max(score, 100);
      else if (n.startsWith(t) || t.startsWith(n)) score = Math.max(score, 60 - Math.abs(n.length - t.length));
      else if (n.includes(t) || t.includes(n)) score = Math.max(score, 40);
    }
    if (season > 1) {
      const all = names.join(' ');
      if (new RegExp(`(season ${season}|${season}(nd|rd|th) season|\\b${season}\\b)`).test(all)) score += 30;
    } else if (/season [2-9]|[2-9](nd|rd|th) season/.test(names.join(' '))) score -= 20;
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return bestScore > 0 ? best : entries[0] || null;
}

// Classe les fichiers : bons formats, pas de "forced", épisode exact dans le nom
function rankFiles(files, episode) {
  const epRe = new RegExp(`(^|[^0-9])0*${episode}([^0-9]|$)`);
  return files
    .filter((f) => SUB_OK.test(f.name))
    .map((f) => {
      let s = 0;
      if (episode && epRe.test(f.name.replace(/(1080|720|480|2160)p|x26[45]|h26[45]|\[[0-9a-f]{8}\]/gi, ''))) s += 10;
      if (/\.srt$/i.test(f.name)) s += 3;
      if (/\.ass$/i.test(f.name)) s += 2;
      if (/forced|sign|song|op|ed\b/i.test(f.name)) s -= 5;
      return { f, s };
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.f);
}

async function findSubs({ title, episode, season }) {
  const { jimakuKey } = await chrome.storage.sync.get({ jimakuKey: '' });
  if (!jimakuKey) return { error: 'nokey' };
  const queries = season > 1 ? [`${title} season ${season}`, `${title} ${season}`, title] : [title];
  let entries = [];
  for (const q of queries) {
    entries = await jimaku(`/entries/search?anime=true&query=${encodeURIComponent(q)}`, jimakuKey);
    if (entries.length) break;
  }
  if (!entries.length) return { error: 'notfound' };
  const entry = bestEntry(entries, title, season || 1);
  const files = await jimaku(`/entries/${entry.id}/files${episode ? `?episode=${episode}` : ''}`, jimakuKey);
  const ranked = rankFiles(files, episode || 0);
  if (!ranked.length) return { error: 'noepisode', entry: entry.name };
  const file = ranked[0];
  const r = await fetch(file.url, { headers: { Authorization: jimakuKey, 'X-Client-Id': 'DarumaSub/1.3' } });
  if (!r.ok) return { error: 'download' };
  const buf = await r.arrayBuffer();
  // la plupart des fichiers sont en UTF-8 ; certains vieux .srt sont en Shift-JIS
  let text = new TextDecoder('utf-8').decode(buf);
  if (text.includes('�')) { try { text = new TextDecoder('shift_jis').decode(buf); } catch (e) { /* garde l'UTF-8 */ } }
  return { text, name: file.name, entry: entry.name };
}

async function testKey(key) {
  try {
    await jimaku('/entries/search?anime=true&query=frieren', key);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg) return;
  if (msg.type === 'darumasub-reload') { chrome.runtime.reload(); return; }
  if (msg.type === 'jimaku-find') {
    findSubs(msg).then(reply).catch((e) => reply({ error: e.message === 'cle' ? 'badkey' : 'network' }));
    return true; // réponse asynchrone
  }
  if (msg.type === 'jimaku-test') { testKey(msg.key).then(reply); return true; }
  if (msg.type === 'jimaku-save') {   // bouton « Utiliser cette clé » sur la page de compte Jimaku
    testKey(msg.key).then(async (res) => {
      if (res.ok) await chrome.storage.sync.set({ jimakuKey: msg.key });
      reply(res);
    });
    return true;
  }
});
