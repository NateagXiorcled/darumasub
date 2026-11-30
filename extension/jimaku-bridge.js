// DarumaSub — sur la page de compte Jimaku, ajoute un bouton « Utiliser dans DarumaSub »
// à côté de la clé API : un clic de l'utilisateur suffit pour l'enregistrer dans l'extension.
(() => {
  // la clé est affichée dans <pre id="api-key"> (ou parfois un champ <input>)
  const keyOf = (el) => ((el.value !== undefined ? el.value : el.textContent) || '').trim();
  function findKeyInput() {
    const pre = document.getElementById('api-key');
    if (pre && /^[A-Za-z0-9_\-]{20,}$/.test(keyOf(pre))) return pre;
    for (const c of document.querySelectorAll('.form-container, .form-field')) {
      if (!/API Key/i.test(c.textContent || '')) continue;
      const inp = c.querySelector('input, pre, code');
      if (inp && /^[A-Za-z0-9_\-]{20,}$/.test(keyOf(inp))) return inp;
    }
    return null;
  }

  function addButton(inp) {
    if (document.getElementById('darumasub-use-key')) return;
    const box = document.createElement('div');
    box.style.cssText = 'margin:12px 0;padding:12px 14px;border-radius:10px;background:#c8102e;color:#fff;font:600 15px system-ui;display:flex;gap:12px;align-items:center;flex-wrap:wrap';
    box.innerHTML = '<span style="color:#fff !important">達磨 DarumaSub</span>';
    const btn = document.createElement('button');
    btn.id = 'darumasub-use-key';
    btn.type = 'button';
    btn.textContent = 'Utiliser cette clé dans DarumaSub';
    // !important : les styles du site Jimaku écrasent sinon les couleurs du bouton
    for (const [k, v] of Object.entries({ all: 'unset', cursor: 'pointer', background: '#ffffff', color: '#c8102e',
      padding: '8px 16px', 'border-radius': '7px', font: '700 15px system-ui, sans-serif', border: '2px solid #ffffff' })) {
      btn.style.setProperty(k, v, 'important');
    }
    const state = document.createElement('span');
    state.style.setProperty('color', '#ffffff', 'important');
    btn.addEventListener('click', () => {
      state.textContent = 'Vérification…';
      chrome.runtime.sendMessage({ type: 'jimaku-save', key: keyOf(inp) }, (res) => {
        state.textContent = res && res.ok
          ? '✓ Clé enregistrée : les sous-titres ADN / Crunchyroll sont maintenant automatiques !'
          : '✗ Clé refusée ou Jimaku injoignable, réessaie';
      });
    });
    box.append(btn, state);
    (inp.closest('.form-field') || inp.parentElement).after(box);
  }

  // la clé peut apparaître après un clic sur « Generate » : on surveille la page
  const tryAdd = () => { const inp = findKeyInput(); if (inp) addButton(inp); };
  tryAdd();
  new MutationObserver(tryAdd).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['value'] });
  setInterval(tryAdd, 1500);
})();
