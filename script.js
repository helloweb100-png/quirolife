/* ==========================================================================
   QUIROLIFE · «ALINEACIÓN» — script.js
   Sin librerías externas. Todo el motion es JS/CSS/canvas propio.
   Si algo falla, el CSS deja el contenido visible y estático (ver index.html).
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Única fuente del número de WhatsApp ---------- */
  const WHATSAPP_NUMBER = '525522554591';

  /* ---------- Datos reales de los consultorios ---------- */
  const CONSULTORIOS = [
    { id: 'gam', corto: 'Gustavo A. Madero', horario: [
      { dias: [2, 6], abre: '15:00', cierra: '20:00' },
      { dias: [0], abre: '12:00', cierra: '17:00' } ] },
    { id: 'aragon', corto: 'Aragón', horario: [
      { dias: [1, 2, 3, 4, 5], abre: '11:00', cierra: '20:00' },
      { dias: [6], abre: '11:00', cierra: '15:00' } ] }
  ];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const motion = !reduce;
  const desktopMQ = window.matchMedia('(min-width: 900px)');
  const safe = (fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[Quirolife]', e); } };

  if (motion) root.classList.add('motion');

  /* ==========================================================================
     WhatsApp
     ========================================================================== */
  function abrirWhatsApp(texto) {
    if (!WHATSAPP_NUMBER) return;
    const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(texto);
    window.open(url, '_blank', 'noopener');
  }
  function initWhatsApp() {
    $$('[data-wa]').forEach((el) => {
      if (!WHATSAPP_NUMBER) { el.hidden = true; return; }
      const txt = el.getAttribute('data-wa');
      el.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(txt);
      el.target = '_blank';
      el.rel = 'noopener';
      el.addEventListener('click', (e) => { e.preventDefault(); abrirWhatsApp(txt); });
    });
    const wa = $('#wa');
    if (!WHATSAPP_NUMBER) {
      if (wa) wa.hidden = true;
      const send = $('#form-send'); if (send) send.hidden = true;
      const note = $('.form__note'); if (note) note.textContent = 'Llámanos al 55 2255 4591 para agendar tu valoración.';
      return;
    }
    if (wa && motion) {
      setTimeout(() => { wa.classList.add('show-bubble'); setTimeout(() => wa.classList.remove('show-bubble'), 5000); }, 6000);
    }
  }

  /* ==========================================================================
     Horarios en vivo (America/Mexico_City)
     ========================================================================== */
  function mxNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const g = (t) => (parts.find((p) => p.type === t) || {}).value;
    const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { dow: map[g('weekday')], min: (parseInt(g('hour'), 10) % 24) * 60 + parseInt(g('minute'), 10) };
  }
  const toMin = (s) => { const a = s.split(':'); return parseInt(a[0], 10) * 60 + parseInt(a[1], 10); };
  const slotsOf = (c, dow) => c.horario.filter((h) => h.dias.indexOf(dow) > -1);
  const isOpen = (c, n) => slotsOf(c, n.dow).some((s) => n.min >= toMin(s.abre) && n.min < toMin(s.cierra));

  function initHorarios() {
    const n = mxNow();
    // Insignias y día de hoy resaltado
    CONSULTORIOS.forEach((c) => {
      const b = $('[data-badge="' + c.id + '"]');
      if (b) {
        const open = isOpen(c, n);
        b.classList.toggle('is-open', open); b.classList.toggle('is-closed', !open);
        $('b', b).textContent = open ? 'Abierto ahora' : 'Cerrado ahora';
      }
    });
    $$('.hours li').forEach((li) => {
      const dias = li.getAttribute('data-dias').split(',').map(Number);
      li.classList.toggle('is-today', dias.indexOf(n.dow) > -1);
    });
    // Chip del hero
    const chip = $('#hero-chip'), txt = $('#hero-chip-t');
    if (!chip || !txt) return;
    const hoy = CONSULTORIOS.map((c) => {
      const s = slotsOf(c, n.dow).filter((x) => n.min < toMin(x.cierra))[0];
      return s ? { c: c, s: s } : null;
    }).filter(Boolean);
    const abiertos = CONSULTORIOS.filter((c) => isOpen(c, n)).length;
    if (hoy.length) {
      txt.textContent = 'Hoy atendemos en ' + hoy.map((h) => h.c.corto + ' · ' + h.s.abre + '–' + h.s.cierra).join(' y ');
      chip.classList.toggle('is-closed', abiertos === 0);
    } else {
      for (let d = 1; d <= 7; d++) {
        const dow = (n.dow + d) % 7;
        const list = CONSULTORIOS.map((c) => { const s = slotsOf(c, dow)[0]; return s ? { c: c, s: s } : null; }).filter(Boolean);
        if (list.length) {
          const f = list.sort((a, b) => toMin(a.s.abre) - toMin(b.s.abre))[0];
          txt.textContent = 'Próxima atención: ' + (d === 1 ? 'mañana' : DIAS[dow]) + ' en ' + f.c.corto + ' · ' + f.s.abre + '–' + f.s.cierra;
          break;
        }
      }
      chip.classList.add('is-closed');
    }
  }

  /* ==========================================================================
     Cargador
     ========================================================================== */
  function initLoader() {
    const loader = $('#loader'), num = $('#loader-n');
    const t0 = performance.now();
    let done = false, loaded = document.readyState === 'complete';
    const MIN = reduce ? 120 : 1500, MAX = reduce ? 400 : 1900;
    function finish() {
      if (done) return; done = true;
      if (num) num.textContent = '100';
      if (loader) loader.classList.add('is-out');
      setTimeout(() => document.body.classList.add('is-ready'), reduce ? 0 : 250);
      setTimeout(() => { if (loader) loader.hidden = true; }, 900);
    }
    function tryEnd() {
      const el = performance.now() - t0;
      if (!loaded) return;
      if (el >= MIN) finish(); else setTimeout(finish, MIN - el);
    }
    window.addEventListener('load', () => { loaded = true; tryEnd(); });
    if (loaded) tryEnd();
    setTimeout(finish, MAX);
    (function count() {
      if (done) return;
      const p = clamp((performance.now() - t0) / 1750);
      if (num) num.textContent = String(Math.round(easeOut(p) * 99));
      requestAnimationFrame(count);
    })();
    document.body.classList.toggle('is-ready', false);
  }

  /* ==========================================================================
     Columna pseudo-3D en canvas (hero, cierre y tarjeta CTA)
     ========================================================================== */
  function createSpine(canvas, o) {
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    const N = 24;
    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, len = 0;
    let running = false, visible = true, raf = 0, readyAt = null, last = performance.now();
    const seeds = [];
    for (let i = 0; i < N; i++) seeds.push({ dx: Math.random() - .5, dy: (Math.random() - .5) * 1.4, dz: (Math.random() - .5) * 1.6, rot: (Math.random() - .5) * 2.6 });
    const parts = [];
    const pc = o.dust || 0;
    for (let i = 0; i < pc; i++) parts.push({ x: Math.random(), y: Math.random(), s: .6 + Math.random() * 1.6, v: .008 + Math.random() * .02, a: Math.random() * 6.28, al: .2 + Math.random() * .6 });
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const proj = new Array(N);
    let pct = -1;

    function resize() {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const mobile = window.innerWidth < 900;
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (o.mode === 'hero') {
        if (!mobile) { cx = W * .68; cy = H * .5; len = H * .78; }
        else { cx = W * .5; cy = H * .32; len = H * .52; }
      } else { cx = W / 2; cy = H / 2; len = H * .82; }
      if (!running) draw(performance.now(), true);
    }

    function render(t, tI, dt, still) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      tilt.x += (tilt.tx - tilt.x) * .06; tilt.y += (tilt.ty - tilt.y) * .06;
      let yaw;
      if (still) yaw = .7;
      else if (o.spin === 'sway') yaw = Math.sin(t * .45) * .55 + .2;
      else yaw = t * (Math.PI * 2 / 26) + .7;
      yaw += tilt.y;
      const pitch = .36 + tilt.x;
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw), cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      const D = len * 2.4;
      const sp = still ? -1 : .5 - .5 * Math.cos(t * Math.PI * 2 / 6);
      const vs = [];
      for (let i = 0; i < N; i++) {
        const tt = i / (N - 1);
        let x0 = Math.sin(tt * Math.PI * 3) * len * .012, y0 = (tt - .5) * len, z0 = Math.sin(tt * Math.PI * 2 + .3) * len * .075;
        const b = still ? 0 : Math.sin(t * 1.2 - i * .4);
        const e = tI < 0 ? 0 : easeOut(clamp((tI - i * .04) / 1.2));
        const off = 1 - e, sd = seeds[i];
        x0 += sd.dx * len * .6 * off; y0 += sd.dy * len * .4 * off; z0 += sd.dz * len * .55 * off; y0 += b * len * .004;
        const xr = x0 * cosY + z0 * sinY, zr = -x0 * sinY + z0 * cosY;
        const yp = y0 * cosP - zr * sinP, zp = y0 * sinP + zr * cosP;
        const ps = 1 / (1 - zp / D);
        const v = { i: i, tt: tt, sx: cx + xr * ps, sy: cy + yp * ps, zp: zp, ps: ps, rx: len * (.028 + .03 * tt) * (1 + .04 * b) * ps,
          roll: sd.rot * off, g: Math.max(0, 1 - Math.abs(tt - sp) / .09), a: tI < 0 ? .22 : .3 + .7 * Math.min(1, e * 1.6) };
        vs.push(v); proj[i] = v;
      }
      // polvo luminoso
      for (let k = 0; k < parts.length; k++) {
        const p = parts[k];
        if (!still) { p.y -= p.v * dt; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); } }
        const px = (p.x + Math.sin(t * .4 + p.a) * .012) * W, py = p.y * H;
        ctx.globalAlpha = p.al * (tI < 0 ? .3 : 1);
        ctx.fillStyle = '#5CC8F0';
        ctx.beginPath(); ctx.arc(px, py, p.s, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;

      const order = vs.slice().sort((a, b) => a.zp - b.zp);
      for (let k = 0; k < order.length; k++) {
        const v = order[k], rx = v.rx, ry = Math.max(2, rx * Math.sin(pitch)), h = (len / (N - 1)) * .58 * v.ps;
        ctx.save();
        ctx.globalAlpha = v.a; ctx.translate(v.sx, v.sy); ctx.rotate(v.roll);
        const procs = [
          { dx: -sinY, dz: -cosY, L: rx * 1.3, dy: h * .2 },
          { dx: cosY, dz: -sinY, L: rx * 1.1, dy: 0 },
          { dx: -cosY, dz: sinY, L: rx * 1.1, dy: 0 }
        ];
        const lw = Math.max(1.4, rx * .16);
        const drawProc = (p) => {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.dx * p.L, p.dy);
          ctx.strokeStyle = 'rgba(92,200,240,' + (.38 + .45 * v.g) + ')'; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
          ctx.beginPath(); ctx.arc(p.dx * p.L, p.dy, lw * .75, 0, 6.283); ctx.fillStyle = 'rgba(92,200,240,' + (.5 + .4 * v.g) + ')'; ctx.fill();
        };
        procs.forEach((p) => { if (p.dz < 0) drawProc(p); });
        // cuerpo (cilindro)
        const grad = ctx.createLinearGradient(-rx, 0, rx, 0);
        grad.addColorStop(0, '#3F7F9A'); grad.addColorStop(1, '#2C5C9E');
        ctx.beginPath();
        ctx.moveTo(-rx, -h / 2); ctx.lineTo(-rx, h / 2);
        ctx.ellipse(0, h / 2, rx, ry, 0, Math.PI, 0, true);
        ctx.lineTo(rx, -h / 2);
        ctx.ellipse(0, -h / 2, rx, ry, 0, 0, Math.PI, false);
        ctx.closePath();
        ctx.globalAlpha = v.a * (.35 + .35 * v.g); ctx.fillStyle = grad; ctx.fill();
        ctx.globalAlpha = v.a;
        ctx.shadowColor = '#5CC8F0'; ctx.shadowBlur = v.g * 16;
        ctx.strokeStyle = 'rgba(92,200,240,' + (.55 + .4 * v.g) + ')'; ctx.lineWidth = Math.max(1, 1.2 * v.ps); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -h / 2, rx, ry, 0, 0, 6.283);
        ctx.fillStyle = 'rgba(92,200,240,' + (.1 + .35 * v.g) + ')'; ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
        procs.forEach((p) => { if (p.dz >= 0) drawProc(p); });
        ctx.restore();
        // disco intervertebral
        if (v.i < N - 1) {
          const nx = vs[v.i + 1], g = Math.max(v.g, nx.g);
          const mx = (v.sx + nx.sx) / 2, my = (v.sy + nx.sy) / 2, dr = (v.rx + nx.rx) / 2 * .9;
          ctx.save();
          ctx.globalAlpha = Math.min(v.a, nx.a);
          ctx.beginPath(); ctx.ellipse(mx, my, dr, Math.max(1.5, dr * Math.sin(pitch)), 0, 0, 6.283);
          ctx.fillStyle = 'rgba(92,200,240,' + (.14 + .5 * g) + ')';
          ctx.shadowColor = '#5CC8F0'; ctx.shadowBlur = 8 + g * 20; ctx.fill();
          ctx.restore();
        }
      }
      // línea de escaneo
      if (sp >= 0 && tI > .8) {
        const yS = cy + (sp - .5) * len, half = len * .5;
        const g2 = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
        g2.addColorStop(0, 'rgba(92,200,240,0)'); g2.addColorStop(.5, 'rgba(92,200,240,.9)'); g2.addColorStop(1, 'rgba(92,200,240,0)');
        ctx.globalAlpha = Math.min(1, (tI - .8) / .6);
        ctx.fillStyle = g2; ctx.fillRect(cx - half, yS - .5, len, 1.2);
        ctx.globalAlpha *= .12; ctx.fillRect(cx - half, yS - 9, len, 18);
        ctx.globalAlpha = 1;
      }
      if (o.onFrame) o.onFrame({ t: t, tI: tI, proj: proj, W: W, H: H });
    }

    function draw(now, still) {
      if (!W) return;
      const t = now / 1000;
      render(t, still ? 99 : (o.intro ? (readyAt === null ? -1 : (now - readyAt) / 1000) : 99), 0, !!still && reduce);
    }

    function frame(now) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (readyAt === null && (!o.ready || o.ready())) readyAt = now;
      const tI = o.intro ? (readyAt === null ? -1 : (now - readyAt) / 1000) : 99;
      render(now / 1000, tI, dt, false);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (running || reduce || !visible || document.hidden || !W) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
    window.addEventListener('resize', () => { resize(); });
    if (o.pointer && finePointer) {
      window.addEventListener('pointermove', (e) => { tilt.ty = (e.clientX / window.innerWidth - .5) * .5; tilt.tx = (e.clientY / window.innerHeight - .5) * .3; }, { passive: true });
    }
    if (o.pointer) {
      window.addEventListener('deviceorientation', (e) => {
        if (e.gamma == null) return;
        tilt.ty = clamp(e.gamma / 45, -1, 1) * .25; tilt.tx = clamp(((e.beta || 45) - 45) / 45, -1, 1) * .15;
      }, { passive: true });
    }
    resize();
    if (reduce) { draw(performance.now(), true); } else { start(); }
    return { resize: resize, start: start, stop: stop };
  }

  function initHeroSpine() {
    const canvas = $('#spine'); if (!canvas) return;
    const tags = $$('.tag'), pctEl = $('#hud-pct'), arc = $('#hud-arc');
    let lastPct = -1;
    createSpine(canvas, {
      mode: 'hero', spin: 'full', intro: true, pointer: true, dust: window.innerWidth < 900 ? 70 : 140,
      ready: () => document.body.classList.contains('is-ready'),
      onFrame: (f) => {
        if (pctEl) {
          const p = f.tI < 0 ? 38 : (f.tI < 2.4 ? 38 + 62 * easeOut(clamp(f.tI / 2.4)) : 98.5 + 1.5 * Math.sin(f.t * .8));
          const v = Math.round(p);
          if (v !== lastPct) { lastPct = v; pctEl.textContent = String(v); if (arc) arc.setAttribute('stroke-dasharray', v + ' 100'); }
        }
        if (window.innerWidth >= 600) {
          for (let i = 0; i < tags.length; i++) {
            const pr = f.proj[+tags[i].getAttribute('data-v')];
            if (pr) tags[i].style.transform = 'translate(' + (pr.sx + pr.rx * 1.4 + 10).toFixed(1) + 'px,' + (pr.sy - 8).toFixed(1) + 'px)';
          }
        }
      }
    });
  }
  function initMiniSpines() {
    const a = $('#spine-cta'), b = $('#spine-mini');
    if (a) createSpine(a, { mode: 'small', spin: 'full', intro: false, dust: 0 });
    if (b) createSpine(b, { mode: 'small', spin: 'sway', intro: false, dust: 24 });
  }

  /* ==========================================================================
     Zonas: silueta SVG de 24 vértebras
     ========================================================================== */
  const ZR = { 0: [0, 6], 1: [7, 18], 2: [19, 23], 3: [0, 23] };
  const zState = { svg: null, verts: [], ys: [], step: -1, ring: null };
  function buildZSpine() {
    const svg = $('#zspine'); if (!svg) return;
    const ns = 'http://www.w3.org/2000/svg';
    const ring = $('#zring');
    zState.svg = svg; zState.ring = ring;
    for (let i = 0; i < 24; i++) {
      const t = i / 23, y = 24 + i * 20.2, xc = 100 + Math.sin(t * Math.PI * 2 + .3) * 9, w = 28 + t * 34, h = 13;
      const g = document.createElementNS(ns, 'g');
      const l = document.createElementNS(ns, 'path');
      l.setAttribute('class', 'zl');
      l.setAttribute('d', 'M' + (xc - w / 2) + ' ' + y + 'h-' + (6 + t * 8) + 'M' + (xc + w / 2) + ' ' + y + 'h' + (6 + t * 8) + 'M' + xc + ' ' + (y - h / 2) + 'v-4');
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('class', 'zv'); r.setAttribute('x', xc - w / 2); r.setAttribute('y', y - h / 2);
      r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('rx', 5);
      g.appendChild(l); g.appendChild(r);
      svg.insertBefore(g, ring);
      zState.verts.push(r); zState.ys.push(y);
    }
    if (!motion) zState.verts.forEach((v) => v.classList.add('is-on'));
    setZStep(0);
  }
  function setZStep(s) {
    if (s === zState.step || !zState.svg) return;
    zState.step = s;
    const rg = ZR[s];
    if (motion) zState.verts.forEach((v, i) => v.classList.toggle('is-on', i >= rg[0] && i <= rg[1]));
    const y0 = zState.ys[rg[0]], y1 = zState.ys[rg[1]];
    if (zState.ring) {
      zState.ring.setAttribute('cy', ((y0 + y1) / 2).toFixed(1));
      zState.ring.setAttribute('ry', ((y1 - y0) / 2 + 24).toFixed(1));
      zState.ring.style.cy = ((y0 + y1) / 2).toFixed(1) + 'px';
      zState.ring.style.ry = ((y1 - y0) / 2 + 24).toFixed(1) + 'px';
    }
    const sticky = $('#zonas-sticky'); if (sticky) sticky.setAttribute('data-step', String(s));
    $$('.zstep').forEach((el, i) => el.classList.toggle('is-active', i === s));
  }

  /* ==========================================================================
     Motor de scroll: un solo rAF
     ========================================================================== */
  const handlers = {};
  const P = [];
  let servMax = 0;

  function sizeServ() {
    const band = $('#serv-band'); if (!band) return;
    servMax = Math.max(0, band.scrollWidth - band.parentElement.clientWidth + 8);
  }

  handlers.zonas = (p) => { setZStep(Math.min(3, Math.floor(p * 4 - .001 < 0 ? 0 : p * 4))); };
  handlers.serv = (p, el) => {
    if (motion && desktopMQ.matches) el.style.setProperty('--tx', (-clamp((p - .06) / .88) * servMax).toFixed(1));
    else el.style.removeProperty('--tx');
  };
  handlers.iris = (p, el) => {
    if (!motion) return;
    const sticky = el.firstElementChild || el, r = sticky.getBoundingClientRect();
    const w = window.innerWidth, h = window.innerHeight, ref = Math.sqrt(w * w + h * h) / Math.SQRT2;
    const ir = clamp(p / .45);
    el.style.setProperty('--ir', ir.toFixed(4));
    el.style.setProperty('--rpx', (ir * 1.5 * ref).toFixed(1));
    el.style.setProperty('--ringv', ir > .005 && ir < .98 ? 'visible' : 'hidden');
    void r;
    const words = handlers._words || (handlers._words = $$('.mw'));
    const n = words.length;
    words.forEach((wd, i) => { const s = .2 + i * (.7 / n); wd.style.opacity = (.15 + .85 * clamp((p - s) / .08)).toFixed(3); });
    const tags = handlers._atags || (handlers._atags = $$('.atag'));
    tags.forEach((t, i) => t.classList.toggle('on', p > .52 + i * .1));
  };
  handlers.metodo = (p, el) => {
    const lr = el.getBoundingClientRect();
    $$('.step', el).forEach((s) => {
      const nd = $('.step__node', s).getBoundingClientRect();
      s.classList.toggle('is-on', (nd.top + nd.height / 2 - lr.top) / lr.height <= p + .003);
    });
  };

  function updateStack() {
    const items = handlers._stack || (handlers._stack = $$('.stack__item'));
    const vh = window.innerHeight;
    items.forEach((li, i) => {
      const nx = items[i + 1];
      if (!nx) { li.style.setProperty('--p', '0'); return; }
      const h = li.offsetHeight, top = vh * .12 + i * 18, nt = nx.getBoundingClientRect().top;
      li.style.setProperty('--p', clamp((top + h - nt) / h).toFixed(3));
    });
  }

  function calcP(o, vh) {
    const r = o.el.getBoundingClientRect();
    switch (o.mode) {
      case 'track': return clamp(-r.top / Math.max(1, r.height - vh));
      case 'line': return clamp((vh * .6 - r.top) / Math.max(1, r.height));
      case 'sweep': return clamp(-r.top / (vh * .5));
      case 'end': return clamp((vh - r.top) / Math.max(1, r.height));
      default: return clamp((vh - r.top) / vh);
    }
  }

  function initEngine() {
    $$('[data-progress]').forEach((el) => P.push({ el: el, mode: el.getAttribute('data-progress'), id: el.getAttribute('data-id') || '', last: -1 }));
    const hero = $('[data-hero]'), nav = $('#nav'), bar = $('#progress');
    const stackSec = $('#dia-a-dia');
    const anims = [];
    let lastY = window.scrollY, vel = 0, navHidden = false, dirty = true, marqueeInit = false;

    function update() {
      const vh = window.innerHeight, y = window.scrollY;
      // progreso global
      const max = document.documentElement.scrollHeight - vh;
      if (bar) bar.style.setProperty('--sp', (max > 0 ? clamp(y / max) : 0).toFixed(4));
      if (hero) hero.style.setProperty('--p', clamp(y / vh).toFixed(4));
      for (let i = 0; i < P.length; i++) {
        const o = P[i], p = calcP(o, vh);
        if (Math.abs(p - o.last) > .0006 || dirty) {
          o.last = p; o.el.style.setProperty('--p', p.toFixed(4));
          if (handlers[o.id]) safe(() => handlers[o.id](p, o.el, vh));
        }
      }
      if (motion && stackSec) {
        const r = stackSec.getBoundingClientRect();
        if (r.top < vh * 1.2 && r.bottom > -vh * .2) updateStack();
      }
      dirty = false;
    }

    function tick() {
      const y = window.scrollY;
      if (y !== lastY || dirty) {
        const dy = y - lastY;
        vel += (Math.abs(dy) - vel) * .3;
        // la píldora se oculta al bajar y reaparece al subir
        if (nav && !$('#menu').classList.contains('is-open')) {
          if (dy > 6 && y > 300 && !navHidden) { navHidden = true; nav.classList.add('is-hidden'); }
          else if ((dy < -4 || y < 200) && navHidden) { navHidden = false; nav.classList.remove('is-hidden'); }
        }
        update();
        sweepReveal();
        lastY = y;
      } else vel *= .9;
      if (motion) {
        if (!marqueeInit) { $$('.marquee__track').forEach((t) => { const a = t.getAnimations && t.getAnimations()[0]; if (a) anims.push(a); }); marqueeInit = anims.length > 0; }
        const rate = 1 + Math.min(vel * .25, 5);
        for (let i = 0; i < anims.length; i++) anims[i].playbackRate = rate;
      }
      requestAnimationFrame(tick);
    }
    window.addEventListener('resize', () => { sizeServ(); dirty = true; sweepReveal(); });
    window.addEventListener('load', () => { sizeServ(); dirty = true; });
    sizeServ(); update();
    requestAnimationFrame(tick);
  }

  /* ==========================================================================
     Reveal con IntersectionObserver + respaldo por geometría
     ========================================================================== */
  let pending = [];
  function sweepReveal() {
    if (!pending.length) return;
    const vh = window.innerHeight;
    pending = pending.filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * .96) { el.classList.add('is-in'); return false; }
      return true;
    });
  }
  function initReveal() {
    const els = $$('.reveal');
    if (!motion) { els.forEach((e) => e.classList.add('is-in')); return; }
    pending = els.slice();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); pending = pending.filter((x) => x !== e.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .01 });
      els.forEach((e) => io.observe(e));
    }
    window.addEventListener('scroll', () => requestAnimationFrame(sweepReveal), { passive: true });
    window.addEventListener('resize', () => requestAnimationFrame(sweepReveal));
    setTimeout(sweepReveal, 2000);
    setTimeout(sweepReveal, 4000);
  }

  /* ==========================================================================
     Navegación
     ========================================================================== */
  function initNav() {
    const burger = $('#burger'), menu = $('#menu');
    function setMenu(open) {
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      document.body.style.overflow = open ? 'hidden' : '';
    }
    if (burger && menu) {
      burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
      $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
      window.addEventListener('resize', () => { if (window.innerWidth >= 900) setMenu(false); });
    }
    // enlace activo + indicador deslizante
    const ind = $('#nav-ind'), links = $$('#nav-links a[data-sec]');
    function moveInd(a) {
      if (!ind) return;
      if (!a) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1'; ind.style.width = (a.offsetWidth - 28) + 'px'; ind.style.transform = 'translateX(' + (a.offsetLeft + 14) + 'px)';
    }
    if ('IntersectionObserver' in window && links.length) {
      const map = {};
      links.forEach((a) => { map[a.getAttribute('data-sec')] = a; });
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting && map[e.target.id]) { links.forEach((a) => a.classList.remove('is-active')); map[e.target.id].classList.add('is-active'); moveInd(map[e.target.id]); }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
      const hero = $('#inicio');
      if (hero) new IntersectionObserver((es) => { if (es[0].isIntersecting) { links.forEach((a) => a.classList.remove('is-active')); moveInd(null); } }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
      window.addEventListener('resize', () => moveInd($('#nav-links a.is-active')));
    }
  }

  /* ==========================================================================
     Servicios: puntos del carrusel móvil
     ========================================================================== */
  function initServ() {
    const band = $('#serv-band'), dots = $$('#serv-dots i');
    if (!band || !dots.length) return;
    band.addEventListener('scroll', () => {
      const c = band.children[0]; if (!c) return;
      const idx = Math.round(band.scrollLeft / (c.offsetWidth + 16));
      dots.forEach((d, i) => d.classList.toggle('on', i === idx));
    }, { passive: true });
  }

  /* ==========================================================================
     Consultorios: pestañas, mapa
     ========================================================================== */
  function initCons() {
    const tabs = $$('.ctab'), panels = $$('.cpanel');
    function select(id, focus) {
      tabs.forEach((t) => { const on = t.getAttribute('data-t') === id; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panels.forEach((p) => { const on = p.getAttribute('data-id') === id; p.hidden = !on; p.classList.toggle('is-on', on); });
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t.getAttribute('data-t')));
      t.addEventListener('keydown', (e) => {
        let n = -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        if (n > -1) { e.preventDefault(); select(tabs[n].getAttribute('data-t'), true); }
      });
    });
    $$('.maplink').forEach((b) => {
      b.addEventListener('click', () => {
        const holder = b.closest('.cpanel').querySelector('.cpanel__map');
        const f = document.createElement('iframe');
        f.src = 'https://maps.google.com/maps?q=' + b.getAttribute('data-map') + '&z=16&output=embed';
        f.title = b.getAttribute('data-title'); f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
        holder.innerHTML = ''; holder.appendChild(f); b.hidden = true;
      });
    });
  }

  /* ==========================================================================
     Contadores, FAQ, formulario
     ========================================================================== */
  function initCounters() {
    const els = $$('[data-count]');
    if (!motion || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const el = e.target, end = parseFloat(el.getAttribute('data-count')), dec = parseInt(el.getAttribute('data-dec') || '0', 10), t0 = performance.now(), D = 1400;
        (function step(now) {
          const p = clamp((now - t0) / D);
          el.textContent = (end * easeOut(p)).toFixed(dec);
          if (p < 1) requestAnimationFrame(step); else el.textContent = end.toFixed(dec);
        })(t0);
      });
    }, { threshold: .4 });
    els.forEach((e) => io.observe(e));
  }

  function initFaq() {
    $$('.faq__q').forEach((q) => {
      q.addEventListener('click', () => {
        const item = q.closest('.faq__item'), open = q.getAttribute('aria-expanded') === 'true';
        $$('.faq__q').forEach((o) => { o.setAttribute('aria-expanded', 'false'); o.closest('.faq__item').classList.remove('is-open'); });
        if (!open) { q.setAttribute('aria-expanded', 'true'); item.classList.add('is-open'); }
      });
    });
  }

  function initForm() {
    const form = $('#form'); if (!form) return;
    const live = $('#form-live'), nameEl = $('#f-nombre'), err = $('#err-nombre');
    function checked(n) { const c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ''; }
    nameEl.addEventListener('input', () => { nameEl.closest('.field').classList.remove('has-err'); err.textContent = ''; live.textContent = ''; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = nameEl.value.trim();
      if (nombre.length < 2) {
        const m = 'Cuéntanos cómo te llamas para dirigirnos a ti.';
        err.textContent = m; live.textContent = m; nameEl.closest('.field').classList.add('has-err'); nameEl.focus(); return;
      }
      const zona = checked('zona'), cons = checked('consultorio'), msg = $('#f-msg').value.trim();
      const partes = ['Hola Quirolife, soy ' + nombre + '.'];
      if (zona) partes.push('Me duele: ' + zona + '.');
      if (cons) partes.push('Prefiero el consultorio: ' + cons + '.');
      if (msg) partes.push(/[.!?]$/.test(msg) ? msg : msg + '.');
      partes.push('Quiero agendar mi valoración.');
      live.style.color = '#9ff0bd'; live.textContent = 'Listo, abriendo WhatsApp con tu mensaje…';
      abrirWhatsApp(partes.join(' '));
    });
  }

  /* ==========================================================================
     Inclinación 3D y cursor
     ========================================================================== */
  function initTilt() {
    if (!finePointer || !motion) return;
    $$('[data-tilt]').forEach((el) => {
      const max = parseFloat(el.getAttribute('data-tilt')) || 5;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((-((e.clientY - r.top) / r.height - .5)) * max * 2).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }
  function initCursor() {
    const c = $('#cursor');
    if (!c || !finePointer || !motion) return;
    let x = -100, y = -100, tx = -100, ty = -100;
    window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; c.classList.add('is-on'); }, { passive: true });
    document.addEventListener('pointerleave', () => c.classList.remove('is-on'));
    document.addEventListener('pointerover', (e) => { c.classList.toggle('is-big', !!(e.target.closest && e.target.closest('a, button, .chipsel, .ctab, [data-tilt]'))); });
    (function loop() {
      x += (tx - x) * .18; y += (ty - y) * .18;
      c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(-18deg)';
      requestAnimationFrame(loop);
    })();
  }

  /* ==========================================================================
     Arranque
     ========================================================================== */
  safe(initWhatsApp);
  safe(initLoader);
  safe(initHorarios);
  safe(buildZSpine);
  safe(initReveal);
  safe(initNav);
  safe(initServ);
  safe(initCons);
  safe(initCounters);
  safe(initFaq);
  safe(initForm);
  safe(initTilt);
  safe(initCursor);
  safe(initHeroSpine);
  safe(initMiniSpines);
  safe(initEngine);
  window.__qlOk = true;
})();
