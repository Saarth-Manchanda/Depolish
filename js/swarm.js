// Lively swarm build & type overlay (landing only). Styles: css/styles.css
(() => {
  'use strict';

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const ARROW = '<svg class="arr" viewBox="0 0 14 19" aria-hidden="true"><path d="M1.2 1.2v14.3l3.5-3.3 2.8 6.3 2.5-1.1-2.8-6.2h4.9z"/></svg>';
  const IBEAM = '<svg class="ib" viewBox="0 0 10 18" aria-hidden="true"><path class="halo" d="M2 1.5h6M5 1.5v15M2 16.5h6"/><path class="beam" d="M2 1.5h6M5 1.5v15M2 16.5h6"/></svg>';

  const HERO_AGENTS = 7;
  const SCROLL_AGENTS = 5;

  // Root layer (fixed, non-interactive, sits under header bar & liquid trail)
  const layer = document.createElement('div');
  layer.className = 'swarm-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<canvas class="swarm-fx"></canvas><div class="swarm-sels"></div><div class="swarm-curs"></div>';
  document.body.appendChild(layer);

  const fx = layer.querySelector('.swarm-fx');
  const ctx = fx.getContext('2d');
  const selsEl = layer.querySelector('.swarm-sels');
  const cursEl = layer.querySelector('.swarm-curs');

  let vw = 0, vh = 0, raf = 0, last = 0, runId = 0;
  let accentRgb = '255,90,31';
  let inkHex = '#e7e5e0';
  let accentHex = '#ff5a1f';
  let palette = ['#ff5a1f', '#ffb020', '#2ec4ff', '#35d07f', '#a99cff', '#ff6b6b', '#e7e5e0'];

  const anims = new Set();
  const activeSels = new Set();
  const marks = [];
  const flashLines = [];
  const placedRects = [];
  const cursors = [];
  const queue = [];
  const wrappedMap = new Map();
  let runningHero = false;

  function parseColorToRgb(val, fallback) {
    const s = (val || '').trim();
    if (s.startsWith('#')) {
      const h = s.length === 4
        ? s[1] + s[1] + s[2] + s[2] + s[3] + s[3]
        : s.slice(1, 7);
      if (h.length === 6) {
        return `${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)}`;
      }
    }
    const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m) return `${m[1]},${m[2]},${m[3]}`;
    return fallback;
  }

  function syncTheme() {
    const theme = document.documentElement.getAttribute('data-theme') || 'industrial';
    const cs = getComputedStyle(document.documentElement);
    accentHex = cs.getPropertyValue('--accent').trim() || '#ff5a1f';
    inkHex = cs.getPropertyValue('--ink').trim() || '#e7e5e0';
    accentRgb = parseColorToRgb(accentHex, '255,90,31');

    if (theme === 'paper') {
      palette = [accentHex, '#0284c7', '#15803d', '#b45309', '#7c3aed', '#dc2626', '#334155'];
    } else if (theme === 'mint') {
      palette = [accentHex, '#2ec4ff', '#d5e8a8', '#ffb020', '#7ee0b4', '#5cb8ff', inkHex];
    } else if (theme === 'fluid') {
      palette = [accentHex, '#ffc6e0', '#a8ecff', '#5eead4', '#fbbf24', '#c4b5fd', inkHex];
    } else {
      palette = [accentHex, '#ffb020', '#2ec4ff', '#35d07f', '#a99cff', '#ff6b6b', inkHex];
    }

    cursors.forEach((c, i) => {
      c.color = palette[i % palette.length];
      c.el.style.setProperty('--swarm-c', c.color);
      c.caret.style.background = c.color;
    });
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.width = Math.round(vw * dpr);
    fx.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function isLanding() {
    return document.body.classList.contains('landing-mode');
  }

  function rectOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  function inViewport(r) {
    return r.w > 2 && r.h > 2 && r.y + r.h > 0 && r.y < vh && r.x + r.w > 0 && r.x < vw;
  }

  function wake() {
    if (!raf && isLanding()) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  function anim(dur, fn, R) {
    return new Promise(res => {
      anims.add({ t: 0, dur: Math.max(1, dur), fn, res, run: R });
      wake();
    });
  }

  // DOM-safe character wrapper: preserves <br>, syntax-highlight <span>s, <a>, <dt>, <dd>, etc.
  function wrapTextNodes(el) {
    if (wrappedMap.has(el)) return wrappedMap.get(el);
    const chars = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.length) return NodeFilter.FILTER_REJECT;
        if (node.parentElement && node.parentElement.classList.contains('swarm-ch')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);

    nodes.forEach(textNode => {
      const text = textNode.nodeValue;
      const frag = document.createDocumentFragment();
      for (const ch of text) {
        const s = document.createElement('span');
        s.className = 'swarm-ch';
        s.textContent = ch;
        frag.appendChild(s);
        chars.push(s);
      }
      textNode.parentNode.replaceChild(frag, textNode);
    });

    wrappedMap.set(el, chars);
    return chars;
  }

  function unwrapText(el) {
    const chars = wrappedMap.get(el);
    if (!chars) return;
    chars.forEach(s => {
      if (s.parentNode) {
        s.parentNode.replaceChild(document.createTextNode(s.textContent), s);
      }
    });
    el.normalize();
    wrappedMap.delete(el);
  }

  function revealImmediate(el) {
    el.classList.remove('swarm-pend');
    unwrapText(el);
  }

  function drawCanvas(now) {
    ctx.clearRect(0, 0, vw, vh);
    if (!isLanding() || !vw) return;

    // Subtle dashed alignment guides for currently active selection boxes
    const shown = [...activeSels].slice(-4);
    if (shown.length) {
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const s of shown) {
        if (s.w < 4 || s.h < 4) continue;
        ctx.strokeStyle = `rgba(${s.rgb},0.22)`;
        const x1 = Math.round(s.x) + 0.5;
        const x2 = Math.round(s.x + s.w) + 0.5;
        const y1 = Math.round(s.y) + 0.5;
        const y2 = Math.round(s.y + s.h) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x1, 0); ctx.lineTo(x1, vh);
        ctx.moveTo(x2, 0); ctx.lineTo(x2, vh);
        ctx.moveTo(0, y1); ctx.lineTo(vw, y1);
        ctx.moveTo(0, y2); ctx.lineTo(vw, y2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Brief alignment flash lines when two elements share an edge (document-relative)
    const sx = window.scrollX || 0;
    const sy = window.scrollY || 0;
    for (let i = flashLines.length - 1; i >= 0; i--) {
      const g = flashLines[i];
      const age = now - g.t;
      if (age >= 900) { flashLines.splice(i, 1); continue; }
      const alpha = (1 - age / 900) * 0.5;
      ctx.strokeStyle = `rgba(${accentRgb},${alpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (g.axis === 'x') {
        const px = Math.round(g.v - sx) + 0.5;
        ctx.moveTo(px, 0); ctx.lineTo(px, vh);
      } else {
        const py = Math.round(g.v - sy) + 0.5;
        ctx.moveTo(0, py); ctx.lineTo(vw, py);
      }
      ctx.stroke();
    }

    // Small crosshair registration ticks on box corners (document-relative)
    ctx.lineWidth = 1;
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      const age = now - m.t;
      if (age >= 900) { marks.splice(i, 1); continue; }
      const mx = m.x - sx;
      const my = m.y - sy;
      ctx.globalAlpha = (1 - age / 900) * 0.85;
      ctx.strokeStyle = m.c;
      ctx.beginPath();
      ctx.moveTo(mx - 4, my + 0.5); ctx.lineTo(mx + 5, my + 0.5);
      ctx.moveTo(mx + 0.5, my - 4); ctx.lineTo(mx + 0.5, my + 5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function syncActiveSels() {
    for (const s of activeSels) {
      if (!s.target) continue;
      const r = rectOf(s.target);
      setSel(s, r.x, r.y, r.w * s.scale, r.h * s.scale);
    }
  }

  function tick(now) {
    const dt = Math.min(50, now - last);
    last = now;

    for (const a of [...anims]) {
      if (a.run !== runId || !isLanding()) {
        anims.delete(a);
        a.res(false);
        continue;
      }
      a.t += dt / a.dur;
      const k = Math.min(1, a.t);
      if (a.fn) a.fn(k);
      if (k >= 1) {
        anims.delete(a);
        a.res(true);
      }
    }

    syncActiveSels();
    drawCanvas(now);

    if (anims.size || marks.length || flashLines.length || activeSels.size) {
      raf = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, vw, vh);
      raf = 0;
    }
  }

  function makeSel(color, target) {
    const el = document.createElement('div');
    el.className = 'swarm-sel';
    el.style.setProperty('--sc', color);
    el.innerHTML =
      '<i class="sh tl"></i><i class="sh tr"></i><i class="sh bl"></i><i class="sh br"></i>' +
      '<span class="swarm-pill"></span>';
    selsEl.appendChild(el);
    const s = {
      el,
      pill: el.lastChild,
      target: target || null,
      scale: 0,
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      rgb: parseColorToRgb(color, accentRgb)
    };
    activeSels.add(s);
    return s;
  }

  function setSel(s, x, y, w, h) {
    s.x = x; s.y = y; s.w = w; s.h = h;
    s.el.style.transform = `translate(${x}px,${y}px)`;
    s.el.style.width = `${w}px`;
    s.el.style.height = `${h}px`;
    s.pill.textContent = `${Math.round(w)} × ${Math.round(h)}`;
    s.el.classList.toggle('up', y + h + 26 > vh);
  }

  function dropSel(s) {
    activeSels.delete(s);
    s.el.remove();
  }

  function getCursor(idx) {
    if (cursors[idx]) return cursors[idx];
    const color = palette[idx % palette.length];
    const el = document.createElement('div');
    el.className = 'swarm-cur';
    el.style.setProperty('--swarm-c', color);
    el.innerHTML = ARROW + IBEAM;

    const caret = document.createElement('div');
    caret.className = 'swarm-caret';
    caret.style.background = color;
    cursEl.append(caret, el);

    const c = {
      idx,
      color,
      el,
      caret,
      x: rnd(vw * 0.1, vw * 0.9),
      y: vh + 24,
      busy: false,
      idleTimer: 0
    };
    el.style.transform = `translate(${c.x}px,${c.y}px)`;
    cursors[idx] = c;
    return c;
  }

  function placeCur(c) {
    c.el.style.transform = `translate(${c.x}px,${c.y}px)`;
  }

  function caretAt(c, chars, count) {
    const ch = chars[Math.max(0, Math.min(chars.length - 1, count - 1))];
    if (!ch) return;
    const r = ch.getBoundingClientRect();
    if (!r.height) return;
    const x = count === 0 ? r.left : r.right;
    c.caret.style.height = Math.max(10, r.height) + 'px';
    c.caret.style.transform = `translate(${x}px,${r.top}px)`;
    c.caret.style.opacity = '1';
    // Track cursor slightly beside the typing edge
    c.x = Math.min(vw - 12, x + 6);
    c.y = r.top + r.height * 0.5;
    placeCur(c);
  }

  async function moveCur(c, getTarget, dur, R) {
    const x0 = c.x, y0 = c.y;
    const tInit = getTarget();
    const d = Math.hypot(tInit.x - x0, tInit.y - y0) || 1;
    const bend = (Math.random() - 0.5) * Math.min(95, d * 0.32);
    const nx = -(tInit.y - y0) / d;
    const ny = (tInit.x - x0) / d;

    return anim(dur, k => {
      const t = getTarget();
      const e = ease(k);
      const b = Math.sin(Math.PI * e) * bend;
      c.x = x0 + (t.x - x0) * e + nx * b;
      c.y = y0 + (t.y - y0) * e + ny * b;
      placeCur(c);
    }, R);
  }

  function checkAlign(r) {
    const now = performance.now();
    const sx = window.scrollX || 0;
    const sy = window.scrollY || 0;
    const docR = { x: r.x + sx, y: r.y + sy, w: r.w, h: r.h };
    for (const o of placedRects) {
      if (Math.abs(o.x - docR.x) < 2 && docR.h > 10 && !flashLines.some(g => g.axis === 'x' && Math.abs(g.v - docR.x) < 2)) {
        flashLines.push({ axis: 'x', v: docR.x, t: now });
        break;
      }
    }
    for (const o of placedRects) {
      if (Math.abs(o.y - docR.y) < 2 && docR.w > 10 && !flashLines.some(g => g.axis === 'y' && Math.abs(g.v - docR.y) < 2)) {
        flashLines.push({ axis: 'y', v: docR.y, t: now });
        break;
      }
    }
    placedRects.push(docR);
    if (placedRects.length > 32) placedRects.shift();
  }

  async function typeElement(c, el, chars, R, cpsBase) {
    const alive = () => R === runId && isLanding();
    const n = chars.length;
    if (!n) return true;

    c.el.classList.add('typing');
    const r0 = rectOf(el);
    await moveCur(c, () => {
      const r = rectOf(el);
      return { x: Math.min(vw - 16, r.x + 8), y: r.y + Math.min(18, r.h * 0.5) };
    }, 160, R);
    if (!alive()) {
      c.caret.style.opacity = '0';
      c.el.classList.remove('typing');
      return false;
    }

    const cps = Math.max(cpsBase || 55, n / 1.55);
    const dur = Math.min(1650, Math.max(220, (n / cps) * 1000));
    let shown = 0;

    const ok = await anim(dur, k => {
      const m = Math.floor(k * n + 0.001);
      if (m !== shown) {
        for (let i = shown; i < m; i++) chars[i].classList.add('on');
        shown = m;
      }
      if (shown > 0) caretAt(c, chars, shown);
    }, R);

    c.caret.style.opacity = '0';
    c.el.classList.remove('typing');
    return ok && r0.w >= 0;
  }

  async function buildItem(c, item, R) {
    const { el, type, fast, cps } = item;
    const alive = () => R === runId && isLanding();
    if (!alive()) return;

    const r0 = rectOf(el);
    if (!inViewport(r0)) {
      revealImmediate(el);
      return;
    }

    clearTimeout(c.idleTimer);
    c.busy = true;
    c.el.classList.add('on');

    const dist = Math.hypot(c.x - r0.x, c.y - r0.y);
    const moveDur = Math.min(fast ? 420 : 560, Math.max(170, 140 + dist * 0.5));
    const okMove = await moveCur(c, () => {
      const r = rectOf(el);
      return { x: r.x, y: r.y };
    }, moveDur, R);
    if (!okMove || !alive()) {
      c.busy = false;
      return;
    }

    const rm = rectOf(el);
    marks.push({ x: rm.x + (window.scrollX || 0), y: rm.y + (window.scrollY || 0), t: performance.now(), c: inkHex });
    const sel = makeSel(c.color, el);
    setSel(sel, rm.x, rm.y, 0, 0);

    const area = rm.w * rm.h;
    const drawDur = fast
      ? Math.min(340, Math.max(140, 110 + Math.sqrt(area) * 0.55))
      : Math.min(440, Math.max(180, 140 + Math.sqrt(area) * 0.7));

    const okDraw = await anim(drawDur, k => {
      const r = rectOf(el);
      const e = ease(k);
      sel.scale = e;
      setSel(sel, r.x, r.y, r.w * e, r.h * e);
      c.x = r.x + r.w * e;
      c.y = r.y + r.h * e;
      placeCur(c);
    }, R);

    if (!okDraw || !alive()) {
      dropSel(sel);
      revealImmediate(el);
      c.busy = false;
      return;
    }

    sel.scale = 1;
    const rFinal = rectOf(el);
    setSel(sel, rFinal.x, rFinal.y, rFinal.w, rFinal.h);
    marks.push({ x: rFinal.x + rFinal.w + (window.scrollX || 0), y: rFinal.y + rFinal.h + (window.scrollY || 0), t: performance.now(), c: c.color });
    checkAlign(rFinal);

    if (type) {
      const chars = wrappedMap.get(el) || wrapTextNodes(el);
      const okType = await typeElement(c, el, chars, R, cps);
      if (!okType || !alive()) {
        dropSel(sel);
        revealImmediate(el);
        c.busy = false;
        return;
      }
    }

    revealImmediate(el);

    const holdDur = fast ? rnd(160, 260) : rnd(220, 340);
    await anim(holdDur, null, R);

    sel.el.classList.add('out');
    await anim(200, null, R);
    dropSel(sel);

    c.busy = false;
    c.idleTimer = setTimeout(() => {
      if (!c.busy && isLanding()) {
        c.el.classList.remove('on');
      }
    }, 650);
  }

  function clearAll() {
    runId++;
    anims.forEach(a => a.res(false));
    anims.clear();
    activeSels.forEach(s => s.el.remove());
    activeSels.clear();
    marks.length = 0;
    flashLines.length = 0;
    placedRects.length = 0;
    queue.length = 0;
    cursors.forEach(c => {
      clearTimeout(c.idleTimer);
      c.busy = false;
      c.caret.style.opacity = '0';
      c.el.classList.remove('on', 'typing');
    });
    document.querySelectorAll('.swarm-pend').forEach(el => revealImmediate(el));
    [...wrappedMap.keys()].forEach(el => unwrapText(el));
    ctx.clearRect(0, 0, vw, vh);
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    runningHero = false;
  }

  function pumpQueue(R, poolSize) {
    const alive = () => R === runId && isLanding();
    for (let i = 0; i < poolSize; i++) {
      const c = getCursor(i);
      if (c.busy) continue;
      (async () => {
        while (alive() && queue.length) {
          const item = queue.shift();
          await buildItem(c, item, R);
        }
        // Subtle gentle exit glide once this cursor finishes its work
        if (alive() && !c.busy) {
          const exitX = Math.max(24, Math.min(vw - 24, c.x + rnd(-90, 90)));
          const exitY = Math.min(vh + 16, c.y + rnd(50, 140));
          await moveCur(c, () => ({ x: exitX, y: exitY }), 480, R);
          if (alive() && !c.busy) c.el.classList.remove('on');
        }
      })();
    }
  }

  function enqueue(items, poolSize) {
    if (!isLanding() || !items.length) return;
    const R = runId;

    items.forEach(item => {
      if (!item.el || item.el.dataset.swarmed === '1') return;
      item.el.dataset.swarmed = '1';
      if (item.type) {
        wrapTextNodes(item.el);
      }
      item.el.classList.add('swarm-pend');
      queue.push(item);

      // Safety net so no element can ever stay hidden if interrupted or scrolled past
      setTimeout(() => {
        if (R === runId && item.el.classList.contains('swarm-pend')) {
          revealImmediate(item.el);
        }
      }, 4500);
    });

    pumpQueue(R, poolSize);
  }

  function runHeroDraft() {
    if (runningHero || !isLanding()) return;

    const items = [];
    const add = (el, type, cps) => {
      if (el) items.push({ el, type, fast: true, cps: cps || 60 });
    };

    add(document.querySelector('.hero .label'), true, 48);
    add(document.querySelector('.hero h1'), true, 24);
    add(document.querySelector('.hero .lede'), true, 120);
    document.querySelectorAll('.hero .actions .btn').forEach(btn => add(btn, true, 45));
    document.querySelectorAll('.hero .spec > div').forEach(cell => add(cell, true, 50));

    if (!items.length) return;
    runningHero = true;

    // Seed cursors around the viewport edges so the swarm rushes inward
    for (let i = 0; i < HERO_AGENTS; i++) {
      const c = getCursor(i);
      const fromTop = i % 2 === 0;
      c.x = vw * (0.08 + (i / HERO_AGENTS) * 0.84) + rnd(-30, 30);
      c.y = fromTop ? rnd(55, 110) : vh - rnd(30, 90);
      placeCur(c);
    }

    const R = runId;
    setTimeout(() => {
      if (R !== runId || !isLanding()) return;
      enqueue(items, HERO_AGENTS);
    }, 120);
  }

  function collectSectionItems(section) {
    const items = [];
    const add = (el, type, cps) => {
      if (el && el.dataset.swarmed !== '1') {
        items.push({ el, type, fast: false, cps: cps || 90 });
      }
    };

    if (section.id === 'concerns') {
      add(section.querySelector('.sec-head .label'), true, 50);
      add(section.querySelector('.sec-head h2'), true, 38);
      section.querySelectorAll('.ledger tbody tr').forEach(tr => add(tr, false));
    } else if (section.id === 'how') {
      add(section.querySelector('.sec-head .label'), true, 50);
      add(section.querySelector('.sec-head h2'), true, 38);
      section.querySelectorAll('.ledger tbody tr').forEach(tr => add(tr, false));
      const beforePre = section.querySelector('#demoBefore');
      const afterPre = section.querySelector('#demoAfter');
      if (beforePre) add(beforePre, true, 125);
      if (afterPre) add(afterPre, true, 115);
    } else if (section.id === 'straight') {
      add(section.querySelector('.label'), true, 50);
      add(section.querySelector('h2'), true, 48);
      section.querySelectorAll('.figures > li').forEach(li => add(li, true, 30));
    }

    return items;
  }

  const seenSections = new Set();
  const scrollObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        if (!isLanding()) return;
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          scrollObserver.unobserve(el);
          if (seenSections.has(el)) return;
          seenSections.add(el);
          const items = collectSectionItems(el);
          if (items.length) {
            setTimeout(() => enqueue(items, SCROLL_AGENTS), 120);
          }
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 })
    : null;

  function observeSections() {
    if (!scrollObserver) return;
    document.querySelectorAll('#concerns, #how, #straight').forEach(el => {
      if (!seenSections.has(el)) scrollObserver.observe(el);
    });
  }

  function onModeChange() {
    if (!isLanding()) {
      layer.hidden = true;
      clearAll();
      return;
    }
    layer.hidden = false;
    resize();
    syncTheme();
    observeSections();
  }

  new MutationObserver(syncTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  function onScroll() {
    if (!isLanding()) return;
    if (activeSels.size || marks.length || flashLines.length) {
      syncActiveSels();
      drawCanvas(performance.now());
      wake();
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('hashchange', onModeChange);

  syncTheme();
  resize();
  onModeChange();

  if (isLanding()) {
    const start = () => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(runHeroDraft, runHeroDraft);
      } else {
        runHeroDraft();
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
      start();
    }
  }
})();
