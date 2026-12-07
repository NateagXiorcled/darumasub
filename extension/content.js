// DarumaSub — affichage des sous-titres japonais, furigana et dictionnaire au survol.
// Fonctionne sur YouTube, Netflix, Disney+, Crunchyroll, et avec un fichier .srt/.vtt/.ass glissé sur la vidéo.
(() => {
  'use strict';
  if (window.__darumasubContent) return;
  window.__darumasubContent = true;

  const H = location.hostname;
  const SITE = /youtube\.com$/.test(H) ? 'youtube' : /netflix\.com$/.test(H) ? 'netflix'
    : /disneyplus\.com$/.test(H) ? 'disney' : /crunchyroll\.com$/.test(H) ? 'crunchyroll' : /animationdigitalnetwork\./.test(H) ? 'adn' : 'other';

  // ---------------------------------------------------------------- Réglages
  const DEFAULTS = { power: true, disabledSites: [], enabled: true, furigana: true, hoverPause: true, autoPause: false, blur: false, scale: 1 };
  let S = { ...DEFAULTS };
  chrome.storage.sync.get(DEFAULTS, (v) => { S = { ...DEFAULTS, ...v }; applySettings(); });
  // Interrupteur général (popup, bouton ⏻, Alt+Maj+D) et désactivation par site
  const isOn = () => S.power !== false && !(S.disabledSites || []).includes(SITE);
  let lastPower = null;
  function applyPower() {
    const on = isOn();
    document.documentElement.classList.toggle('ds-active', on && cues.length > 0);
    if (root) root.classList.toggle('ds-off', !on);
    if (on !== lastPower) {
      lastPower = on;
      window.postMessage({ __darumasub: 'content', type: 'power', on }, '*');
      if (!on) { loopCue = null; if (SITE === 'disney') hideShadowSubs(false); }
    }
  }
  chrome.storage.onChanged.addListener((ch) => { for (const k in ch) S[k] = ch[k].newValue; applySettings(); });
  const save = (patch) => { Object.assign(S, patch); chrome.storage.sync.set(patch); applySettings(); };

  // ---------------------------------------------------------------- Pistes de sous-titres
  // key -> { cues: [{start, end, text}], label }
  const tracks = new Map();
  let fileTrack = null;     // fichier glissé par l'utilisateur : { href, cues, label }
  let ytKey = null;         // YouTube : identifiant de la vidéo en cours
  let lastDisneyKey = null; // Disney+ : identifiant de la dernière vidéo lancée
  let offset = 0;           // décalage manuel en secondes ([ et ])
  let cues = [];
  let curKey = null;
  let curIdx = -1;
  let loopCue = null;
  let autoPausedIdx = -1;
  let pausedByHover = false;
  const tokenCache = new Map();

  function activeKey() {
    if (fileTrack && fileTrack.href === location.href) return 'file';
    if (SITE === 'youtube') return ytKey;
    if (SITE === 'netflix') { const m = location.pathname.match(/\/watch\/(\d+)/); return m && m[1]; }
    if (SITE === 'disney') {
      // le mini-lecteur de Disney+ change l'adresse sans changer de vidéo : on garde la dernière
      const m = location.pathname.match(/\/play\/([\w-]+)/);
      if (m) lastDisneyKey = m[1];
      return lastDisneyKey;
    }
    return location.pathname;
  }
  // Décalage réglé avec [ ] : mémorisé par série (fichiers Jimaku / glissés) et réappliqué
  // automatiquement aux épisodes suivants.
  let seriesOffsets = {};
  chrome.storage.local.get({ seriesOffsets: {} }, (v) => { seriesOffsets = v.seriesOffsets || {}; });
  let curSeries = null;
  const seriesOf = (t) => (t && t.series) || null;
  let curShift = 0;          // recalage automatique de la piste en cours (Jimaku aligné sur le site)
  const refTracks = new Map(); // key -> sous-titres du site (autre langue) servant de référence
  function refreshTrack() {
    const k = activeKey();
    const t = k === 'file' ? fileTrack : tracks.get(k);
    curShift = (t && t.shift) || 0;
    const ser = seriesOf(t);
    if (ser !== curSeries) {
      curSeries = ser;
      if (ser && typeof seriesOffsets[ser] === 'number' && seriesOffsets[ser] !== 0) {
        offset = seriesOffsets[ser];
        setTimeout(() => setStatus(`Décalage mémorisé pour cette série : ${offset > 0 ? '+' : ''}${offset.toFixed(2)} s`, true), 1200);
      }
    }
    const next = t ? t.cues : [];
    if (next !== cues) {
      cues = next; curIdx = -1; curSig = ''; curAct = []; loopCue = null; autoPausedIdx = -1;
      if (root) render();   // efface la phrase de la vidéo précédente
      document.documentElement.classList.toggle('ds-active', isOn() && cues.length > 0);
      if (cues.length) { loadTokenizer(); setStatus(`日本語 ✓ ${t.label}`, true); }
    }
    curKey = k;
  }
  // Aligne une piste (Jimaku) sur la piste du site : on cherche le décalage d qui fait coïncider
  // le plus de débuts de répliques (à 0,35 s près). Les débuts de phrases tombent sur la voix,
  // quelle que soit la langue, donc ça marche même avec des sous-titres français ou anglais.
  function alignShift(ja, ref) {
    const R = ref.map((c) => c.start).sort((a, b) => a - b);
    const J = ja.map((c) => c.start);
    const near = (y) => {
      let lo = 0, hi = R.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (R[m] < y) lo = m + 1; else hi = m; }
      return Math.min(Math.abs(R[lo] - y), lo > 0 ? Math.abs(R[lo - 1] - y) : Infinity);
    };
    const score = (d) => { let n = 0; for (const x of J) if (near(x - d) < 0.35) n++; return n; };
    let best = 0, bs = score(0);
    for (let d = -30; d <= 30; d += 0.1) { const v = score(d); if (v > bs) { bs = v; best = d; } }
    for (let d = best - 0.12; d <= best + 0.12; d += 0.02) { const v = score(d); if (v > bs) { bs = v; best = d; } }
    return { d: Math.round(best * 100) / 100, score: bs, base: score(0), n: Math.min(J.length, R.length) };
  }
  function trySync(key) {
    const t = tracks.get(key), ref = refTracks.get(key);
    if (!t || !ref || t.synced || !t.fromJimaku) return;
    if (ref.length < 0.3 * t.cues.length) return;   // piste du site = panneaux seulement (vidéo à sous-titres incrustés)
    t.synced = true;
    const r = alignShift(t.cues, ref);
    if (r.score >= Math.max(8, 0.2 * r.n) && Math.abs(r.d) > 0.05) {
      t.shift = r.d;
      if (key === curKey) { curShift = r.d; curIdx = -1; curSig = ''; }
      setStatus(`Synchro automatique avec ${SITE === 'crunchyroll' ? 'Crunchyroll' : 'le site'} : ${r.d > 0 ? '+' : ''}${r.d.toFixed(2)} s ✓`, true);
    }
    console.log('[DarumaSub] synchro ' + JSON.stringify(r) + ' ref=' + ref.length + ' ja=' + t.cues.length);
  }
  function setTrack(key, list, label) {
    if (!list.length) return;
    tracks.set(key, { cues: list, label });
    refreshTrack();
  }

  // ---------------------------------------------------------------- Formats de sous-titres
  const toSec = (s) => {
    const p = s.trim().replace(',', '.').split(':').map(Number);
    return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0];
  };
  // Netflix met parfois les lectures entre parenthèses : 漢字（かんじ）
  const cleanText = (s) => s
    .replace(/\{\\[^}]*\}/g, '')                 // balises de style ASS dans les .srt : {\an8}, {\i1}…
    .replace(/<rt>.*?<\/rt>|<rp>.*?<\/rp>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&lrm;|&rlm;/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/[（(][ぁ-ゖァ-ヺー・]+[）)]/g, '')
    // sous-titres pour sourds : noms de personnages （桃屋）, bruits （雨音）, [笑], symboles de voix off / musique
    .replace(/（[^）]{1,20}）|\[[^\]]{1,20}\]|［[^］]{1,20}］|〔[^〕]{1,20}〕/g, '')
    .replace(/[⚟⚞♪♬♫➡→≫《》＜＞〈〉]/g, '')
    .replace(/^[\s～〜ー]+$/, '')
    .replace(/\s*\n\s*/g, ' ')
    .trim();

  function parseVTTorSRT(text) {
    const out = [];
    const blocks = text.replace(/\r/g, '').split(/\n\s*\n/);
    for (const b of blocks) {
      const lines = b.split('\n');
      const i = lines.findIndex((l) => l.includes('-->'));
      if (i < 0) continue;
      const [a, rest] = lines[i].split('-->');
      const start = toSec(a);
      const end = toSec(rest.trim().split(/\s+/)[0]);
      const txt = cleanText(lines.slice(i + 1).join('\n'));
      if (txt && end > start) out.push({ start, end, text: txt });
    }
    return out;
  }

  function parseASS(text) {
    const out = [];
    let fmt = null;
    for (const raw of text.replace(/\r/g, '').split('\n')) {
      const line = raw.trim();
      if (/^Format:/i.test(line) && fmt === null && /Start/.test(line)) {
        fmt = line.slice(7).split(',').map((s) => s.trim().toLowerCase());
      } else if (/^Dialogue:/i.test(line) && fmt) {
        const parts = line.slice(9).split(',');
        const f = Object.fromEntries(fmt.slice(0, -1).map((k, i) => [k, parts[i]]));
        let txt = parts.slice(fmt.length - 1).join(',');
        if (/\\p[1-9]/.test(txt)) continue; // dessins vectoriels
        txt = cleanText(txt.replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' '));
        if (txt) out.push({ start: toSec(f.start), end: toSec(f.end), text: txt });
      }
    }
    return out;
  }

  function finalize(list, rolling) {
    list.sort((a, b) => a.start - b.start);
    // fusionne les lignes affichées en même temps (ASS/VTT multi-lignes)
    const merged = [];
    for (const c of list) {
      const last = merged[merged.length - 1];
      if (last && Math.abs(last.start - c.start) < 0.05 && Math.abs(last.end - c.end) < 0.05) {
        if (!last.text.includes(c.text)) last.text += ' ' + c.text;
      } else merged.push({ ...c });
    }
    // Sous-titres auto-générés YouTube : lignes « déroulantes » qui se chevauchent → une seule à la fois.
    // Ailleurs, deux répliques qui se chevauchent restent affichées ensemble (comme sur le site),
    // sinon la première ne resterait parfois qu'une fraction de seconde à l'écran.
    if (rolling) {
      for (let i = 0; i < merged.length - 1; i++) {
        if (merged[i + 1].start > merged[i].start && merged[i + 1].start < merged[i].end) merged[i].end = merged[i + 1].start;
      }
    }
    return merged.filter((c) => c.end > c.start);
  }

  function parseAny(text, format, rolling) {
    const t = (text || '').trim();
    if (format === 'json3' || t.startsWith('{')) {
      const data = JSON.parse(t);
      const list = [];
      for (const e of data.events || []) {
        if (!e.segs) continue;
        const txt = cleanText(e.segs.map((s) => s.utf8 || '').join(''));
        if (!txt) continue;
        const start = (e.tStartMs || 0) / 1000;
        list.push({ start, end: start + (e.dDurationMs || 3000) / 1000, text: txt });
      }
      return finalize(list, rolling);
    }
    if (format === 'ass' || format === 'ssa' || /^\[Script Info\]/i.test(t)) return finalize(parseASS(t));
    if (t.startsWith('<')) {
      const doc = new DOMParser().parseFromString(t, 'text/xml');
      const list = [];
      for (const p of doc.querySelectorAll('p, text')) {
        const txt = cleanText(p.textContent || '');
        if (!txt) continue;
        const tt = p.getAttribute('t'), d = p.getAttribute('d');
        const start = tt != null ? +tt / 1000 : +p.getAttribute('start');
        const dur = d != null ? +d / 1000 : +(p.getAttribute('dur') || 3);
        list.push({ start, end: start + dur, text: txt });
      }
      return finalize(list);
    }
    return finalize(parseVTTorSRT(t));
  }

  // ---------------------------------------------------------------- Messages des scripts de page
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data) return;
    const m = ev.data;
    if (m.__darumasub === 'dev' && m.type === 'reload') { chrome.runtime.sendMessage({ type: 'darumasub-reload' }); return; }
    if (m.__darumasub === 'dev' && m.type === 'power') { save({ power: !!m.on }); return; }
    if (m.__darumasub === 'dev' && m.type === 'dump') {   // diagnostic : phrases autour du moment présent
      const t = now();
      document.documentElement.dataset.dsDump = JSON.stringify({
        t, offset, key: curKey, n: cues.length, idx: findCue(t),
        near: cues.filter((c) => Math.abs(c.start - t) < 30).map((c) => [+c.start.toFixed(2), +c.end.toFixed(2), c.text.slice(0, 30)]),
        first: cues.slice(0, 3).map((c) => [c.start, c.end, c.text.slice(0, 20)]),
        ref: window.__dsRefInfo,
        match: m.q ? cues.filter((c) => c.text.replace(/\s+/g, '').includes(m.q)).map((c) => [c.start, c.end, c.text.slice(0, 20)]) : undefined,
      });
      return;
    }
    if (m.__darumasub !== 'page') return;
    if (m.type === 'dtime') {                       // Disney+ : vraie position
      dsnPos = m.pos; dsnAt = performance.now();
      return;
    }
    if (m.type === 'video') {                       // YouTube : nouvelle vidéo
      ytKey = null; tokenCache.clear(); refreshTrack();
      setStatus('Recherche des sous-titres japonais…');
      render();
    } else if (m.type === 'status') {
      if (m.state === 'none') {
        nativeNone = true;
        if (!cues.length) setStatus(m.hint
          ? `${m.label} : pas de sous-titres japonais. Glisse un fichier .ass/.srt sur la vidéo (jimaku.cc)`
          : `Pas de sous-titres japonais${m.label ? ' sur ' + m.label : ''} pour cette vidéo`, true);
      } else if (m.state === 'error') setStatus(m.text, true);
      else if (m.state === 'selected') ytMode = m.mode;
    } else if (m.type === 'timedtext') {             // YouTube
      let u;
      try { u = new URL(m.url, location.href); } catch (e) { return; }
      const lang = u.searchParams.get('tlang') || u.searchParams.get('lang') || '';
      if (!/^ja/.test(lang)) return;
      let list = [];
      try { list = parseAny(m.body, 'json3', u.searchParams.get('kind') === 'asr'); } catch (e) { console.warn('[DarumaSub]', e); }
      if (!list.length) return;
      ytKey = u.searchParams.get('v') || 'yt';
      setTrack(ytKey, list, `sous-titres ${ytMode || 'japonais'}`);
    } else if (m.type === 'refsubs') {               // Crunchyroll : piste de référence
      let list = [];
      try { list = parseAny(m.text, m.format); } catch (e) { /* ignore */ }
      window.__dsRefInfo = { locale: m.locale, format: m.format, len: (m.text || '').length, cues: list.length, head: (m.text || '').slice(0, 300), all: m.all };
      if (list.length) { refTracks.set(m.key, list); trySync(m.key); }
    } else if (m.type === 'subtext') {               // Netflix, Disney+, Crunchyroll
      let list = [];
      try { list = parseAny(m.text, m.format); } catch (e) { console.warn('[DarumaSub]', e); }
      if (list.length) setTrack(m.key, list, m.label || '');
      else setStatus(`${m.label || ''} : sous-titres japonais illisibles`, true);
    }
  });
  let ytMode = '';
  let ytWait = null;
  if (SITE === 'youtube') {
    // si la piste est choisie mais rien n'arrive, on redemande au lecteur
    setInterval(() => {
      if (!cues.length && !ytWait) ytWait = setTimeout(() => { ytWait = null; if (!cues.length) window.postMessage({ __darumasub: 'content', type: 'retry' }, '*'); }, 6000);
    }, 3000);
  }

  // ---------------------------------------------------------------- Jimaku : recherche automatique
  // Pour les sites sans piste japonaise (ADN, Crunchyroll…), on devine le titre et l'épisode
  // depuis la page, puis le service worker cherche le fichier sur jimaku.cc.
  const txt = (sel) => { const el = document.querySelector(sel); return el ? el.textContent.trim() : ''; };
  function detectEpisode() {
    const title = document.title || '';
    const body = (document.body && document.body.innerText || '').slice(0, 6000);
    let series = '', episode = 0, season = 1;
    if (SITE === 'adn') {
      series = title.split(' - ')[0];
      const m = body.match(/Saison\s*(\d+)\s*[-–·]\s*[ÉE]pisode\s*(\d+)/i) || title.match(/()[ÉE]pisode\s*(\d+)/i);
      if (m) { season = +m[1] || 1; episode = +m[2]; }
    } else if (SITE === 'crunchyroll') {
      series = txt('a[href*="/series/"] h4') || txt('[data-t="show-title-link"]') || title.split(/ Saison | - /)[0];
      const h = txt('h1');
      const m = h.match(/^E(\d+)/) || body.match(/\bE(\d+)\s*-/);
      if (m) episode = +m[1];
      const s = title.match(/Saison\s*(\d+)/i);
      if (s) season = +s[1];
    } else if (SITE === 'netflix') {
      series = txt('[data-uia="video-title"] h4') || txt('[data-uia="video-title"]');
      const m = (txt('[data-uia="video-title"]') || '').match(/[ÉE]p?\.?\s*(\d+)/);
      if (m) episode = +m[1];
    } else {
      series = title.replace(/\s*[|–-]\s*(Disney\+|Regardez.*)$/i, '');
    }
    series = series.replace(/\s*\((VOSTFR|VF|VOST)\)\s*/gi, ' ').trim();
    return series ? { title: series, episode, season } : null;
  }

  const jimakuTried = new Set();
  let nativeNone = false;          // le site a dit « pas de piste japonaise »
  let videoSince = 0;
  const JIMAKU_MSG = {
    nokey: 'Sous-titres auto : ajoute ta clé Jimaku (icône 字 → Réglages), ou glisse un fichier .srt/.ass',
    badkey: 'Clé Jimaku refusée : vérifie-la dans les réglages (icône 字)',
    network: 'Jimaku injoignable pour le moment : réessaie plus tard ou glisse un fichier',
    download: 'Jimaku : téléchargement impossible',
  };
  function maybeJimaku() {
    if (SITE === 'youtube' || cues.length || !video()) return;
    if (SITE === 'disney' && !/\/play\//.test(location.pathname)) return;
    if (!videoSince) videoSince = Date.now();
    const waited = Date.now() - videoSince;
    // ADN n'a jamais de piste japonaise ; ailleurs on attend que le site dise « aucune » (ou 12 s)
    const ready = SITE === 'adn' ? waited > 2500 : (nativeNone || waited > 12000);
    if (!ready || jimakuTried.has(location.href)) return;
    const ep = detectEpisode();
    if (!ep) return;
    jimakuTried.add(location.href);
    const key = activeKey();
    setStatus(`Recherche des sous-titres japonais sur Jimaku : ${ep.title}${ep.episode ? ' · épisode ' + ep.episode : ''}…`, true);
    chrome.runtime.sendMessage({ type: 'jimaku-find', ...ep }, (res) => {
      if (chrome.runtime.lastError || !res) { setStatus(JIMAKU_MSG.network, true); return; }
      if (res.error) {
        const m = res.error === 'notfound' ? `Jimaku : « ${ep.title} » introuvable. Glisse un fichier .srt/.ass sur la vidéo`
          : res.error === 'noepisode' ? `Jimaku : pas encore de fichier pour l'épisode ${ep.episode} de ${res.entry}`
          : JIMAKU_MSG[res.error] || JIMAKU_MSG.network;
        setStatus(m, true);
        return;
      }
      let list = [];
      try { list = parseAny(res.text, (res.name.match(/\.(\w+)$/) || [])[1]); } catch (e) { /* ignore */ }
      if (!list.length) { setStatus(`Jimaku : fichier illisible (${res.name})`, true); return; }
      tracks.set(key, { cues: list, label: `Jimaku · ${res.entry} · ${res.name}`, fromJimaku: true, series: 'jimaku:' + res.entry });
      refreshTrack();
      setStatus(`日本語 ✓ Jimaku · ${res.name} — décalage : [ et ]`, true);
      trySync(key);
    });
  }

  // ---------------------------------------------------------------- Fichier glissé-déposé
  const SUB_EXT = /\.(srt|vtt|ass|ssa)$/i;
  function loadFile(file) {
    const r = new FileReader();
    r.onload = () => {
      let list = [];
      const ext = (file.name.match(SUB_EXT) || [])[1] || '';
      try { list = parseAny(String(r.result), ext.toLowerCase()); } catch (e) { /* ignore */ }
      if (!list.length) { setStatus(`Fichier illisible : ${file.name}`, true); return; }
      fileTrack = { href: location.href, cues: list, label: `fichier ${file.name}`,
        series: 'file:' + file.name.replace(/\.[^.]+$/, '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/\d+/g, '#').trim() };
      offset = 0; curSeries = null;
      refreshTrack();
      setStatus(`日本語 ✓ ${file.name} (${list.length} phrases) · décalage : [ et ]`, true);
    };
    r.readAsText(file);
  }
  window.addEventListener('dragover', (e) => {
    if (e.dataTransfer && [...e.dataTransfer.items].some((i) => i.kind === 'file')) e.preventDefault();
  }, true);
  window.addEventListener('drop', (e) => {
    const f = e.dataTransfer && [...e.dataTransfer.files].find((x) => SUB_EXT.test(x.name));
    if (!f || !video() || !isOn()) return;
    e.preventDefault(); e.stopPropagation();
    loadFile(f);
  }, true);
  function pickFile() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.srt,.vtt,.ass,.ssa';
    inp.onchange = () => inp.files[0] && loadFile(inp.files[0]);
    inp.click();
  }

  // ---------------------------------------------------------------- Lecteur vidéo (selon le site)
  function deepVideos(root, acc = []) {
    for (const v of root.querySelectorAll('video')) acc.push(v);
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) deepVideos(el.shadowRoot, acc);
    return acc;
  }
  let cachedVideo = null;
  let lastScan = 0;
  function video() {
    if (SITE === 'youtube') return document.querySelector('#movie_player video.html5-main-video, #movie_player video');
    const now = Date.now();
    if (cachedVideo && cachedVideo.isConnected && now - lastScan < 2000) return cachedVideo;
    lastScan = now;
    let best = null, area = 0;
    for (const v of deepVideos(document)) {
      const r = v.getBoundingClientRect();
      if (r.width * r.height > area) { area = r.width * r.height; best = v; }
    }
    cachedVideo = best;
    return best;
  }
  // Disney+ remet le compteur de la vidéo à zéro à l'endroit où l'on reprend l'épisode (et change
  // de base après un saut) : hook-disney.js envoie la vraie position toutes les 300 ms et on
  // l'extrapole entre deux messages. Juste après un saut, on attend la position suivante.
  let dsnPos = null, dsnAt = 0, dsnStaleUntil = 0;
  function disneyNow(v) {
    if (dsnPos === null) return null;
    const run = v && !v.paused ? (performance.now() - dsnAt) / 1000 * (v.playbackRate || 1) : 0;
    return dsnPos + Math.min(run, 1);
  }
  const now = () => {
    const v = video();
    if (!v) return 0;
    if (SITE === 'disney') { const d = disneyNow(v); return (d === null ? v.currentTime : d) - offset + curShift; }
    return v.currentTime - offset + curShift;
  };
  function seek(t) {
    const target = Math.max(0, t + offset - curShift);
    if (SITE === 'disney') dsnStaleUntil = performance.now() + 900;
    if (SITE === 'netflix' || SITE === 'disney') window.postMessage({ __darumasub: 'content', type: 'seek', time: target }, '*');
    else { const v = video(); if (v) v.currentTime = target; }
  }
  function pause() {
    if (SITE === 'netflix') window.postMessage({ __darumasub: 'content', type: 'pause' }, '*');
    else { const v = video(); if (v) v.pause(); }
  }
  function play() {
    if (SITE === 'netflix') window.postMessage({ __darumasub: 'content', type: 'play' }, '*');
    else { const v = video(); if (v) v.play(); }
  }

  // ---------------------------------------------------------------- Tokeniseur (kuromoji)
  let tokenizer = null;
  let tokenizerLoading = false;
  function loadTokenizer() {
    if (tokenizer || tokenizerLoading) return;
    tokenizerLoading = true;
    kuromoji.builder({ dicPath: chrome.runtime.getURL('lib/kuromoji-dict/') }).build((err, t) => {
      tokenizerLoading = false;
      if (err) { console.error('[DarumaSub] kuromoji', err); return; }
      tokenizer = t; tokenCache.clear(); curIdx = -1; curSig = '';
    });
  }
  const KANJI = /[㐀-鿿豈-﫿々]/;
  const isKana = (c) => /[぀-ヿ]/.test(c);
  const kataToHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  function tokenize(text) {
    if (tokenCache.has(text)) return tokenCache.get(text);
    const toks = tokenizer
      ? tokenizer.tokenize(text).map((t) => ({
        s: t.surface_form,
        base: t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form,
        read: t.reading && t.reading !== '*' ? kataToHira(t.reading) : '',
        pos: t.pos,
      }))
      : [{ s: text, base: text, read: '', pos: '' }];
    tokenCache.set(text, toks);
    return toks;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function rubyHTML(surface, reading) {
    if (!S.furigana || !reading || !KANJI.test(surface) || kataToHira(surface) === reading) return esc(surface);
    let s = surface, r = reading, pre = '', post = '';
    while (s.length > 1 && r.length > 1 && isKana(s[s.length - 1]) && kataToHira(s[s.length - 1]) === r[r.length - 1]) {
      post = s[s.length - 1] + post; s = s.slice(0, -1); r = r.slice(0, -1);
    }
    while (s.length > 1 && r.length > 1 && isKana(s[0]) && kataToHira(s[0]) === r[0]) {
      pre += s[0]; s = s.slice(1); r = r.slice(1);
    }
    return `${esc(pre)}<ruby>${esc(s)}<rt>${esc(r)}</rt></ruby>${esc(post)}`;
  }

  // ---------------------------------------------------------------- Dictionnaire intégré
  const idxCache = new Map();
  const entCache = new Map();
  const getJSON = (path, cache) => {
    if (!cache.has(path)) cache.set(path, fetch(chrome.runtime.getURL(path)).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
    return cache.get(path);
  };
  async function lookupKey(word) {
    if (!word) return null;
    const idx = await getJSON(`dict/idx/${word.codePointAt(0).toString(16)}.json`, idxCache);
    const ids = idx[word];
    if (!ids) return null;
    const out = [];
    for (const id of ids.slice(0, 3)) {
      const bucket = await getJSON(`dict/ent/${Math.floor(id / 400)}.json`, entCache);
      if (bucket[id]) out.push(bucket[id]);
    }
    return out.length ? out : null;
  }
  async function lookupAt(toks, i) {
    for (let n = Math.min(4, toks.length - i); n >= 2; n--) {
      const w = toks.slice(i, i + n).map((t) => t.s).join('');
      const r = await lookupKey(w);
      if (r) return { word: w, len: n, entries: r };
    }
    for (const w of [toks[i].base, toks[i].s]) {
      const r = await lookupKey(w);
      if (r) return { word: w, len: 1, entries: r };
    }
    return { word: toks[i].s, len: 1, entries: null };
  }

  // ---------------------------------------------------------------- Interface
  let root, line, popup, bar, statusEl;
  const floating = SITE !== 'youtube';
  function container() {
    if (!floating) return document.getElementById('movie_player');
    const fs = document.fullscreenElement;
    if (!fs || fs.tagName === 'VIDEO') return document.body;
    // élément plein écran avec shadow DOM (Disney+) : un enfant normal ne serait pas affiché,
    // on se place dans son shadow root et on y ajoute notre feuille de style
    if (fs.shadowRoot) {
      if (!fs.shadowRoot.querySelector('link[data-darumasub]')) {
        const l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = chrome.runtime.getURL('overlay.css'); l.dataset.darumasub = '1';
        fs.shadowRoot.appendChild(l);
      }
      return fs.shadowRoot;
    }
    return fs;
  }

  function ensureUI() {
    const parent = container();
    if (!parent || (floating && !video())) return false;
    if (root && root.parentNode === parent) return true;
    if (root) { parent.appendChild(root); return true; }   // ex. passage en plein écran
    root = document.createElement('div');
    root.className = 'ds-root' + (floating ? ' ds-floating' : '');
    root.innerHTML = `
      <div class="ds-bar">
        <span class="ds-brand">達磨 DarumaSub</span>
        <span class="ds-status"></span>
        <button data-k="furigana" title="Furigana (Y)">ふりがな</button>
        <button data-k="autoPause" title="Pause à la fin de chaque phrase (A)">Pause auto</button>
        <button data-k="hoverPause" title="Pause quand la souris est sur la phrase">Pause survol</button>
        <button data-k="blur" title="Flouter la phrase pour travailler l'écoute (B)">Flou</button>
        <button data-a="loop" title="Répéter la phrase en boucle (R)">Boucle</button>
        <button data-a="smaller" title="Texte plus petit">A−</button>
        <button data-a="bigger" title="Texte plus grand">A+</button>
        <button data-a="file" title="Charger un fichier .srt / .vtt / .ass">📂</button>
        <button data-k="enabled" title="Masquer / afficher les sous-titres (H)">👁</button>
        <button data-a="power" title="Désactiver DarumaSub partout (réactiver : icône 字 ou Alt+Maj+D)">⏻</button>
      </div>
      <div class="ds-line" lang="ja"></div>
      <div class="ds-popup" lang="ja"></div>`;
    parent.appendChild(root);
    line = root.querySelector('.ds-line');
    popup = root.querySelector('.ds-popup');
    bar = root.querySelector('.ds-bar');
    statusEl = root.querySelector('.ds-status');
    if (statusText) statusEl.textContent = statusText;
    bar.addEventListener('click', onBarClick, true);
    for (const el of [bar, line, popup]) {
      for (const evt of ['mousedown', 'mouseup', 'click', 'dblclick', 'pointerdown', 'pointerup']) el.addEventListener(evt, (e) => e.stopPropagation());
    }
    line.addEventListener('mouseenter', onLineEnter);
    line.addEventListener('mouseleave', onLineLeave);
    line.addEventListener('mouseover', onTokOver);
    popup.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    popup.addEventListener('mouseleave', onLineLeave);
    if (!floating) new ResizeObserver(sizeText).observe(parent);
    sizeText();
    applySettings();
    return true;
  }

  let lastH = 0;
  function sizeText(h) {
    if (!root) return;
    const height = typeof h === 'number' ? h : (floating ? lastH : container().clientHeight);
    const px = Math.max(16, Math.min(64, height * 0.06 * (S.scale || 1)));
    root.style.setProperty('--ds-font', `${px}px`);
  }
  // Mode flottant : le calque suit le rectangle de la vidéo
  function placeFloating() {
    const v = video();
    if (!floating || !root || !v) return;
    const r = v.getBoundingClientRect();
    Object.assign(root.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    if (Math.abs(r.height - lastH) > 1) { lastH = r.height; sizeText(r.height); }
  }
  if (floating) {
    // la barre apparaît quand la souris bouge sur la vidéo
    let barTimer = null;
    window.addEventListener('mousemove', (e) => {
      if (!root) return;
      const r = root.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        root.classList.add('ds-hover');
        clearTimeout(barTimer);
        barTimer = setTimeout(() => root && root.classList.remove('ds-hover'), 2500);
      }
    }, true);
    document.addEventListener('fullscreenchange', () => { ensureUI(); placeFloating(); });
  }

  let statusTimer = null;
  let statusText = '';
  function setStatus(text, flash) {
    statusText = text;
    if (!ensureUI()) return;
    statusEl.textContent = text;
    if (flash) {
      root.classList.add('ds-show-bar');
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => root && root.classList.remove('ds-show-bar'), 4500);
    }
  }

  function applySettings() {
    applyPower();
    if (!root) return;
    root.classList.toggle('ds-blur', !!S.blur);
    root.classList.toggle('ds-hidden', !S.enabled);
    for (const b of bar.querySelectorAll('button[data-k]')) b.classList.toggle('on', !!S[b.dataset.k]);
    bar.querySelector('[data-a="loop"]').classList.toggle('on', !!loopCue);
    sizeText();
    curIdx = -1; curSig = '';
  }

  function onBarClick(e) {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.k) save({ [b.dataset.k]: !S[b.dataset.k] });
    else if (b.dataset.a === 'loop') toggleLoop();
    else if (b.dataset.a === 'bigger') save({ scale: Math.min(2, +(S.scale + 0.1).toFixed(2)) });
    else if (b.dataset.a === 'smaller') save({ scale: Math.max(0.5, +(S.scale - 0.1).toFixed(2)) });
    else if (b.dataset.a === 'file') pickFile();
    else if (b.dataset.a === 'power') save({ power: false });
  }

  let curSig = '', curAct = [];
  function render() {
    if (!ensureUI()) return;
    hidePopup();
    const act = curAct.filter((i) => cues[i]);
    if (!act.length) { line.innerHTML = ''; line.classList.remove('has'); return; }
    line.innerHTML = act.map((c) => `<div class="ds-row" data-c="${c}">` + tokenize(cues[c].text)
      .map((t, i) => `<span class="ds-tok" data-i="${i}">${rubyHTML(t.s, t.read)}</span>`).join('') + '</div>').join('');
    line.classList.add('has');
  }

  // ---------------------------------------------------------------- Survol : pause + dictionnaire
  let hideTimer = null;
  let hoverSeq = 0;
  function onLineEnter() {
    clearTimeout(hideTimer);
    const v = video();
    if (S.hoverPause && v && !v.paused) { pause(); pausedByHover = true; }
  }
  function onLineLeave(e) {
    if (e && e.relatedTarget && (line.contains(e.relatedTarget) || popup.contains(e.relatedTarget))) return;
    hideTimer = setTimeout(() => {
      hidePopup();
      const v = video();
      if (pausedByHover && v && v.paused) play();
      pausedByHover = false;
    }, 250);
  }
  function hidePopup() {
    if (!popup) return;
    popup.classList.remove('show');
    for (const el of line.querySelectorAll('.ds-tok.hl')) el.classList.remove('hl');
  }
  async function onTokOver(e) {
    const el = e.target.closest('.ds-tok');
    const row = el && el.closest('.ds-row');
    if (!row || !cues[+row.dataset.c]) return;
    const toks = tokenize(cues[+row.dataset.c].text);
    const i = +el.dataset.i;
    if (!toks[i] || !/[぀-ヿ㐀-鿿豈-﫿々ー]/.test(toks[i].s)) return;
    const seq = ++hoverSeq;
    const res = await lookupAt(toks, i);
    if (seq !== hoverSeq) return;
    for (const x of line.querySelectorAll('.ds-tok.hl')) x.classList.remove('hl');
    for (let j = i; j < i + res.len; j++) {
      const t = row.querySelector(`.ds-tok[data-i="${j}"]`);
      if (t) t.classList.add('hl');
    }
    popup.innerHTML = popupHTML(res, toks[i]);
    popup.classList.add('show');
    const pr = root.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const w = popup.offsetWidth;
    let left = r.left - pr.left + r.width / 2 - w / 2;
    left = Math.max(8, Math.min(pr.width - w - 8, left));
    popup.style.left = `${left}px`;
    popup.style.bottom = `${pr.bottom - r.top + 10}px`;
  }
  function popupHTML(res, tok) {
    if (!res.entries) {
      return `<div class="ds-w">${esc(res.word)}</div>
        ${tok.read ? `<div class="ds-r">${esc(tok.read)}</div>` : ''}
        <div class="ds-none">Pas trouvé dans le dictionnaire${tok.pos ? ` · ${esc(tok.pos)}` : ''}</div>`;
    }
    return res.entries.map((e, n) => {
      const head = e.k.length ? e.k[0] : e.r[0];
      const senses = e.s.slice(0, n === 0 ? 4 : 2).map((s) => {
        const fr = s.fr ? `<span class="fr">${esc(s.fr.join(', '))}</span>` : '';
        const en = !s.fr && s.en ? `<span class="en">${esc(s.en.join(', '))}</span>` : '';
        return `<li>${s.p ? `<span class="pos">${esc(s.p)}</span>` : ''}${fr}${en}</li>`;
      }).join('');
      return `<div class="ds-entry">
        <div class="ds-head"><span class="ds-w">${esc(head)}</span>
          ${e.k.length ? `<span class="ds-r">${esc(e.r[0])}</span>` : ''}
          ${e.c ? '<span class="ds-common">courant</span>' : ''}</div>
        <ol>${senses}</ol></div>`;
    }).join('');
  }

  // ---------------------------------------------------------------- Boucle de lecture
  function lastStarted(t) {
    let lo = 0, hi = cues.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cues[mid].start <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return ans;
  }
  // répliques affichées à l'instant t (au plus 2, la plus récente en dernier)
  function activeCues(t) {
    const out = [];
    for (let i = lastStarted(t); i >= 0 && out.length < 2 && t - cues[i].start < 30; i--) if (t < cues[i].end) out.unshift(i);
    return out;
  }
  function findCue(t) { const a = activeCues(t); return a.length ? a[a.length - 1] : -1; }
  // Disney+ dessine ses sous-titres dans un "shadow DOM" que notre CSS n'atteint pas
  let shadowScan = 0;
  let shadowSubs = [];
  function hideShadowSubs(hide) {
    if (Date.now() - shadowScan > 1500) {
      shadowScan = Date.now();
      shadowSubs = [];
      const walk = (r) => {
        for (const el of r.querySelectorAll('*')) {
          if (el.tagName === 'TIMED-TEXT-OVERRIDE-REGION' || (el.classList && (el.classList.contains('hive-subtitle-renderer-wrapper')
            || el.classList.contains('dss-subtitle-renderer-wrapper') || el.classList.contains('timed-text-override-region')))) shadowSubs.push(el);
          if (el.shadowRoot) walk(el.shadowRoot);
        }
      };
      walk(document);
    }
    for (const el of shadowSubs) el.style.visibility = hide ? 'hidden' : '';
  }

  let lastHref = location.href;
  function tick() {
    if (location.href !== lastHref) { lastHref = location.href; offset = 0; curSeries = null; nativeNone = false; videoSince = 0; }
    if (!isOn()) return;   // DarumaSub désactivé : on ne touche plus à rien
    maybeJimaku();
    if (activeKey() !== curKey) refreshTrack();
    if (floating) { if (ensureUI()) placeFloating(); }
    if (SITE === 'disney') hideShadowSubs(cues.length > 0 && S.enabled);
    const v = video();
    if (!v || !cues.length) {
      if (curIdx !== -1 || curAct.length) { curIdx = -1; curSig = ''; curAct = []; render(); }
      return;
    }
    if (SITE === 'disney' && performance.now() < dsnStaleUntil) return;   // saut en cours
    const t = now();
    if (loopCue && (t >= loopCue.end || t < loopCue.start - 0.5)) { seek(loopCue.start); return; }
    const prev = cues[curIdx];
    if (S.autoPause && !loopCue && prev && autoPausedIdx !== curIdx && t >= prev.end - 0.08 && t < prev.end + 0.5 && !v.paused) {
      autoPausedIdx = curIdx;
      pause();
      return;
    }
    const act = activeCues(t);
    const sig = act.join(',');
    if (sig !== curSig || (line && !line.childElementCount && act.length)) { curSig = sig; curIdx = act.length ? act[act.length - 1] : -1; curAct = act; render(); }
  }
  setInterval(tick, 80);

  function seekTo(i) {
    if (!cues.length) return;
    i = Math.max(0, Math.min(cues.length - 1, i));
    seek(cues[i].start + 0.01);
    autoPausedIdx = -1;
    if (loopCue) loopCue = cues[i];
  }
  function nearestIdx() {
    const t = now();
    let i = findCue(t);
    if (i < 0) { i = cues.findIndex((c) => c.start > t) - 1; if (i < -1) i = cues.length - 1; }
    return i;
  }
  function toggleLoop() {
    if (loopCue) loopCue = null;
    else { const i = nearestIdx(); loopCue = cues[Math.max(0, i)] || null; }
    applySettings();
    setStatus(loopCue ? 'Boucle sur la phrase ✓ (R pour arrêter)' : 'Boucle arrêtée', true);
  }

  // ---------------------------------------------------------------- Raccourcis clavier
  window.addEventListener('keydown', (e) => {
    if (!isOn() || !cues.length || e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target;
    if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
    const v = video();
    let handled = true;
    switch (e.key) {
      case 'ArrowLeft': {
        const i = nearestIdx();
        const c = cues[i];
        seekTo(c && now() - c.start > 1 ? i : i - 1);
        break;
      }
      case 'ArrowRight': seekTo(nearestIdx() + 1); break;
      case 's': case 'S': seekTo(Math.max(0, nearestIdx())); if (v && v.paused) play(); break;
      case 'r': case 'R': toggleLoop(); break;
      case 'a': case 'A': save({ autoPause: !S.autoPause }); setStatus(S.autoPause ? 'Pause auto ✓' : 'Pause auto désactivée', true); break;
      case 'b': case 'B': save({ blur: !S.blur }); setStatus(S.blur ? 'Flou ✓ (survole pour lire)' : 'Flou désactivé', true); break;
      case 'y': case 'Y': save({ furigana: !S.furigana }); setStatus(S.furigana ? 'Furigana ✓' : 'Furigana masqués', true); break;
      case 'h': case 'H': save({ enabled: !S.enabled }); break;
      case '[': case ']': case '{': case '}': {
        const step = e.key === '{' || e.key === '}' ? 0.1 : 0.5;
        offset += (e.key === '[' || e.key === '{') ? -step : step;
        offset = Math.round(offset * 100) / 100;
        curIdx = -1; curSig = '';
        if (curSeries) {
          seriesOffsets[curSeries] = offset;
          chrome.storage.local.set({ seriesOffsets });
        }
        setStatus(`Sous-titres ${offset < 0 ? 'plus tôt' : offset > 0 ? 'plus tard' : 'à l’heure'} : ${offset > 0 ? '+' : ''}${offset.toFixed(2)} s${curSeries ? ' (mémorisé pour la série)' : ''}`, true);
        break;
      }
      default: handled = false;
    }
    if (handled) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  document.documentElement.classList.add(`ds-site-${SITE}`);
  if (!floating) {
    const boot = setInterval(() => { if (ensureUI()) clearInterval(boot); }, 500);
    setInterval(ensureUI, 2000); // YouTube peut recréer le lecteur
  }
})();
