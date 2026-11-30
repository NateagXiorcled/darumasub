// Champ « clé Jimaku » partagé par la popup et la page de bienvenue.
(() => {
  const input = document.getElementById('jkey');
  const btn = document.getElementById('jtest');
  const out = document.getElementById('jstate');
  if (!input) return;
  const show = (ok, text) => { out.textContent = text; out.className = ok ? 'ok' : ok === false ? 'ko' : ''; };
  chrome.storage.sync.get({ jimakuKey: '' }, ({ jimakuKey }) => {
    input.value = jimakuKey;
    if (jimakuKey) show(true, '✓ Clé enregistrée');
  });
  async function check() {
    const key = input.value.trim();
    if (!key) { chrome.storage.sync.set({ jimakuKey: '' }); show(null, ''); return; }
    show(null, 'Vérification…');
    const res = await chrome.runtime.sendMessage({ type: 'jimaku-test', key });
    if (res && res.ok) {
      await chrome.storage.sync.set({ jimakuKey: key });
      show(true, '✓ Clé valide et enregistrée : c\'est prêt !');
    } else {
      show(false, res && res.error === 'cle' ? '✗ Clé refusée par Jimaku (recopie-la en entier)' : '✗ Jimaku injoignable, réessaie');
    }
  }
  btn.addEventListener('click', check);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
})();
