// Liquid mouse trail that flows into landing buttons on hover. Styles: css/styles.css
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const LENGTH = 14, COLS = 7;               // docked: COLS x 2 tiles
  const size = i => 68 - i * 3.6;            // head 68px, tail about 21px
  document.body.insertAdjacentHTML('beforeend',
    '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="goo" color-interpolation-filters="sRGB">' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="8"/>' +
    '<feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"/></filter></svg>');
  const layers = ['flip', 'tint'].map(name => {
    const l = document.body.appendChild(document.createElement('div'));
    l.className = 'trail ' + name;
    l.setAttribute('aria-hidden', 'true');
    l.innerHTML = '<i></i>'.repeat(LENGTH);
    l.hidden = true;
    return l;
  });
  // x, y are the centre of each drop
  const drops = Array.from({ length: LENGTH }, () => ({ x: 0, y: 0, w: 0, h: 0 }));
  let mx = 0, my = 0, btn = null, frame = 0;

  function tick() {
    const r = btn && btn.getBoundingClientRect();
    let far = 0;
    drops.forEach((d, i) => {
      let t, k;
      if (r) {   // column by column, so it pours in from the left; +1px hides seams
        const w = r.width / COLS, h = r.height / 2;
        t = { x: r.left + ((i >> 1) + .5) * w, y: r.top + ((i & 1) + .5) * h, w: w + 1, h: h + 1 };
        k = .24 - i * .008;
      } else {   // each drop chases the one ahead of it
        const lead = i ? drops[i - 1] : { x: mx, y: my };
        t = { x: lead.x, y: lead.y, w: size(i), h: size(i) };
        k = i ? .42 : .3;
      }
      for (const p in t) {
        far = Math.max(far, Math.abs(t[p] - d[p]));
        d[p] += (t[p] - d[p]) * k;
      }
      for (const l of layers) Object.assign(l.children[i].style, {
        width: `${d.w}px`, height: `${d.h}px`,
        transform: `translate(${d.x - d.w / 2}px, ${d.y - d.h / 2}px)`,
      });
    });
    // once settled in a button, drop the goo so the edges are sharp
    layers.forEach(l => l.classList.toggle('sharp', !!r && far < 1));
    frame = far > .3 ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { frame ||= requestAnimationFrame(tick); };

  function dock(el) {
    btn?.classList.remove('docked');
    btn = el;
    btn?.classList.add('docked');
    wake();
  }

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    if (layers[0].hidden) {
      drops.forEach((d, i) => Object.assign(d, { x: mx, y: my, w: size(i), h: size(i) }));
      layers.forEach(l => { l.hidden = false; });
    }
    const over = e.target.closest('#landing .btn:not(:disabled)');
    if (over !== btn) dock(over);
    wake();
  });
  const hide = () => { dock(null); layers.forEach(l => { l.hidden = true; }); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('hashchange', hide);
  document.documentElement.addEventListener('pointerleave', hide);
})();
