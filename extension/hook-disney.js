// DarumaSub — Disney+ (monde "MAIN").
// Disney+ diffuse en HLS : la playlist principale (.m3u8) liste les pistes de sous-titres.
// On prend la piste japonaise, puis on télécharge et assemble ses morceaux WebVTT.
(() => {
  if (window.__darumasubDisney) return;
  window.__darumasubDisney = true;
  const post = (msg) => window.postMessage({ __darumasub: 'page', ...msg }, '*');
  const handled = new Set();

  const attrs = (line) => {
    const o = {};
    line.replace(/([A-Z0-9-]+)=("([^"]*)"|[^,]*)/g, (_, k, v, q) => { o[k] = q !== undefined ? q : v; });
    return o;
  };

  async function onPlaylist(url, body) {
    if (!body.includes('TYPE=SUBTITLES')) return;
    const subs = body.split('\n').filter((l) => l.startsWith('#EXT-X-MEDIA:') && l.includes('TYPE=SUBTITLES')).map(attrs);
    const ja = subs.filter((s) => /^ja/i.test(s.LANGUAGE || ''));
    const key = (location.pathname.match(/\/play\/([\w-]+)/) || [])[1] || location.pathname;
    if (!ja.length) {
      post({ type: 'status', state: 'none', key, label: 'Disney+' });
      return;
    }
    // pour apprendre, la piste [CC] est la meilleure : elle transcrit TOUT ce qui est dit
    // (la piste normale ne traduit que les dialogues étrangers). Jamais la piste "forcée".
    const notForced = ja.filter((s) => s.FORCED !== 'YES' && !/forced/i.test(s.NAME || ''));
    const isCC = (s) => /transcribes-spoken-dialog|describes-music-and-sound/.test(s.CHARACTERISTICS || '') || /\bCC\b|SDH/i.test(s.NAME || '');
    const pick = notForced.find(isCC) || notForced[0] || ja[0];
    const listUrl = new URL(pick.URI, url).href;
    if (handled.has(listUrl)) return;
    handled.add(listUrl);
    try {
      const media = await origFetch(listUrl).then((r) => r.text());
      const segs = media.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => new URL(l, listUrl).href);
      const parts = new Array(segs.length);
      let next = 0;
      const worker = async () => {
        while (next < segs.length) {
          const i = next++;
          parts[i] = await origFetch(segs[i]).then((r) => r.text()).catch(() => '');
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
      post({ type: 'subtext', key, format: 'vtt', text: parts.join('\n\n'), label: 'Disney+' });
    } catch (e) {
      handled.delete(listUrl);
      post({ type: 'status', state: 'error', key, text: 'Disney+ : téléchargement des sous-titres impossible' });
    }
  }

  const origFetch = window.fetch;
  window.fetch = function (input) {
    const url = typeof input === 'string' ? input : input && input.url;
    const p = origFetch.apply(this, arguments);
    if (url && url.includes('.m3u8')) p.then((r) => r.clone().text()).then((b) => onPlaylist(url, b)).catch(() => {});
    return p;
  };
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, url) {
    if (String(url).includes('.m3u8')) {
      this.addEventListener('load', () => {
        try { if (this.responseType === '' || this.responseType === 'text') onPlaylist(String(url), this.responseText); } catch (e) { /* ignore */ }
      });
    }
    return origOpen.apply(this, arguments);
  };

  // Position réelle dans l'épisode : Disney+ remet le compteur de la vidéo à zéro à l'endroit
  // où l'on reprend, mais son lecteur connaît la vraie position (timeline.info.playheadPositionMs).
  const mp = () => { const p = document.querySelector('disney-web-player'); return p && p.mediaPlayer; };
  setInterval(() => {
    try {
      const m = mp();
      const info = m && m.timeline && m.timeline.info;
      if (info && isFinite(info.playheadPositionMs)) post({ type: 'dtime', pos: info.playheadPositionMs / 1000 });
    } catch (e) { /* ignore */ }
  }, 300);
  // Sauts commandés par DarumaSub (← → S R) : via l'API du lecteur, qui refuse video.currentTime
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.__darumasub !== 'content') return;
    const m = mp();
    if (!m) return;
    try {
      if (ev.data.type === 'seek') m.seek(Math.round(ev.data.time * 1000));
      else if (ev.data.type === 'pause' && m.pause) m.pause();
      else if (ev.data.type === 'play' && m.play) m.play();
    } catch (e) { /* ignore */ }
  });
})();
