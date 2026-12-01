// busandsleep.com: reveals, the hero road, and the pinned story (stop > trip > locked > alarm > slide, arrived).
(() => {
  const d = document;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  d.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el));

  // Pause the looping animations while they are off screen.
  const pause = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('paused', !e.isIntersecting)));
  d.querySelectorAll('.road, .pin').forEach((el) => pause.observe(el));

  const story = d.querySelector('.story');
  if (!story) return;
  const pin = story.querySelector('.pin');
  const phone = story.querySelector('.phone');
  const steps = [...story.querySelectorAll('.step')];
  const km = story.querySelector('[data-km]');
  const eta = story.querySelector('[data-eta]');
  const arc = story.querySelector('.arc');
  const slide = story.querySelector('.slide');
  const railV = story.querySelector('.rail-v');
  const fill = story.querySelector('.rail-fill');
  const busV = story.querySelector('.rail-v .rail-bus');
  const railH = story.querySelector('.rail-h');
  const busH = story.querySelector('.rail-h .rail-bus');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const N = steps.length;
  let state = -1;
  let queued = false;

  if (reduce) {   // No pinning: every step open, the phone on the alarm.
    steps.forEach((s) => s.classList.add('active'));
    phone.dataset.state = '3';
  } else {
    const update = () => {
      queued = false;
      const r = story.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight));   // 0..1 through the story
      const f = p * N;
      const idx = Math.min(N - 1, Math.floor(f));
      const local = clamp(f - idx);
      if (idx !== state) {
        state = idx;
        phone.dataset.state = String(idx);
        pin.dataset.state = String(idx);
        steps.forEach((s, i) => { s.classList.toggle('active', i === idx); s.classList.toggle('done', i < idx); });
      }
      // Step 2: the trip counts down. Steps 3+: stay at the end of the countdown.
      const tp = idx < 1 ? 0 : idx > 1 ? 1 : local;
      km.textContent = (2.4 - 1.8 * tp).toFixed(1);
      eta.textContent = eta.dataset.eta.replace('{n}', String(Math.max(2, Math.round(9 - 7 * tp))));
      arc.style.strokeDashoffset = String(0.85 - 0.75 * tp);
      // Step 5: the knob slides with the scroll, then "You made it".
      const sp = idx < 4 ? 0 : clamp(local / 0.5);
      slide.style.setProperty('--s', sp.toFixed(3));
      phone.dataset.done = idx === 4 && local > 0.58 ? '1' : '0';
      // The bus on the rail follows the whole story.
      if (railV && railV.offsetParent) {
        const a = steps[idx].querySelector('.num');
        const b = steps[Math.min(N - 1, idx + 1)].querySelector('.num');
        const base = railV.getBoundingClientRect().top;
        const ya = a.getBoundingClientRect().top + a.offsetHeight / 2 - base;
        const yb = b.getBoundingClientRect().top + b.offsetHeight / 2 - base;
        const y = idx === N - 1 ? ya : ya + (yb - ya) * local;
        busV.style.transform = `translateY(${y}px) rotate(90deg)`;
        fill.style.transform = `scaleY(${clamp(y / railV.offsetHeight)})`;
      }
      if (railH && railH.offsetParent) busH.style.transform = `translateX(${p * railH.clientWidth * 0.92}px)`;
    };
    phone.dataset.state = '0';
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  // "Hear the alarm": the same beeps as the promo videos, only on a tap.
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
