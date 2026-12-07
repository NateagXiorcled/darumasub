// DarumaSub — script exécuté dans la page YouTube (monde "MAIN").
// 1) Intercepte les sous-titres que le lecteur YouTube télécharge lui-même (/api/timedtext).
// 2) Demande au lecteur de charger la piste japonaise (manuelle > auto-générée > traduction auto).
(() => {
  if (window.__darumasubHook) return;
  window.__darumasubHook = true;

  const post = (msg) => window.postMessage({ __darumasub: 'page', ...msg }, '*');
  const isTimedText = (url) => typeof url === 'string' && url.includes('/api/timedtext');

  // --- Interception fetch ---
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input && input.url;
    const p = origFetch.apply(this, arguments);
    if (isTimedText(url)) {
      p.then((r) => r.clone().text()).then((body) => post({ type: 'timedtext', url, body })).catch(() => {});
    }
    return p;
  };

  // --- Interception XHR ---
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__dsUrl = String(url);
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    if (isTimedText(this.__dsUrl)) {
      this.addEventListener('load', () => {
        try {
          const body = this.responseType === '' || this.responseType === 'text' ? this.responseText : '';
          if (body) post({ type: 'timedtext', url: this.__dsUrl, body });
        } catch (e) { /* ignore */ }
      });
    }
    return origSend.apply(this, arguments);
  };

  // --- Sélection automatique de la piste japonaise ---
  const player = () => document.getElementById('movie_player');
  let lastVideo = null;
  let attempts = 0;
  let done = false;
  let power = null;     // null tant que content.js n'a pas donné l'état (on ne touche à rien avant)
  let changed = null;   // { vid, prev } : piste d'origine, remise si on désactive DarumaSub
  let offChecks = 0;

  function pickTrack(pr) {
    const r = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer;
    const tracks = (r && r.captionTracks) || [];
    const ja = tracks.filter((t) => /^ja/.test(t.languageCode));
    const manual = ja.find((t) => t.kind !== 'asr');
    if (manual) return { spec: { languageCode: manual.languageCode }, mode: 'officiels' };
    const asr = ja.find((t) => t.kind === 'asr');
    if (asr) return { spec: { languageCode: asr.languageCode, kind: 'asr' }, mode: 'auto-générés' };
    if (tracks.length) {
      const base = tracks.find((t) => t.kind !== 'asr') || tracks[0];
      const canTranslate = (r.translationLanguages || []).some((l) => /^ja/.test(l.languageCode));
      if (canTranslate) {
        const spec = { languageCode: base.languageCode, translationLanguage: { languageCode: 'ja' } };
        if (base.kind === 'asr') spec.kind = 'asr';
        return { spec, mode: 'traduits automatiquement' };
      }
    }
    return null;
  }

  function tryEnable() {
    const p = player();
    if (!p || typeof p.getPlayerResponse !== 'function') return false;
    const pr = p.getPlayerResponse();
    if (!pr || !pr.videoDetails) return false;
    const choice = pickTrack(pr);
    if (!choice) {
      post({ type: 'status', state: 'none' });
      return true;
    }
    try {
      const vid = (p.getVideoData() || {}).video_id;
      if (!changed || changed.vid !== vid) {
        let prev = null;
        try { const cur = p.getOption('captions', 'track'); prev = cur && cur.languageCode ? JSON.parse(JSON.stringify(cur)) : null; } catch (e) { /* ignore */ }
        changed = { vid, prev };
      }
      p.loadModule && p.loadModule('captions');
      p.setOption('captions', 'track', choice.spec);
      const cur = p.getOption('captions', 'track') || {};
      const wanted = choice.spec.translationLanguage ? 'ja' : choice.spec.languageCode;
      const got = (cur.translationLanguage && cur.translationLanguage.languageCode) || cur.languageCode;
      if (got !== wanted) return false; // module pas encore prêt : on réessaie au prochain tour
      post({ type: 'status', state: 'selected', mode: choice.mode, lang: wanted });
    } catch (e) {
      return false;
    }
    return true;
  }

  setInterval(() => {
    const p = player();
    if (!p || typeof p.getVideoData !== 'function') return;
    const vid = (p.getVideoData() || {}).video_id;
    if (!vid) return;
    if (vid !== lastVideo) {
      lastVideo = vid;
      attempts = 0;
      done = false;
      offChecks = 0;
      post({ type: 'video', videoId: vid });
    }
    // DarumaSub désactivé : YouTube retient la dernière langue de sous-titres (le japonais choisi
    // par l'extension) et la remet tout seul. On la retire à l'ouverture de la vidéo, une seule fois.
    if (power === false && offChecks < 8) {
      offChecks++;
      try {
        const cur = p.getOption('captions', 'track') || {};
        const lang = (cur.translationLanguage && cur.translationLanguage.languageCode) || cur.languageCode || '';
        if (/^ja/.test(lang) && p.unloadModule) { p.unloadModule('captions'); offChecks = 99; }
      } catch (e) { /* ignore */ }
    }
    // Le module de sous-titres ne se charge qu'une fois la vidéo lancée : on réessaie
    // souvent au début, puis toutes les 4 s tant que la piste n'est pas active.
    attempts++;
    if (power === true && !done && (attempts < 40 || attempts % 5 === 0)) done = tryEnable();
  }, 800);

  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.__darumasub !== 'content') return;
    if (ev.data.type === 'retry') { attempts = 0; done = false; }
    if (ev.data.type === 'power') {
      const on = !!ev.data.on;
      if (on === power) return;
      power = on;
      attempts = 0; done = false;
      if (!on && changed) {
        // DarumaSub désactivé : on remet les sous-titres YouTube comme avant
        const p = player();
        try {
          // piste d'origine non japonaise (ex. français choisi par l'utilisateur) : on la remet ;
          // sinon on coupe les sous-titres, comme sans l'extension
          if (changed.prev && !/^ja/.test(changed.prev.languageCode || '')) p.setOption('captions', 'track', changed.prev);
          else if (p.unloadModule) p.unloadModule('captions');
        } catch (e) { /* ignore */ }
        changed = null;
      }
    }
  });
})();
