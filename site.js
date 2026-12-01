// busandsleep.com: reveals, the hero road, and the scroll story (picked stop > trip > locked > alarm).
(() => {
  const d = document;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  d.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el));

  // Pause the looping animations while they are off screen.
  const pause = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('paused', !e.isIntersecting)));
  d.querySelectorAll('.road, .stage').forEach((el) => pause.observe(el));

  const story = d.querySelector('.story');
  if (!story) return;
  const phone = story.querySelector('.phone');
  const chapters = [...story.querySelectorAll('.chapter')];
  const km = story.querySelector('[data-km]');
  const eta = story.querySelector('[data-eta]');
  const arc = story.querySelector('.arc');
  const rail = story.querySelector('.rail');
  const bus = story.querySelector('.rail-bus');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  let state = -1;
  let queued = false;

  function update() {
    queued = false;
    const vh = innerHeight;
    // Phone layout: a chapter is current once its top passes 74% of the screen (the phone fills the top half).
    // Desktop: once its middle passes the middle of the screen.
    const narrow = innerWidth <= 860;
    const line = vh * (narrow ? 0.74 : 0.5);
    let idx = 0;
    const tops = chapters.map((c) => { const r = c.getBoundingClientRect(); return narrow ? r.top : r.top + r.height / 2; });
    tops.forEach((top, i) => { if (top < line) idx = i; });
    if (idx !== state) {
      state = idx;
      phone.dataset.state = String(idx);
      chapters.forEach((c, i) => c.classList.toggle('active', i === idx));
    }
    // The trip counts down between chapter 2 and chapter 4.
    const tp = clamp((line - tops[1]) / Math.max(1, tops[3] - tops[1]));
    km.textContent = (2.4 - 1.8 * tp).toFixed(1);
    eta.textContent = eta.dataset.eta.replace('{n}', String(Math.max(2, Math.round(9 - 7 * tp))));
    arc.style.strokeDashoffset = String(0.85 - 0.75 * tp);
    // The bus on the rail follows the whole story.
    const p = clamp((line - tops[0]) / Math.max(1, tops[3] - tops[0]));
    const vertical = rail.clientHeight > rail.clientWidth;
    const len = (vertical ? rail.clientHeight : rail.clientWidth) * 0.92;
    bus.style.transform = vertical ? `translateY(${p * len}px) rotate(90deg)` : `translateX(${p * len}px)`;
  }
  phone.dataset.state = '0';
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();

  // "Hear the alarm": the same beeps as the app's promo videos, only on a tap.
  const hear = story.querySelector('.hear');
  let ctx;
  hear.addEventListener('click', () => {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ctx.currentTime + 0.05;
    for (let b = 0; b < 3; b++) for (let i = 0; i < 4; i++) {
      const at = t0 + b * 0.9 + i * 0.11;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.25, at + 0.005);
      g.gain.setValueAtTime(0.25, at + 0.07);
      g.gain.linearRampToValueAtTime(0, at + 0.08);
      g.connect(ctx.destination);
      for (const [f, v] of [[1760, 0.6], [880, 0.4]]) {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.frequency.value = f; og.gain.value = v;
        o.connect(og).connect(g); o.start(at); o.stop(at + 0.09);
      }
    }
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300, 150, 300]);
    if (!reduce) { phone.classList.remove('jolt'); void phone.offsetWidth; phone.classList.add('jolt'); }
  });
})();
