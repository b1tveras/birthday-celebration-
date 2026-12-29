/* ============================================================
   Birthday Gala — Interactive 3D & Celebration FX Engine
   ============================================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'birthday_gala_config_v2';
  const WISHES_KEY = 'birthday_gala_wishes_v1';

  const DEFAULT_CONFIG = {
    name: 'Gullu',
    agePill: '✨ Golden Year',
    greeting: 'Happy Birthday',
    badge: "It's Celebration Time",
    date: '',
    heroMessage:
      'May your year sparkle with unforgettable adventures, endless laughter, radiant health, and every dream your heart dares to chase.',
    secretWish:
      'May this new chapter bring you fearless joy, quiet mornings filled with peace, bold victories, and people who celebrate your light every single day.',
    giftTitle: 'Unlimited Happiness & One Grand Adventure',
    giftMessage:
      'Redeemable anytime for your favorite dinner, a weekend getaway, endless laughter, and full main-character energy all year long.',
    theme: 'midnight',
  };

  const DEFAULT_WISHES = [
    {
      author: 'Maya & Leo',
      emoji: '🥂',
      text: 'Wishing you a year filled with bold dreams, spontaneous laughter, and every bit of happiness you bring to everyone around you!',
      time: 'Just now',
    },
    {
      author: 'Sophia',
      emoji: '✨',
      text: 'May every candle you blow out today turn into a bright memory tomorrow. Cheers to your brightest chapter yet!',
      time: 'Today',
    },
    {
      author: 'Daniel',
      emoji: '🎉',
      text: 'Another trip around the sun looking better than ever! Keep shining and never stop celebrating the little wins.',
      time: 'Today',
    },
    {
      author: 'Elena',
      emoji: '💖',
      text: 'Sending you all the warmth, good health, and magical surprises a new year can hold. Happy Birthday!',
      time: 'Today',
    },
  ];

  const POP_QUOTES = [
    'Shine bright! ✨',
    'Best year ever! 🎉',
    'Make a wish! 🌟',
    'Pure magic! 💫',
    'Cheers to you! 🥂',
    'Stay golden! 💛',
    'Dream big! 🚀',
    'Endless joy! 💖',
    'Soar high! 🎈',
    'Unstoppable! 🔥',
  ];

  const THEME_LIST = ['midnight', 'rose', 'aurora'];
  const THEME_PALETTES = {
    midnight: ['#ffd37a', '#ff7ab6', '#8b5cf6', '#fff2cc', '#ffa94d', '#b892ff'],
    rose: ['#ffb8cc', '#ff758f', '#c77dff', '#ffe5b4', '#ff4d6d', '#e0aaff'],
    aurora: ['#7bf1ff', '#ffd166', '#8a5cf6', '#38ef7d', '#ffffff', '#64dfdf'],
  };

  let config = loadConfig();
  let wishes = loadWishes();
  let audioEnabled = false;
  let audioCtx = null;
  let melodyTimer = null;
  let melodyPlaying = false;
  let userMutedAudio = false;
  let balloonPopCount = 0;
  let sparkCount = 0;
  let giftTaps = 0;
  const GIFT_TAPS_NEEDED = 3;
  let selectedEmoji = '🎉';
  let micStream = null;
  let micRaf = null;
  let micListening = false;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ------------------------------------------------------------
     Storage & Personalization Binding
     ------------------------------------------------------------ */
  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : { ...DEFAULT_CONFIG };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {}
  }

  function loadWishes() {
    try {
      const raw = localStorage.getItem(WISHES_KEY);
      return raw ? JSON.parse(raw) : [...DEFAULT_WISHES];
    } catch {
      return [...DEFAULT_WISHES];
    }
  }

  function saveWishes() {
    try {
      localStorage.setItem(WISHES_KEY, JSON.stringify(wishes));
    } catch {}
  }

  function applyConfig() {
    document.documentElement.setAttribute('data-theme', config.theme || 'midnight');
    document.title = `${config.greeting}, ${config.name} — A 3D Celebration`;

    $$('[data-bind]').forEach((el) => {
      const key = el.getAttribute('data-bind');
      if (config[key] !== undefined && config[key] !== '') {
        el.textContent = config[key];
      }
    });

    updateCountdown();
    if (typeof updateThreeTheme === 'function') updateThreeTheme();
  }

  /* ------------------------------------------------------------
     Toast Notification
     ------------------------------------------------------------ */
  let toastTimeout = null;
  function showToast(msg) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function bumpSparks(amount) {
    sparkCount += amount;
    const el = $('#spark-count');
    if (el) el.textContent = sparkCount.toLocaleString();
  }

  /* ------------------------------------------------------------
     Web Audio API Synthesized Sound Engine (No External Files!)
     ------------------------------------------------------------ */
  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.28, volume = 0.08, type = 'triangle', startOffset = 0) {
    if (!audioEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playChimeChord() {
    if (!audioEnabled) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone(f, 0.9, 0.055, 'sine', i * 0.065);
    });
  }

  function playPopSound() {
    if (!audioEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playFireworkBoom() {
    if (!audioEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.25;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  function playCandleBlowSound() {
    if (!audioEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.18;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // Synthesized Music-Box "Happy Birthday" Melody
  const BIRTHDAY_MELODY = [
    [392.0, 0.3], [392.0, 0.2], [440.0, 0.5], [392.0, 0.5], [523.25, 0.5], [493.88, 0.9],
    [392.0, 0.3], [392.0, 0.2], [440.0, 0.5], [392.0, 0.5], [587.33, 0.5], [523.25, 0.9],
    [392.0, 0.3], [392.0, 0.2], [783.99, 0.5], [659.25, 0.5], [523.25, 0.5], [493.88, 0.5], [440.0, 0.8],
    [698.46, 0.3], [698.46, 0.2], [659.25, 0.5], [523.25, 0.5], [587.33, 0.5], [523.25, 1.0],
  ];

  function startMelody() {
    if (melodyPlaying) return;
    userMutedAudio = false;
    audioEnabled = true;
    updateAudioUI();
    const ctx = ensureAudio();
    melodyPlaying = true;
    const lbl = $('#melody-label');
    if (lbl) lbl.textContent = 'Stop Melody';

    let step = 0;
    const tick = () => {
      if (!melodyPlaying) return;
      const activeCtx = ensureAudio();
      if (!activeCtx || activeCtx.state !== 'running') {
        melodyTimer = setTimeout(tick, 220);
        return;
      }
      const [freq, dur] = BIRTHDAY_MELODY[step];
      playTone(freq, dur * 1.15, 0.085, 'triangle');
      playTone(freq * 2, dur * 0.7, 0.024, 'sine'); // sparkling music-box overtone
      step++;
      if (step >= BIRTHDAY_MELODY.length) {
        step = 0;
        melodyTimer = setTimeout(tick, dur * 1000 + 650);
      } else {
        melodyTimer = setTimeout(tick, dur * 1000);
      }
    };
    if (ctx) tick();
    else stopMelody();
  }

  function unlockAndPlayOnFirstGesture() {
    const unlock = () => {
      if (userMutedAudio) return;
      const ctx = ensureAudio();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (!melodyPlaying) {
        startMelody();
      }
    };
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
      document.addEventListener(evt, unlock, { once: true, capture: true, passive: true });
    });
  }

  function stopMelody() {
    melodyPlaying = false;
    clearTimeout(melodyTimer);
    const lbl = $('#melody-label');
    if (lbl) lbl.textContent = 'Play Melody';
  }

  function updateAudioUI() {
    const icon = $('#audio-icon');
    const btn = $('#audio-btn');
    if (icon) icon.textContent = audioEnabled ? '🔊' : '🔇';
    if (btn) btn.setAttribute('aria-pressed', String(audioEnabled));
  }

  /* ------------------------------------------------------------
     Real-time Three.js 3D WebGL Background Scene
     ------------------------------------------------------------ */
  let threeScene, threeCamera, threeRenderer, starPoints, jewelGroup, torusRing;
  let pointerX = 0;
  let pointerY = 0;

  function initThreeBackground() {
    const canvas = $('#three-bg');
    if (!canvas) return;
    if (typeof window.THREE === 'undefined') {
      initFallbackStarfield(canvas);
      return;
    }

    try {
      const THREE = window.THREE;
      threeScene = new THREE.Scene();
      threeCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      threeCamera.position.z = 36;

      threeRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      threeRenderer.setSize(window.innerWidth, window.innerHeight);

      // Soft ambient + colored point lights
      const ambient = new THREE.AmbientLight(0xffffff, 0.65);
      threeScene.add(ambient);

      const lightGold = new THREE.PointLight(0xffd37a, 2.2, 120);
      lightGold.position.set(18, 16, 22);
      threeScene.add(lightGold);

      const lightViolet = new THREE.PointLight(0x9b5cf6, 2.0, 120);
      lightViolet.position.set(-20, -10, 18);
      threeScene.add(lightViolet);

      // Starfield galaxy particles
      const starCount = 900;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const palette = THEME_PALETTES[config.theme] || THEME_PALETTES.midnight;

      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 110;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 80;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
        const c = new THREE.Color(palette[i % palette.length]);
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const starMat = new THREE.PointsMaterial({
        size: 0.42,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      starPoints = new THREE.Points(starGeo, starMat);
      threeScene.add(starPoints);

      // Floating 3D celebration crystals / polyhedrons
      jewelGroup = new THREE.Group();
      const geos = [
        new THREE.OctahedronGeometry(1.15, 0),
        new THREE.IcosahedronGeometry(0.95, 0),
        new THREE.TetrahedronGeometry(1.1, 0),
        new THREE.TorusGeometry(0.85, 0.24, 12, 32),
      ];

      for (let i = 0; i < 20; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(palette[i % palette.length]),
          metalness: 0.78,
          roughness: 0.18,
          emissive: new THREE.Color(palette[(i + 1) % palette.length]),
          emissiveIntensity: 0.22,
          transparent: true,
          opacity: 0.75,
        });
        const mesh = new THREE.Mesh(geos[i % geos.length], mat);
        mesh.position.set(
          (Math.random() - 0.5) * 58,
          (Math.random() - 0.5) * 36,
          (Math.random() - 0.5) * 30 - 8
        );
        mesh.scale.setScalar(0.55 + Math.random() * 0.85);
        mesh.userData = {
          baseY: mesh.position.y,
          speed: 0.4 + Math.random() * 0.9,
          rotX: (Math.random() - 0.5) * 0.015,
          rotY: (Math.random() - 0.5) * 0.02,
          phase: Math.random() * Math.PI * 2,
        };
        jewelGroup.add(mesh);
      }
      threeScene.add(jewelGroup);

      // Delicate glowing celestial orbit ring
      const ringGeo = new THREE.TorusGeometry(19, 0.07, 12, 120);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(palette[0]),
        transparent: true,
        opacity: 0.18,
      });
      torusRing = new THREE.Mesh(ringGeo, ringMat);
      torusRing.rotation.x = Math.PI * 0.36;
      torusRing.position.z = -12;
      threeScene.add(torusRing);

      window.addEventListener('resize', () => {
        threeCamera.aspect = window.innerWidth / window.innerHeight;
        threeCamera.updateProjectionMatrix();
        threeRenderer.setSize(window.innerWidth, window.innerHeight);
      });

      const clock = new THREE.Clock();
      const animate = () => {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        starPoints.rotation.y = t * 0.025 + pointerX * 0.15;
        starPoints.rotation.x = pointerY * 0.08;

        torusRing.rotation.z = t * 0.06;
        jewelGroup.children.forEach((m) => {
          m.rotation.x += m.userData.rotX;
          m.rotation.y += m.userData.rotY;
          m.position.y = m.userData.baseY + Math.sin(t * m.userData.speed + m.userData.phase) * 1.4;
        });

        threeCamera.position.x += (pointerX * 4.2 - threeCamera.position.x) * 0.04;
        threeCamera.position.y += (-pointerY * 2.6 - threeCamera.position.y) * 0.04;
        threeCamera.lookAt(0, 0, 0);

        threeRenderer.render(threeScene, threeCamera);
      };
      animate();
    } catch {
      initFallbackStarfield(canvas);
    }
  }

  function updateThreeTheme() {
    if (!threeScene || typeof window.THREE === 'undefined' || !jewelGroup) return;
    const THREE = window.THREE;
    const palette = THEME_PALETTES[config.theme] || THEME_PALETTES.midnight;
    if (torusRing) torusRing.material.color.set(palette[0]);
    jewelGroup.children.forEach((mesh, i) => {
      mesh.material.color.set(palette[i % palette.length]);
      mesh.material.emissive.set(palette[(i + 1) % palette.length]);
    });
    if (starPoints) {
      const attr = starPoints.geometry.getAttribute('color');
      for (let i = 0; i < attr.count; i++) {
        const c = new THREE.Color(palette[i % palette.length]);
        attr.setXYZ(i, c.r, c.g, c.b);
      }
      attr.needsUpdate = true;
    }
  }

  function initFallbackStarfield(canvas) {
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.8 + 0.4,
      a: Math.random() * Math.PI * 2,
      s: 0.015 + Math.random() * 0.03,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pal = THEME_PALETTES[config.theme] || THEME_PALETTES.midnight;
      stars.forEach((s, i) => {
        s.a += s.s;
        ctx.globalAlpha = 0.25 + (Math.sin(s.a) * 0.5 + 0.5) * 0.65;
        ctx.fillStyle = pal[i % pal.length];
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    draw();
  }

  /* ------------------------------------------------------------
     2D High-DPI FX Canvas: Fireworks, Confetti, Sparkles, Smoke
     ------------------------------------------------------------ */
  const fxCanvas = $('#fx-canvas');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  const particles = [];
  const confetti = [];
  const smoke = [];
  const trails = [];

  function resizeFxCanvas() {
    if (!fxCanvas || !fxCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeFxCanvas();
  window.addEventListener('resize', resizeFxCanvas);

  function getPalette() {
    return THEME_PALETTES[config.theme] || THEME_PALETTES.midnight;
  }

  function burstFirework(x, y, count = 64) {
    const pal = getPalette();
    bumpSparks(count);
    playFireworkBoom();
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const speed = 2.2 + Math.random() * 6.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.8 + Math.random() * 2.8,
        color: pal[Math.floor(Math.random() * pal.length)],
        alpha: 1,
        decay: 0.012 + Math.random() * 0.014,
        gravity: 0.075,
      });
    }
    // Inner glowing ring
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * 2.4,
        vy: Math.sin(angle) * 2.4,
        size: 2.6,
        color: '#ffffff',
        alpha: 0.95,
        decay: 0.025,
        gravity: 0.03,
      });
    }
  }

  function launchFireworkVolley(shots = 5) {
    for (let i = 0; i < shots; i++) {
      setTimeout(() => {
        const x = window.innerWidth * (0.16 + Math.random() * 0.68);
        const y = window.innerHeight * (0.14 + Math.random() * 0.36);
        burstFirework(x, y, 68);
      }, i * 320);
    }
  }

  function launchConfetti(count = 110, originX = window.innerWidth / 2, originY = window.innerHeight * 0.35) {
    const pal = getPalette();
    bumpSparks(count);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 4 + Math.random() * 11;
      confetti.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 8,
        h: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: pal[Math.floor(Math.random() * pal.length)],
        life: 1,
        decay: 0.0045 + Math.random() * 0.004,
      });
    }
  }

  function spawnConfettiCannons() {
    launchConfetti(90, 60, window.innerHeight * 0.85);
    launchConfetti(90, window.innerWidth - 60, window.innerHeight * 0.85);
    launchConfetti(60, window.innerWidth * 0.5, window.innerHeight * 0.25);
  }

  function spawnSmokeWisp(x, y) {
    for (let i = 0; i < 14; i++) {
      smoke.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -1.1 - Math.random() * 1.4,
        r: 4 + Math.random() * 6,
        alpha: 0.55,
      });
    }
  }

  function animateFx() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // Cursor stardust trail
    for (let i = trails.length - 1; i >= 0; i--) {
      const t = trails[i];
      t.x += t.vx;
      t.y += t.vy;
      t.alpha -= 0.032;
      if (t.alpha <= 0) {
        trails.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = t.alpha;
      fxCtx.fillStyle = t.color;
      fxCtx.beginPath();
      fxCtx.arc(t.x, t.y, t.size, 0, Math.PI * 2);
      fxCtx.fill();
    }

    // Fireworks sparks
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= 0.982;
      p.vy = p.vy * 0.982 + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = p.alpha;
      fxCtx.fillStyle = p.color;
      fxCtx.shadowColor = p.color;
      fxCtx.shadowBlur = 10;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.shadowBlur = 0;

    // 3D-tumbled confetti ribbons
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.vx *= 0.99;
      c.vy += 0.22;
      c.x += c.vx;
      c.y += c.vy;
      c.rot += c.vRot;
      c.life -= c.decay;
      if (c.life <= 0 || c.y > window.innerHeight + 40) {
        confetti.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.translate(c.x, c.y);
      fxCtx.rotate(c.rot);
      fxCtx.scale(1, Math.cos(c.rot * 1.4));
      fxCtx.globalAlpha = Math.min(1, c.life * 1.4);
      fxCtx.fillStyle = c.color;
      fxCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      fxCtx.restore();
    }

    // Candle smoke wisps
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.x += s.vx + Math.sin(s.y * 0.05) * 0.35;
      s.y += s.vy;
      s.r += 0.28;
      s.alpha -= 0.008;
      if (s.alpha <= 0) {
        smoke.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = s.alpha;
      fxCtx.fillStyle = '#e8e4f5';
      fxCtx.beginPath();
      fxCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      fxCtx.fill();
    }

    fxCtx.globalAlpha = 1;
    requestAnimationFrame(animateFx);
  }
  animateFx();

  /* ------------------------------------------------------------
     Interactive Floating Poppable Balloons
     ------------------------------------------------------------ */
  const balloonLayer = $('#balloon-layer');
  function spawnBalloon(customLeft = null) {
    if (!balloonLayer) return;
    if (balloonLayer.children.length > 26) return;

    const pal = getPalette();
    const color = pal[Math.floor(Math.random() * pal.length)];
    const size = 44 + Math.random() * 26;
    const dur = 15 + Math.random() * 11;
    const left = customLeft !== null ? customLeft : 4 + Math.random() * 90;

    const el = document.createElement('div');
    el.className = 'balloon';
    el.style.left = `${left}%`;
    el.style.setProperty('--size', `${size}px`);
    el.style.setProperty('--dur', `${dur}s`);
    el.style.setProperty('--sway-dur', `${3.2 + Math.random() * 2.6}s`);
    el.style.background = `radial-gradient(circle at 32% 28%, #ffffff, ${color} 46%, rgba(15, 8, 30, 0.72) 100%)`;

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (el.classList.contains('popping')) return;
      el.classList.add('popping');
      playPopSound();

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      burstFirework(cx, cy, 26);

      balloonPopCount++;
      const cnt = $('#balloon-pop-count');
      if (cnt) cnt.textContent = balloonPopCount;

      const quote = document.createElement('div');
      quote.className = 'pop-quote';
      quote.textContent = POP_QUOTES[Math.floor(Math.random() * POP_QUOTES.length)];
      quote.style.left = `${cx}px`;
      quote.style.top = `${cy}px`;
      document.body.appendChild(quote);
      setTimeout(() => quote.remove(), 1550);
      setTimeout(() => el.remove(), 240);
    });

    balloonLayer.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, dur * 1000 + 400);
  }

  function releaseBalloonWave(count = 10) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => spawnBalloon(), i * 180);
    }
    showToast(`🎈 Released ${count} wishes into the sky — pop them!`);
  }

  /* ------------------------------------------------------------
     3D Perspective Tilt & Glare Interactions
     ------------------------------------------------------------ */
  function initTiltCards() {
    $$('.tilt-card').forEach((card) => {
      const strength = Number(card.dataset.tiltStrength || 12);
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * strength * 2;
        const rotX = (0.5 - py) * strength * 2;
        card.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.02,1.02,1.02)`;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------
     Countdown Timer
     ------------------------------------------------------------ */
  function updateCountdown() {
    const grid = $('#countdown-grid');
    const banner = $('#celebrate-today-banner');
    const label = $('#countdown-label');
    if (!grid || !banner || !label) return;

    if (!config.date) {
      grid.classList.add('hidden');
      banner.classList.remove('hidden');
      label.textContent = 'Celebration Status';
      return;
    }

    const now = new Date();
    const parts = config.date.split('-').map(Number);
    const target = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);
    const isToday =
      now.getFullYear() === target.getFullYear() &&
      now.getMonth() === target.getMonth() &&
      now.getDate() === target.getDate();

    const diff = target.getTime() - now.getTime();
    if (isToday || diff <= 0) {
      grid.classList.add('hidden');
      banner.classList.remove('hidden');
      label.textContent = isToday ? 'Today Is The Day' : 'Celebration Unlocked';
      return;
    }

    grid.classList.remove('hidden');
    banner.classList.add('hidden');
    label.textContent = 'Countdown to Celebration';

    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);

    $('#cd-days').textContent = String(d).padStart(2, '0');
    $('#cd-hours').textContent = String(h).padStart(2, '0');
    $('#cd-mins').textContent = String(m).padStart(2, '0');
    $('#cd-secs').textContent = String(s).padStart(2, '0');
  }
  setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------
     Interactive Make-a-Wish Candle Blow-Out
     ------------------------------------------------------------ */
  const candleNodes = $$('.candle-node');
  const wishReveal = $('#wish-reveal');
  const wishCakeArea = $('#wish-cake-area');
  const relightBtn = $('#relight-btn');
  const blowAllBtn = $('#blow-all-btn');
  const micBlowBtn = $('#mic-blow-btn');
  const micStatus = $('#mic-status');

  function updateCandleStatus() {
    const remaining = candleNodes.filter((c) => !c.classList.contains('out')).length;
    const remEl = $('#candles-remaining');
    if (remEl) remEl.textContent = remaining;

    if (remaining === 0) {
      wishCakeArea.classList.add('all-out');
      wishReveal.classList.add('open');
      relightBtn.classList.remove('hidden');
      blowAllBtn.classList.add('hidden');
      stopMicListening();
      playChimeChord();
      launchFireworkVolley(6);
      spawnConfettiCannons();
      showToast('🌟 All candles blown out — your wish is soaring!');
    }
  }

  function extinguishCandle(node) {
    if (!node || node.classList.contains('out')) return;
    node.classList.add('out');
    node.setAttribute('aria-pressed', 'true');
    playCandleBlowSound();
    const rect = node.getBoundingClientRect();
    spawnSmokeWisp(rect.left + rect.width / 2, rect.top + 16);
    updateCandleStatus();
  }

  candleNodes.forEach((node) => {
    node.addEventListener('click', (e) => {
      e.stopPropagation();
      extinguishCandle(node);
    });
  });

  if (blowAllBtn) {
    blowAllBtn.addEventListener('click', () => {
      candleNodes.forEach((node, idx) => {
        setTimeout(() => extinguishCandle(node), idx * 180);
      });
    });
  }

  if (relightBtn) {
    relightBtn.addEventListener('click', () => {
      candleNodes.forEach((node) => {
        node.classList.remove('out');
        node.setAttribute('aria-pressed', 'false');
      });
      wishCakeArea.classList.remove('all-out');
      wishReveal.classList.remove('open');
      relightBtn.classList.add('hidden');
      blowAllBtn.classList.remove('hidden');
      showToast('🔥 Candles relit — make another wish!');
    });
  }

  function stopMicListening() {
    micListening = false;
    if (micRaf) cancelAnimationFrame(micRaf);
    micRaf = null;
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    const lbl = $('#mic-btn-label');
    if (lbl) lbl.textContent = 'Use Mic to Blow';
  }

  async function toggleMicBlow() {
    if (micListening) {
      stopMicListening();
      micStatus.textContent = '';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micStatus.textContent = 'Microphone is unavailable here — click the flames or "Blow Out Candles".';
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = ensureAudio();
      if (!ctx) return;
      const source = ctx.createMediaStreamSource(micStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      micListening = true;
      $('#mic-btn-label').textContent = 'Listening... (Stop)';
      micStatus.textContent = 'Blow gently toward your microphone to extinguish the flames!';

      const checkVolume = () => {
        if (!micListening) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        if (avg > 44) {
          const lit = candleNodes.filter((c) => !c.classList.contains('out'));
          if (lit.length) {
            extinguishCandle(lit[Math.floor(Math.random() * lit.length)]);
          }
        }
        micRaf = requestAnimationFrame(checkVolume);
      };
      checkVolume();
    } catch {
      micStatus.textContent = 'Microphone permission denied — click the flames directly instead!';
    }
  }

  if (micBlowBtn) micBlowBtn.addEventListener('click', toggleMicBlow);

  /* ------------------------------------------------------------
     Interactive 3D Gift Box Unwrap
     ------------------------------------------------------------ */
  const giftInteractive = $('#gift-interactive');
  const giftBadge = $('#gift-tap-badge');
  const giftProgress = $('#gift-progress');
  const goldenTicket = $('#golden-ticket');
  const unwrapBtn = $('#unwrap-gift-btn');
  const rewrapBtn = $('#rewrap-gift-btn');

  function handleGiftTap() {
    if (giftTaps >= GIFT_TAPS_NEEDED) return;
    giftTaps++;
    giftInteractive.classList.remove('shake');
    void giftInteractive.offsetWidth;
    giftInteractive.classList.add('shake');

    const pct = Math.min(100, (giftTaps / GIFT_TAPS_NEEDED) * 100);
    giftProgress.style.width = `${pct}%`;

    const rect = giftInteractive.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    if (giftTaps < GIFT_TAPS_NEEDED) {
      playPopSound();
      burstFirework(cx, cy, 28);
      const left = GIFT_TAPS_NEEDED - giftTaps;
      giftBadge.textContent = `Tap to Unwrap (${left})`;
      showToast(`Almost open! ${left} more tap${left > 1 ? 's' : ''}...`);
    } else {
      giftInteractive.classList.add('opened');
      giftBadge.textContent = '🎉 Unlocked!';
      goldenTicket.classList.add('open');
      unwrapBtn.classList.add('hidden');
      rewrapBtn.classList.remove('hidden');
      playChimeChord();
      launchConfetti(140, cx, cy);
      launchFireworkVolley(4);
      showToast('🎁 Surprise Unlocked! Happy Birthday!');
    }
  }

  if (giftInteractive) {
    giftInteractive.addEventListener('click', handleGiftTap);
    giftInteractive.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleGiftTap();
      }
    });
  }

  if (unwrapBtn) {
    unwrapBtn.addEventListener('click', () => {
      if (giftTaps < GIFT_TAPS_NEEDED) {
        giftTaps = GIFT_TAPS_NEEDED - 1;
        handleGiftTap();
      }
    });
  }

  if (rewrapBtn) {
    rewrapBtn.addEventListener('click', () => {
      giftTaps = 0;
      giftProgress.style.width = '0%';
      giftInteractive.classList.remove('opened');
      giftBadge.textContent = 'Tap to Unwrap (3)';
      goldenTicket.classList.remove('open');
      unwrapBtn.classList.remove('hidden');
      rewrapBtn.classList.add('hidden');
    });
  }

  /* ------------------------------------------------------------
     Wish Wall
     ------------------------------------------------------------ */
  const wishGrid = $('#wish-cards-grid');
  function renderWishes() {
    if (!wishGrid) return;
    wishGrid.innerHTML = '';
    wishes.forEach((w) => {
      const card = document.createElement('article');
      card.className = 'wish-card';

      const top = document.createElement('div');
      top.className = 'wish-card-top';
      const emoji = document.createElement('span');
      emoji.className = 'wish-emoji';
      emoji.textContent = w.emoji || '✨';
      const time = document.createElement('span');
      time.className = 'wish-time';
      time.textContent = w.time || 'Today';
      top.append(emoji, time);

      const body = document.createElement('p');
      body.textContent = w.text;

      const author = document.createElement('div');
      author.className = 'wish-author';
      author.textContent = `— ${w.author}`;

      card.append(top, body, author);
      wishGrid.appendChild(card);
    });
  }

  $$('.emoji-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('.emoji-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      selectedEmoji = chip.dataset.emoji;
    });
  });

  const wishForm = $('#wish-form');
  if (wishForm) {
    wishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const author = $('#wish-author').value.trim();
      const text = $('#wish-text').value.trim();
      if (!author || !text) return;

      wishes.unshift({ author, emoji: selectedEmoji, text, time: 'Just now' });
      saveWishes();
      renderWishes();
      wishForm.reset();

      playChimeChord();
      launchConfetti(60, window.innerWidth * 0.5, window.innerHeight * 0.45);
      showToast('✨ Your wish is glowing on the wall!');
    });
  }

  /* ------------------------------------------------------------
     Modals: 3D Lightbox & Personalize Customizer
     ------------------------------------------------------------ */
  function openModal(id) {
    const m = $(id);
    if (!m) return;
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
  }

  function closeAllModals() {
    $$('.modal.open').forEach((m) => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
  }

  $$('[data-close-modal]').forEach((el) => el.addEventListener('click', closeAllModals));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  $$('[data-open-lightbox]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('.gallery-card');
      if (!card) return;
      const lbImg = $('#lightbox-img');
      lbImg.src = card.dataset.img;
      lbImg.alt = card.dataset.title;
      lbImg.classList.toggle('blend-screen', Boolean(card.querySelector('img.blend-screen')));
      $('#lightbox-title').textContent = card.dataset.title;
      $('#lightbox-caption').textContent = card.dataset.caption;
      openModal('#lightbox');
    });
  });

  $$('[data-release-balloons]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      releaseBalloonWave(10);
    });
  });

  $$('[data-trigger-volley]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      launchFireworkVolley(7);
      showToast('🎆 Sky show ignited!');
    });
  });

  // Personalize Modal
  const customizeBtn = $('#customize-btn');
  const customizeForm = $('#customize-form');
  if (customizeBtn) {
    customizeBtn.addEventListener('click', () => {
      $('#cfg-name').value = config.name;
      $('#cfg-age').value = config.agePill;
      $('#cfg-greeting').value = config.greeting;
      $('#cfg-date').value = config.date || '';
      $('#cfg-hero-msg').value = config.heroMessage;
      $('#cfg-secret-wish').value = config.secretWish;
      $('#cfg-gift-title').value = config.giftTitle;
      $('#cfg-gift-msg').value = config.giftMessage;
      $('#cfg-theme').value = config.theme || 'midnight';
      openModal('#customize-modal');
    });
  }

  if (customizeForm) {
    customizeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      config = {
        ...config,
        name: $('#cfg-name').value.trim() || DEFAULT_CONFIG.name,
        agePill: $('#cfg-age').value.trim() || DEFAULT_CONFIG.agePill,
        greeting: $('#cfg-greeting').value.trim() || DEFAULT_CONFIG.greeting,
        date: $('#cfg-date').value,
        heroMessage: $('#cfg-hero-msg').value.trim() || DEFAULT_CONFIG.heroMessage,
        secretWish: $('#cfg-secret-wish').value.trim() || DEFAULT_CONFIG.secretWish,
        giftTitle: $('#cfg-gift-title').value.trim() || DEFAULT_CONFIG.giftTitle,
        giftMessage: $('#cfg-gift-msg').value.trim() || DEFAULT_CONFIG.giftMessage,
        theme: $('#cfg-theme').value || 'midnight',
      };
      saveConfig();
      applyConfig();
      closeAllModals();
      spawnConfettiCannons();
      playChimeChord();
      showToast(`✨ Personalized for ${config.name}!`);
    });
  }

  const resetCfgBtn = $('#reset-cfg-btn');
  if (resetCfgBtn) {
    resetCfgBtn.addEventListener('click', () => {
      config = { ...DEFAULT_CONFIG };
      saveConfig();
      applyConfig();
      closeAllModals();
      showToast('Restored default celebration settings');
    });
  }

  /* ------------------------------------------------------------
     Header, Theme, Intro Portal & Global Interactions
     ------------------------------------------------------------ */
  const introPortal = $('#intro-portal');
  const openPortalBtn = $('#open-portal-btn');
  document.body.classList.add('locked');

  function openCelebration() {
    introPortal.classList.add('opening');
    document.body.classList.remove('locked');
    if (!userMutedAudio) {
      audioEnabled = true;
      updateAudioUI();
      ensureAudio();
      if (!melodyPlaying) startMelody();
      playChimeChord();
    }
    spawnConfettiCannons();
    launchFireworkVolley(5);
    releaseBalloonWave(6);
    setTimeout(() => showToast(`🎉 Welcome to ${config.name}'s Celebration!`), 700);
  }

  if (openPortalBtn) openPortalBtn.addEventListener('click', openCelebration);

  const replayIntroBtn = $('#replay-intro-btn');
  if (replayIntroBtn) {
    replayIntroBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      introPortal.classList.remove('opening');
      document.body.classList.add('locked');
    });
  }

  const themeBtn = $('#theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const idx = THEME_LIST.indexOf(config.theme || 'midnight');
      config.theme = THEME_LIST[(idx + 1) % THEME_LIST.length];
      saveConfig();
      applyConfig();
      const names = { midnight: 'Midnight Gold', rose: 'Rose Galaxy', aurora: 'Cyber Aurora' };
      showToast(`🎨 Theme switched to ${names[config.theme]}`);
      burstFirework(window.innerWidth * 0.5, window.innerHeight * 0.3, 42);
    });
  }

  const fireworksBtn = $('#fireworks-btn');
  if (fireworksBtn) fireworksBtn.addEventListener('click', () => launchFireworkVolley(6));

  const footerFireworksBtn = $('#footer-fireworks-btn');
  if (footerFireworksBtn) {
    footerFireworksBtn.addEventListener('click', () => {
      launchFireworkVolley(8);
      spawnConfettiCannons();
      playChimeChord();
    });
  }

  const confettiStormBtn = $('#confetti-storm-btn');
  if (confettiStormBtn) {
    confettiStormBtn.addEventListener('click', () => {
      spawnConfettiCannons();
      playChimeChord();
      showToast('🎊 Confetti storm unleashed!');
    });
  }

  const audioBtn = $('#audio-btn');
  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      audioEnabled = !audioEnabled;
      userMutedAudio = !audioEnabled;
      if (!audioEnabled) stopMelody();
      else ensureAudio();
      updateAudioUI();
      showToast(audioEnabled ? '🔊 Sound effects enabled' : '🔇 Sound muted');
    });
  }

  const melodyBtn = $('#melody-btn');
  if (melodyBtn) {
    melodyBtn.addEventListener('click', () => {
      if (melodyPlaying) {
        userMutedAudio = true;
        stopMelody();
      } else {
        userMutedAudio = false;
        startMelody();
      }
    });
  }

  // Global cursor trail + 3D parallax pointer tracking
  let lastTrailTime = 0;
  document.addEventListener('mousemove', (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;

    const now = performance.now();
    if (now - lastTrailTime > 26 && trails.length < 48) {
      lastTrailTime = now;
      const pal = getPalette();
      trails.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.3 - Math.random() * 0.7,
        size: 1.5 + Math.random() * 2.2,
        color: pal[Math.floor(Math.random() * pal.length)],
        alpha: 0.9,
      });
    }
  });

  // Click anywhere (outside interactive controls) for sparkle bursts!
  document.addEventListener('click', (e) => {
    if (e.target.closest('button, a, input, textarea, select, .modal-dialog, .lightbox-dialog, .balloon, .candle-node, #gift-interactive')) {
      return;
    }
    if (!introPortal.classList.contains('opening')) return;
    burstFirework(e.clientX, e.clientY, 30);
  });

  // Scroll header styling & reveal observer
  const header = $('#site-header');
  window.addEventListener('scroll', () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 36);
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );
  $$('.reveal-up').forEach((el) => revealObserver.observe(el));

  // Gentle ambient balloons every few seconds once unlocked
  setInterval(() => {
    if (introPortal.classList.contains('opening') && Math.random() > 0.35) {
      spawnBalloon();
    }
  }, 4200);

  // Boot
  applyConfig();
  renderWishes();
  initTiltCards();
  initThreeBackground();
  startMelody();
  unlockAndPlayOnFirstGesture();
})();
