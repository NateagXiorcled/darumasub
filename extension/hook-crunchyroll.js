// DarumaSub — Crunchyroll (monde "MAIN").
// Le lecteur reçoit une réponse "play" qui liste les sous-titres par langue (format ASS/VTT).
// Peu d'animés ont une piste japonaise : sinon, il suffit de glisser un fichier .ass/.srt sur la vidéo.
(() => {
  if (window.__darumasubCR) return;
  window.__darumasubCR = true;
  const post = (msg) => window.postMessage({ __darumasub: 'page', ...msg }, '*');
  const done = new Set();

  function collect(obj) {
    // { subtitles: { "ja-JP": { url, format } } } ou { captions: {...} } ou tableaux équivalents
    const out = [];
    for (const field of ['subtitles', 'captions', 'closed_captions']) {
      const v = obj && obj[field];
      if (!v) continue;
      const list = Array.isArray(v) ? v : Object.entries(v).map(([k, x]) => ({ locale: k, ...x }));
      for (const s of list) {
        const loc = s.locale || s.language || '';
        if (s.url) out.push({ locale: loc, url: s.url, format: (s.format || '').toLowerCase(), cc: field !== 'subtitles' });
      }
    }
    return out;
  }

  async function onJSON(url, body) {
    if (!body || body[0] !== '{' || !/"(subtitles|captions)"/.test(body)) return;
    let obj;
    try { obj = JSON.parse(body); } catch (e) { return; }
    const all = collect(obj);
    if (!all.length) return;
    const key = location.pathname;
    const ja = all.filter((s) => /^ja/i.test(s.locale)).sort((a, b) => a.cc - b.cc)[0];
    if (!ja) {
      post({ type: 'status', state: 'none', key, label: 'Crunchyroll', hint: true });
      // Piste de référence (parfaitement calée sur la vidéo) pour aligner automatiquement
      // le fichier Jimaku : français, sinon anglais, sinon n'importe laquelle.
      const ref = all.find((s) => /^fr/i.test(s.locale) && !s.cc) || all.find((s) => /^en/i.test(s.locale) && !s.cc)
        || all.find((s) => !s.cc) || all[0];
      if (ref && !done.has('ref:' + ref.url)) {
        done.add('ref:' + ref.url);
        origFetch(ref.url).then((r) => r.text()).then((text) => {
          post({ type: 'refsubs', key, format: ref.format || (/\.vtt/.test(ref.url) ? 'vtt' : 'ass'), text, locale: ref.locale,
            all: all.map((s) => s.locale + (s.cc ? '(cc)' : '') + ':' + (s.format || '')) });
        }).catch(() => done.delete('ref:' + ref.url));
      }
      return;
    }
    if (done.has(ja.url)) return;
    done.add(ja.url);
    try {
      const text = await origFetch(ja.url).then((r) => r.text());
      const format = ja.format || (/\.vtt/.test(ja.url) ? 'vtt' : 'ass');
      post({ type: 'subtext', key, format, text, label: 'Crunchyroll' });
    } catch (e) {
      done.delete(ja.url);
    }
  }

  const origFetch = window.fetch;
  window.fetch = function (input) {
    const url = typeof input === 'string' ? input : input && input.url;
    const p = origFetch.apply(this, arguments);
    if (url && /play|playback|streams/.test(url)) p.then((r) => r.clone().text()).then((b) => onJSON(url, b)).catch(() => {});
    return p;
  };
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, url) {
    if (/play|playback|streams/.test(String(url))) {
      this.addEventListener('load', () => {
        try { if (this.responseType === '' || this.responseType === 'text') onJSON(String(url), this.responseText); } catch (e) { /* ignore */ }
      });
    }
    return origOpen.apply(this, arguments);
  };
})();
