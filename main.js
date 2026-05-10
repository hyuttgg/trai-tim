/* ============================================================
   Heart Particles Animation — main.js
   ============================================================ */

(function () {
  'use strict';

  // ── Canvas Setup ──────────────────────────────────────────
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');

  let W = window.innerWidth;
  let H = window.innerHeight;
  canvas.width = W;
  canvas.height = H;

  window.addEventListener('resize', () => {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    heartPoints = generateHeartPoints(HEART_POINT_COUNT);
  });

  // ── State ─────────────────────────────────────────────────
  let paused = false;
  let animationId = null;
  let tick = 0;

  // Color themes
  const COLOR_THEMES = [
    { name: 'Rose',    colors: ['#ff2d6b','#ff6eb4','#ff9de2','#ffb3e6','#ff4488'] },
    { name: 'Violet',  colors: ['#bf5fff','#e040fb','#ce93d8','#f8bbd0','#9c27b0'] },
    { name: 'Gold',    colors: ['#ffcc00','#ff9800','#ff6d00','#ffeb3b','#ffa726'] },
    { name: 'Cyan',    colors: ['#00e5ff','#18ffff','#84ffff','#00b0ff','#40c4ff'] },
    { name: 'Green',   colors: ['#69ff47','#00e676','#76ff03','#b9f6ca','#ccff90'] },
  ];
  let currentTheme = 0;

  function getTheme() { return COLOR_THEMES[currentTheme]; }
  function randomColor() {
    const cols = getTheme().colors;
    return cols[Math.floor(Math.random() * cols.length)];
  }

  // ── Heart Math ────────────────────────────────────────────
  // Parametric heart: x = 16sin³t, y = 13cost - 5cos2t - 2cos3t - cos4t
  function heartX(t) {
    return 16 * Math.pow(Math.sin(t), 3);
  }
  function heartY(t) {
    return -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  }

  const HEART_POINT_COUNT = 800;
  let heartPoints = generateHeartPoints(HEART_POINT_COUNT);

  function generateHeartPoints(count) {
    const pts = [];
    const cx = W / 2;
    const cy = H / 2;
    const scale = Math.min(W, H) * 0.025;

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      pts.push({
        x: cx + heartX(t) * scale,
        y: cy + heartY(t) * scale,
      });
    }
    return pts;
  }

  // ── Particle Class ────────────────────────────────────────
  class Particle {
    constructor(opts = {}) {
      this.reset(opts);
    }

    reset(opts = {}) {
      // Spawn position: either a heart point or a random screen position
      if (opts.fromHeart && heartPoints.length > 0) {
        const hp = heartPoints[Math.floor(Math.random() * heartPoints.length)];
        this.x = hp.x + (Math.random() - 0.5) * 8;
        this.y = hp.y + (Math.random() - 0.5) * 8;
      } else if (opts.x !== undefined) {
        this.x = opts.x;
        this.y = opts.y;
      } else {
        this.x = Math.random() * W;
        this.y = Math.random() * H;
      }

      // Velocity
      const speed = opts.speed || (Math.random() * 1.5 + 0.2);
      const angle = opts.angle !== undefined ? opts.angle : Math.random() * Math.PI * 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;

      this.color = opts.color || randomColor();
      this.size = opts.size || (Math.random() * 3.5 + 0.8);
      this.maxLife = opts.life || (Math.random() * 180 + 60);
      this.life = this.maxLife;
      this.alpha = 1;
      this.type = opts.type || 'dot';   // 'dot' | 'heart' | 'star'
      this.gravity = opts.gravity || 0;
      this.drag = opts.drag !== undefined ? opts.drag : 0.985;
      this.spin = (Math.random() - 0.5) * 0.1;
      this.angle = Math.random() * Math.PI * 2;
      this.orbiting = opts.orbiting || false;
      this.orbitAngle = opts.orbitAngle || 0;
      this.orbitRadius = opts.orbitRadius || 0;
      this.orbitSpeed = (Math.random() - 0.5) * 0.03 + 0.01;
      this.orbitCx = opts.orbitCx || W / 2;
      this.orbitCy = opts.orbitCy || H / 2;
    }

    update() {
      if (this.orbiting) {
        this.orbitAngle += this.orbitSpeed;
        this.x = this.orbitCx + Math.cos(this.orbitAngle) * this.orbitRadius;
        this.y = this.orbitCy + Math.sin(this.orbitAngle) * this.orbitRadius;
      } else {
        this.vx *= this.drag;
        this.vy *= this.drag;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
      }
      this.angle += this.spin;
      this.life--;
      this.alpha = Math.max(0, this.life / this.maxLife);
    }

    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      if (this.type === 'heart') {
        drawHeart(ctx, 0, 0, this.size * 3, this.color, this.alpha);
      } else if (this.type === 'star') {
        drawStar(ctx, 0, 0, this.size * 1.5, this.color);
      } else {
        // Glowing dot
        const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size * 2.5);
        grd.addColorStop(0, this.color + 'ff');
        grd.addColorStop(0.4, this.color + '99');
        grd.addColorStop(1, this.color + '00');
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }

      ctx.restore();
    }

    isDead() {
      return this.life <= 0;
    }
  }

  // ── Heart Shape Draw Helper ───────────────────────────────
  function drawHeart(ctx, x, y, size, color, alpha = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.3);
    ctx.bezierCurveTo(x, y - size, x + size, y - size, x + size, y - size * 0.3);
    ctx.bezierCurveTo(x + size, y + size * 0.3, x, y + size * 0.75, x, y + size);
    ctx.bezierCurveTo(x, y + size * 0.75, x - size, y + size * 0.3, x - size, y - size * 0.3);
    ctx.bezierCurveTo(x - size, y - size, x, y - size, x, y - size * 0.3);
    ctx.closePath();

    // Gradient fill
    const grd = ctx.createRadialGradient(x, y - size * 0.1, size * 0.1, x, y, size * 1.5);
    grd.addColorStop(0, '#fff');
    grd.addColorStop(0.3, color);
    grd.addColorStop(1, color + '00');
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.restore();
  }

  // ── Star Helper ───────────────────────────────────────────
  function drawStar(ctx, x, y, r, color) {
    const points = 5;
    const inner = r * 0.45;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? r : inner;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
      else ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // ── Heart Outline Particles ───────────────────────────────
  class HeartOutlineParticle {
    constructor(targetX, targetY, delay = 0) {
      const cx = W / 2;
      const cy = H / 2;
      // Start from center or random edge
      const fromEdge = Math.random() < 0.5;
      if (fromEdge) {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0)      { this.x = Math.random() * W; this.y = -20; }
        else if (edge === 1) { this.x = Math.random() * W; this.y = H + 20; }
        else if (edge === 2) { this.x = -20; this.y = Math.random() * H; }
        else                 { this.x = W + 20; this.y = Math.random() * H; }
      } else {
        this.x = cx + (Math.random() - 0.5) * 100;
        this.y = cy + (Math.random() - 0.5) * 100;
      }

      this.tx = targetX;
      this.ty = targetY;
      this.color = randomColor();
      this.size = Math.random() * 2.5 + 0.8;
      this.delay = delay;
      this.arrived = false;
      this.alpha = 0;
      this.trail = [];
      this.trailMax = 6;
      // Pulsing after arrival
      this.pulse = 0;
      this.pulseSpeed = Math.random() * 0.05 + 0.02;
      this.driftAngle = Math.random() * Math.PI * 2;
      this.driftSpeed = Math.random() * 0.015 + 0.005;
      this.driftAmp = Math.random() * 4 + 2;
    }

    update(t) {
      if (t < this.delay) return;

      const progress = Math.min(1, (t - this.delay) / 80);
      this.alpha = Math.min(1, progress * 3);

      if (!this.arrived) {
        const ease = easeOutCubic(progress);
        this.x += (this.tx - this.x) * ease * 0.08;
        this.y += (this.ty - this.y) * ease * 0.08;

        const dx = this.tx - this.x;
        const dy = this.ty - this.y;
        if (Math.sqrt(dx * dx + dy * dy) < 1.5) {
          this.arrived = true;
          this.x = this.tx;
          this.y = this.ty;
        }

        this.trail.unshift({ x: this.x, y: this.y, a: this.alpha });
        if (this.trail.length > this.trailMax) this.trail.pop();
      } else {
        // Gentle drift once arrived
        this.driftAngle += this.driftSpeed;
        this.x = this.tx + Math.cos(this.driftAngle) * this.driftAmp;
        this.y = this.ty + Math.sin(this.driftAngle) * this.driftAmp;
        this.pulse += this.pulseSpeed;
      }
    }

    draw() {
      if (this.alpha <= 0) return;

      // Draw trail
      for (let i = 0; i < this.trail.length; i++) {
        const tp = this.trail[i];
        const ta = (1 - i / this.trail.length) * this.alpha * 0.4;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, this.size * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.globalAlpha = ta;
        ctx.fill();
      }

      // Pulse size
      const pulseSize = this.arrived
        ? this.size * (1 + 0.3 * Math.sin(this.pulse))
        : this.size;

      ctx.save();
      ctx.globalAlpha = this.alpha;

      // Glow
      const grd = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, pulseSize * 4);
      grd.addColorStop(0, this.color + 'cc');
      grd.addColorStop(0.5, this.color + '66');
      grd.addColorStop(1, this.color + '00');
      ctx.beginPath();
      ctx.arc(this.x, this.y, pulseSize * 4, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(this.x, this.y, pulseSize, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();

      ctx.restore();
    }
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // ── Floating Mini Hearts ──────────────────────────────────
  class FloatingHeart {
    constructor(x, y, isClick = false) {
      this.x = x !== undefined ? x : Math.random() * W;
      this.y = y !== undefined ? y : H + 20;
      this.vx = (Math.random() - 0.5) * 1.2;
      this.vy = -(Math.random() * 2 + 1);
      this.size = isClick
        ? Math.random() * 18 + 10
        : Math.random() * 12 + 5;
      this.color = randomColor();
      this.life = 1;
      this.decay = Math.random() * 0.006 + 0.003;
      this.angle = (Math.random() - 0.5) * 0.3;
      this.spin = (Math.random() - 0.5) * 0.02;
      this.wobble = Math.random() * Math.PI * 2;
      this.wobbleSpeed = Math.random() * 0.05 + 0.02;
    }

    update() {
      this.wobble += this.wobbleSpeed;
      this.x += this.vx + Math.sin(this.wobble) * 0.5;
      this.y += this.vy;
      this.angle += this.spin;
      this.vy *= 0.998;
      this.life -= this.decay;
    }

    draw() {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.life);
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      const s = this.size;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s, -s * 0.3, -s * 1.5, s * 0.4, 0, s * 1.3);
      ctx.bezierCurveTo(s * 1.5, s * 0.4, s, -s * 0.3, 0, s * 0.35);
      ctx.closePath();

      const grd = ctx.createRadialGradient(0, s * 0.5, 0, 0, s * 0.5, s * 1.5);
      grd.addColorStop(0, '#fff');
      grd.addColorStop(0.25, this.color);
      grd.addColorStop(1, this.color + '00');
      ctx.fillStyle = grd;
      ctx.fill();

      ctx.restore();
    }

    isDead() {
      return this.life <= 0 || this.y < -50;
    }
  }

  // ── Sparkle Burst ─────────────────────────────────────────
  function spawnBurst(x, y, count = 24, isClick = false) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = Math.random() * 4 + (isClick ? 3 : 1);
      const type = Math.random() < 0.2 ? 'heart' : Math.random() < 0.3 ? 'star' : 'dot';
      particles.push(new Particle({
        x, y,
        angle,
        speed,
        color: randomColor(),
        size: Math.random() * 3 + 1,
        life: Math.random() * 80 + 40,
        gravity: 0.04,
        drag: 0.96,
        type,
      }));
    }

    // Add a few floating hearts at click position
    if (isClick) {
      for (let i = 0; i < 5; i++) {
        floatingHearts.push(new FloatingHeart(
          x + (Math.random() - 0.5) * 30,
          y,
          true
        ));
      }
    }
  }

  // ── Particle Pools ────────────────────────────────────────
  let outlineParticles = [];
  let particles = [];
  let floatingHearts = [];
  const OUTLINE_COUNT = 500;
  const FLOAT_SPAWN_INTERVAL = 12;

  function initOutlineParticles() {
    outlineParticles = [];
    const pts = generateHeartPoints(OUTLINE_COUNT);
    for (let i = 0; i < pts.length; i++) {
      outlineParticles.push(
        new HeartOutlineParticle(pts[i].x, pts[i].y, i * 0.25)
      );
    }
  }

  initOutlineParticles();

  // ── Background Glow ───────────────────────────────────────
  function drawBackground() {
    ctx.fillStyle = 'rgba(10,0,8,0.18)';
    ctx.fillRect(0, 0, W, H);

    // Center glow
    const cx = W / 2;
    const cy = H / 2;
    const scale = Math.min(W, H);
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.55);
    const c = getTheme().colors[0];
    grd.addColorStop(0, c + '1a');
    grd.addColorStop(0.5, c + '09');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }

  // ── Inner Pulsing Heart ───────────────────────────────────
  function drawCenterHeart(t) {
    const cx = W / 2;
    const cy = H / 2;
    const base = Math.min(W, H) * 0.18;
    const pulse = base + Math.sin(t * 0.04) * base * 0.08;
    const theme = getTheme();

    ctx.save();
    ctx.globalAlpha = 0.12 + 0.05 * Math.sin(t * 0.04);

    for (let layer = 3; layer >= 0; layer--) {
      const r = pulse * (1 + layer * 0.25);
      drawHeartShape(ctx, cx, cy, r, theme.colors[layer % theme.colors.length], 1 / (layer + 1));
    }

    ctx.globalAlpha = 0.85;
    drawHeartShape(ctx, cx, cy, pulse, theme.colors[0], 1);
    ctx.restore();
  }

  function drawHeartShape(ctx, cx, cy, size, color, alphaScale) {
    ctx.save();
    ctx.globalAlpha *= alphaScale;
    ctx.beginPath();

    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const scale = size / 17;
      const x = cx + heartX(t) * scale;
      const y = cy + heartY(t) * scale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const grd = ctx.createRadialGradient(cx, cy - size * 0.1, 0, cx, cy, size * 1.1);
    grd.addColorStop(0, '#fff');
    grd.addColorStop(0.3, color);
    grd.addColorStop(1, color + '00');
    ctx.fillStyle = grd;
    ctx.shadowColor = color;
    ctx.shadowBlur = 40;
    ctx.fill();
    ctx.restore();
  }

  // ── Inner Flowing Particles on Heart ─────────────────────
  function spawnHeartFlowParticles() {
    if (tick % 3 !== 0) return;
    for (let i = 0; i < 3; i++) {
      const t = Math.random() * Math.PI * 2;
      const scale = Math.min(W, H) * 0.025;
      const cx = W / 2, cy = H / 2;
      const px = cx + heartX(t) * scale;
      const py = cy + heartY(t) * scale;
      particles.push(new Particle({
        x: px, y: py,
        fromHeart: false,
        speed: Math.random() * 1 + 0.2,
        angle: Math.random() * Math.PI * 2,
        color: randomColor(),
        size: Math.random() * 2 + 0.5,
        life: Math.random() * 60 + 30,
        gravity: -0.01,
        drag: 0.97,
        type: 'dot',
      }));
    }
  }

  // ── Animation Loop ────────────────────────────────────────
  function animate() {
    if (!paused) {
      tick++;
      drawBackground();
      drawCenterHeart(tick);

      // Outline particles
      for (let i = outlineParticles.length - 1; i >= 0; i--) {
        outlineParticles[i].update(tick);
        outlineParticles[i].draw();
      }

      // Sparkle / burst particles
      spawnHeartFlowParticles();
      for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw();
        if (particles[i].isDead()) particles.splice(i, 1);
      }

      // Floating hearts (rise from bottom periodically)
      if (tick % FLOAT_SPAWN_INTERVAL === 0) {
        floatingHearts.push(new FloatingHeart());
      }
      for (let i = floatingHearts.length - 1; i >= 0; i--) {
        floatingHearts[i].update();
        floatingHearts[i].draw();
        if (floatingHearts[i].isDead()) floatingHearts.splice(i, 1);
      }
    }

    animationId = requestAnimationFrame(animate);
  }

  animate();

  // ── Interaction — Click / Touch ───────────────────────────
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    spawnBurst(x, y, 32, true);
  });

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      const rect = canvas.getBoundingClientRect();
      spawnBurst(touch.clientX - rect.left, touch.clientY - rect.top, 32, true);
    }
  }, { passive: false });

  // Mouse move — gentle particle trail
  let lastMouse = null;
  canvas.addEventListener('mousemove', (e) => {
    if (paused) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (lastMouse) {
      const dx = x - lastMouse.x;
      const dy = y - lastMouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 10) {
        for (let i = 0; i < 2; i++) {
          particles.push(new Particle({
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 8,
            speed: Math.random() * 1 + 0.3,
            color: randomColor(),
            size: Math.random() * 2 + 0.5,
            life: Math.random() * 40 + 20,
            gravity: 0.02,
            drag: 0.97,
            type: 'dot',
          }));
        }
      }
    }
    lastMouse = { x, y };
  });

  // ── Controls ──────────────────────────────────────────────
  document.getElementById('btn-burst').addEventListener('click', () => {
    const cx = W / 2, cy = H / 2;
    spawnBurst(cx, cy, 80, false);

    // Also burst from multiple heart points
    const pts = generateHeartPoints(40);
    for (const p of pts) {
      spawnBurst(p.x, p.y, 6, false);
    }
  });

  document.getElementById('btn-pause').addEventListener('click', function () {
    paused = !paused;
    this.textContent = paused ? '▶ Resume' : '⏸ Pause';
  });

  document.getElementById('btn-color').addEventListener('click', () => {
    currentTheme = (currentTheme + 1) % COLOR_THEMES.length;
    initOutlineParticles();

    // Color name flash feedback
    const name = COLOR_THEMES[currentTheme].name;
    const flash = document.createElement('div');
    flash.textContent = name;
    flash.style.cssText = `
      position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
      color:#fff;font-family:'Outfit',sans-serif;font-size:2rem;font-weight:600;
      opacity:1;transition:opacity 0.8s;pointer-events:none;
      text-shadow:0 0 20px currentColor;
    `;
    document.body.appendChild(flash);
    setTimeout(() => { flash.style.opacity = '0'; }, 300);
    setTimeout(() => flash.remove(), 1100);
  });

})();
