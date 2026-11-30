const DEFAULTS = { enabled: true, furigana: true, hoverPause: true, autoPause: false, blur: false, scale: 1 };
chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const cb of document.querySelectorAll('input[data-k]')) {
    cb.checked = !!s[cb.dataset.k];
    cb.addEventListener('change', () => chrome.storage.sync.set({ [cb.dataset.k]: cb.checked }));
  }
});
