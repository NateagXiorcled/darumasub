const DEFAULTS = { power: true, disabledSites: [], enabled: true, furigana: true, hoverPause: true, autoPause: false, blur: false, scale: 1 };
const SITES = [
  [/(^|\.)youtube\.com$/, 'youtube', 'YouTube'], [/(^|\.)netflix\.com$/, 'netflix', 'Netflix'],
  [/(^|\.)disneyplus\.com$/, 'disney', 'Disney+'], [/(^|\.)crunchyroll\.com$/, 'crunchyroll', 'Crunchyroll'],
  [/animationdigitalnetwork\./, 'adn', 'ADN'],
];
chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const cb of document.querySelectorAll('input[data-k]')) {
    cb.checked = !!s[cb.dataset.k];
    cb.addEventListener('change', () => chrome.storage.sync.set({ [cb.dataset.k]: cb.checked }));
  }
  // Interrupteur général
  const power = document.getElementById('power');
  const show = (on) => {
    document.body.classList.toggle('off', !on);
    document.getElementById('ptitle').textContent = on ? 'Activé' : 'Désactivé';
    document.getElementById('psub').textContent = on ? 'Sous-titres japonais automatiques' : 'Les sites fonctionnent normalement';
  };
  power.checked = s.power !== false;
  show(power.checked);
  power.addEventListener('change', () => { chrome.storage.sync.set({ power: power.checked }); show(power.checked); });
  // Activé / désactivé sur le site de l'onglet en cours
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    let host = '';
    try { host = new URL(tabs[0].url).hostname; } catch (e) { return; }
    const site = SITES.find(([re]) => re.test(host));
    if (!site) return;
    const row = document.getElementById('siteRow');
    const box = document.getElementById('siteOn');
    document.getElementById('siteName').textContent = site[2];
    row.style.display = 'flex';
    let list = Array.isArray(s.disabledSites) ? s.disabledSites.slice() : [];
    box.checked = !list.includes(site[1]);
    box.addEventListener('change', () => {
      list = list.filter((x) => x !== site[1]);
      if (!box.checked) list.push(site[1]);
      chrome.storage.sync.set({ disabledSites: list });
    });
  });
});
