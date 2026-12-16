(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});

  let activeRaf = null;
  let activeCanvas = null;

  function prefersReducedMotion() {
    return Boolean(
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function getPalette(themeId) {
    const fallback = ['#0369a1', '#16a34a', '#d97706', '#38bdf8'];
    if (typeof document === 'undefined' || !global.getComputedStyle) return fallback;
    try {
      const styles = global.getComputedStyle(document.documentElement);
      const tokens = ['--accent-primary', '--accent-hover', '--success-border', '--warn-border'];
      const picked = tokens
        .map((t) => styles.getPropertyValue(t).trim())
        .filter((v) => v && !v.startsWith('light-dark('));
      if (themeId === 'classic') {
        return picked.length >= 2 ? [picked[0], picked[1]] : ['#1e40af', '#93c5fd'];
      }
      return picked.length >= 2 ? picked : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function stop() {
    if (activeRaf !== null && global.cancelAnimationFrame) {
      global.cancelAnimationFrame(activeRaf);
      activeRaf = null;
    }
    if (activeCanvas && activeCanvas.parentNode) {
      activeCanvas.parentNode.removeChild(activeCanvas);
    }
    activeCanvas = null;
  }

  function launch(options) {
    if (prefersReducedMotion()) return false;
    if (typeof document === 'undefined' || !document.body) return false;

    stop();

    const themeId = (options && options.themeId) || 'cosmos';
    const isClassic = themeId === 'classic';
    const count = isClassic ? 14 : 34;
    const durationMs = isClassic ? 1200 : 1900;

    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const w = global.innerWidth || 1024;
    const h = global.innerHeight || 768;
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    document.body.appendChild(canvas);
    activeCanvas = canvas;

    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) {
      stop();
      return false;
    }
    ctx.scale(dpr, dpr);

    const palette = getPalette(themeId);
    const originX = w * 0.5;
    const originY = h * 0.28;

    const particles = [];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = (isClassic ? 160 : 220) + Math.random() * 260;
      particles.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: (isClassic ? 5 : 6) + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        shape: i % 3 === 0 ? 'circle' : 'rect',
        color: palette[i % palette.length]
      });
    }

    const startTime = (global.performance && global.performance.now()) || Date.now();
    let lastTime = startTime;

    function frame(now) {
      const elapsed = now - startTime;
      if (elapsed >= durationMs || !activeCanvas) {
        stop();
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const progress = elapsed / durationMs;
      const alpha = Math.max(0, 1 - Math.pow(progress, 1.8));

      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = isClassic ? alpha * 0.7 : alpha * 0.9;

      for (const p of particles) {
        p.vy += 420 * dt;
        p.vx *= 0.99;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        }
        ctx.restore();
      }

      activeRaf = global.requestAnimationFrame(frame);
    }

    activeRaf = global.requestAnimationFrame(frame);
    return true;
  }

  OpComb.Confetti = {
    launch,
    stop
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
