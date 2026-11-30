// DarumaSub — Netflix (monde "MAIN").
// Netflix décrit toutes les pistes de sous-titres dans son "manifest" (JSON). On demande en plus
// le format texte WebVTT (celui des iPhone), puis on récupère la piste japonaise.
// Deux formats de manifest existent : ancien (timedtexttracks / ttDownloadables)
// et nouveau, 2026 (textTracks / downloadables).
(() => {
  if (window.__darumasubNetflix) return;
  window.__darumasubNetflix = true;
  const post = (msg) => window.postMessage({ __darumasub: 'page', ...msg }, '*');
  const VTT = 'webvtt-lssdh-ios8';
  const seen = new Set();

  // 1) Ajoute le profil WebVTT aux requêtes de manifest
  const origStringify = JSON.stringify;
  JSON.stringify = function (value) {
    try {
      const params = value && (value.params || value);
      if (params && Array.isArray(params.profiles) && !params.profiles.includes(VTT)) {
        params.profiles.push(VTT);
        if (value.params) params.showAllSubDubTracks = true;
      }
    } catch (e) { /* ignore */ }
    return origStringify.apply(this, arguments);
  };

  // 2) Repère le manifest quand Netflix le lit
  const tracksOf = (o) => (Array.isArray(o.textTracks) && o.textTracks.some((t) => t && t.type === 'timedtext') ? o.textTracks
    : Array.isArray(o.timedtexttracks) ? o.timedtexttracks : null);
  function pickManifest(o, depth = 0) {
    if (!o || typeof o !== 'object' || depth > 3) return null;
    if (tracksOf(o)) return o;
    for (const k of Object.keys(o).slice(0, 60)) {
      const v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const r = pickManifest(v, depth + 1);
        if (r) return r;
      }
    }
    return null;
  }
  const origParse = JSON.parse;
  JSON.parse = function (text) {
    const out = origParse.apply(this, arguments);
    if (typeof text === 'string' && text.length > 20000 && /"(textTracks|timedtexttracks)"/.test(text)) {
      try { const m = pickManifest(out); if (m) handleManifest(m); } catch (e) { /* ignore */ }
    }
    return out;
  };

  function urlOf(dl) {
    if (!dl) return null;
    if (dl.downloadUrls) return Object.values(dl.downloadUrls)[0];
    if (dl.urls && dl.urls.length) return dl.urls[0].url;
    return null;
  }

  async function handleManifest(m) {
    const movieId = String(m.movieId || m.viewableId || '');
    if (!movieId || seen.has(movieId)) return;
    const all = tracksOf(m) || [];
    const ja = all.filter((t) => t && !t.isNoneTrack && /^ja/.test(t.language || t.bcp47 || ''));
    if (!ja.length) {
      post({ type: 'status', state: 'none', key: movieId, label: 'Netflix' });
      return;
    }
    // pour sourds (SDH, transcrit tout ce qui est dit) > normaux ; jamais les "forcés" (panneaux seulement)
    const score = (t) => (t.isForcedNarrative ? 10 : 0) + (t.trackType === 'ASSISTIVE' ? 0 : 1);
    ja.sort((a, b) => score(a) - score(b));
    for (const t of ja) {
      const dls = t.downloadables || t.ttDownloadables || {};
      const url = urlOf(dls[VTT]);
      if (!url) continue;
      seen.add(movieId);
      try {
        const text = await fetch(url).then((r) => r.text());
        post({ type: 'subtext', key: movieId, format: 'vtt', text, label: 'Netflix' + (t.trackType === 'ASSISTIVE' ? ' (SDH)' : '') });
      } catch (e) {
        seen.delete(movieId);
        post({ type: 'status', state: 'error', key: movieId, text: 'Netflix : téléchargement des sous-titres impossible' });
      }
      return;
    }
    post({ type: 'status', state: 'error', key: movieId, text: 'Netflix : piste japonaise trouvée mais pas au format texte' });
  }

  // 3) Contrôle du lecteur : changer currentTime directement fait planter Netflix,
  //    il faut passer par son API.
  function nfPlayer() {
    try {
      const vp = window.netflix.appContext.state.playerApp.getAPI().videoPlayer;
      const ids = vp.getAllPlayerSessionIds();
      return vp.getVideoPlayerBySessionId(ids[ids.length - 1]);
    } catch (e) { return null; }
  }
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.__darumasub !== 'content') return;
    const p = nfPlayer();
    if (!p) return;
    if (ev.data.type === 'seek') p.seek(Math.round(ev.data.time * 1000));
    else if (ev.data.type === 'pause') p.pause();
    else if (ev.data.type === 'play') p.play();
  });
})();
