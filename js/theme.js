// Runs in <head> so the saved theme is applied before first paint. Colours: css/themes.css
(() => {
  const root = document.documentElement;
  const apply = name => {
    root.dataset.theme = name;
    const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]').content = bg;
  };
  let saved = 'industrial';
  try { saved = localStorage.getItem('depolish.theme') || saved; } catch (e) {}
  apply(saved);
  addEventListener('DOMContentLoaded', () => {
    const picks = document.querySelectorAll('.theme-pick');
    const sync = name => picks.forEach(p => { p.value = name; });
    sync(saved);
    picks.forEach(p => p.addEventListener('change', () => {
      apply(p.value);
      sync(p.value);
      try { localStorage.setItem('depolish.theme', p.value); } catch (e) {}
    }));
  });
})();
