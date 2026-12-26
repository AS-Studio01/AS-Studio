/**
 * AS Studio — Igloo-Inspired Awwwards 3D & Kinetic Engine (v7)
 * Full-bleed scroll-driven WebGL world, text-scramble, HUD telemetry,
 * optional Web Audio synth, 3D card tilt, and magnetic buttons.
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ============================================================
     1. Mobile menu
     ============================================================ */
  var menuBtn = document.getElementById('menuBtn');
  var navLinks = document.getElementById('navLinks');

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
  }

  /* ============================================================
     2. Footer year
     ============================================================ */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ============================================================
     3. Header scroll state, progress hairline, HUD & back-to-top
     ============================================================ */
  var nav = document.querySelector('.nav');
  var hudChapter = document.getElementById('hudChapter');
  var hudPct = document.getElementById('hudPct');
  var progressBar = null;
  var toTopBtn = null;
  var scrollRatio = 0;

  if (!reduceMotion && document.body) {
    progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBar);
  }

  if (document.body) {
    toTopBtn = document.createElement('button');
    toTopBtn.type = 'button';
    toTopBtn.className = 'to-top';
    toTopBtn.setAttribute('aria-label', 'Back to top');
    toTopBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    toTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(toTopBtn);
  }

  var chapters = [
    { id: 'company',      label: '02 // APPROACH' },
    { id: 'work',         label: '03 // SHOWCASE' },
    { id: 'services',     label: '04 // SERVICES' },
    { id: 'applications', label: '05 // ECOSYSTEMS' },
    { id: 'packages',     label: '06 // PACKAGES' },
    { id: 'process',      label: '07 // WORKFLOW' },
    { id: 'contact',      label: '08 // BRIEF' }
  ];

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle('scrolled', y > 12);
    if (toTopBtn) toTopBtn.classList.toggle('show', y > 420);

    var docH = document.documentElement.scrollHeight - window.innerHeight;
    scrollRatio = docH > 0 ? Math.min(Math.max(y / docH, 0), 1) : 0;

    if (progressBar) {
      progressBar.style.transform = 'scaleX(' + scrollRatio.toFixed(4) + ')';
    }
    if (hudPct) {
      hudPct.textContent = String(Math.round(scrollRatio * 100)).padStart(2, '0') + '%';
    }
    if (hudChapter) {
      var activeLabel = '01 // HERO';
      var mid = y + window.innerHeight * 0.4;
      for (var i = 0; i < chapters.length; i++) {
        var el = document.getElementById(chapters[i].id);
        if (el && el.offsetTop <= mid) activeLabel = chapters[i].label;
      }
      hudChapter.textContent = activeLabel;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ============================================================
     4. Full-Bleed Scroll-Driven WebGL 3D World (<canvas id="webgl-bg">)
        Crystalline Faceted Torus-Knot + 320-Particle Vortex
     ============================================================ */
  var bgCanvas = document.getElementById('webgl-bg');
  if (bgCanvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var gl = bgCanvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' })
          || bgCanvas.getContext('experimental-webgl', { alpha: true, antialias: true });

    var ptrX = 0, ptrY = 0;
    var camX = 0, camY = 0;
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        ptrX = (e.clientX / window.innerWidth - 0.5) * 2;
        ptrY = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    if (gl) {
      var vsSrc =
        'attribute vec3 aPos;' +
        'attribute vec3 aNorm;' +
        'uniform mat4 uMVP;' +
        'uniform mat4 uModel;' +
        'varying vec3 vNorm;' +
        'varying vec3 vWorld;' +
        'void main(){' +
        '  vec4 wPos = uModel * vec4(aPos, 1.0);' +
        '  vWorld = wPos.xyz;' +
        '  vNorm = normalize(mat3(uModel) * aNorm);' +
        '  gl_Position = uMVP * vec4(aPos, 1.0);' +
        '}';

      var fsSrc =
        'precision mediump float;' +
        'varying vec3 vNorm;' +
        'varying vec3 vWorld;' +
        'uniform float uTime;' +
        'uniform float uScroll;' +
        'void main(){' +
        '  vec3 N = normalize(vNorm);' +
        '  vec3 V = normalize(vec3(0.0, 0.0, 4.8) - vWorld);' +
        '  vec3 L1 = normalize(vec3(2.2, 2.5, 3.0));' +
        '  vec3 L2 = normalize(vec3(-2.6, -1.8, 2.2));' +
        '  float diff1 = max(dot(N, L1), 0.0);' +
        '  float diff2 = max(dot(N, L2), 0.0);' +
        '  vec3 H1 = normalize(L1 + V);' +
        '  vec3 H2 = normalize(L2 + V);' +
        '  float spec1 = pow(max(dot(N, H1), 0.0), 42.0);' +
        '  float spec2 = pow(max(dot(N, H2), 0.0), 26.0);' +
        '  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);' +
        '  vec3 base = vec3(0.05, 0.08, 0.15);' +
        '  vec3 ice = vec3(0.22, 0.74, 0.97);' +
        '  vec3 cobalt = vec3(0.18, 0.42, 0.98);' +
        '  vec3 gold = vec3(0.84, 0.62, 0.30);' +
        '  vec3 col = base + mix(cobalt, ice, 0.45) * diff1 * 0.65 + gold * diff2 * 0.48;' +
        '  col += vec3(0.95, 0.98, 1.0) * spec1 * 0.85;' +
        '  col += gold * spec2 * 0.65;' +
        '  col += mix(ice, gold, 0.35 + 0.35 * sin(uTime * 0.7 + uScroll * 4.0)) * fresnel * 0.95;' +
        '  gl_FragColor = vec4(col, 0.92);' +
        '}';

      var pVsSrc =
        'attribute vec3 aPos;' +
        'uniform mat4 uMVP;' +
        'uniform float uSize;' +
        'void main(){' +
        '  gl_Position = uMVP * vec4(aPos, 1.0);' +
        '  gl_PointSize = uSize;' +
        '}';
      var pFsSrc =
        'precision mediump float;' +
        'void main(){' +
        '  vec2 c = gl_PointCoord - vec2(0.5);' +
        '  if(dot(c, c) > 0.25) discard;' +
        '  gl_FragColor = vec4(0.58, 0.82, 0.98, 0.65);' +
        '}';

      function compile(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      }
      function link(vs, fs) {
        var p = gl.createProgram();
        gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
        gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(p);
        return p;
      }

      var prog = link(vsSrc, fsSrc);
      var pProg = link(pVsSrc, pFsSrc);

      /* Crystalline Torus Knot (p=3, q=4) */
      var segU = 140, segV = 12, R = 1.05, rTube = 0.22;
      var positions = [], normals = [], indices = [];

      function knot(u) {
        var p = 3, q = 4;
        var cq = Math.cos(q * u), sq = Math.sin(q * u);
        var cp = Math.cos(p * u), sp = Math.sin(p * u);
        var r = R + 0.32 * cq;
        return [r * cp, r * sp, 0.38 * sq];
      }

      for (var i = 0; i <= segU; i++) {
        var u = (i / segU) * Math.PI * 2;
        var p0 = knot(u);
        var p1 = knot(u + 0.005);
        var tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
        var tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl; ty /= tl; tz /= tl;
        var nx = -ty, ny = tx, nz = 0;
        var nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl;
        var bx = ty * nz - tz * ny;
        var by = tz * nx - tx * nz;
        var bz = tx * ny - ty * nx;

        for (var j = 0; j <= segV; j++) {
          var v = (j / segV) * Math.PI * 2;
          var cv = Math.cos(v), sv = Math.sin(v);
          var vx = nx * cv + bx * sv;
          var vy = ny * cv + by * sv;
          var vz = nz * cv + bz * sv;
          positions.push(p0[0] + rTube * vx, p0[1] + rTube * vy, p0[2] + rTube * vz);
          normals.push(vx, vy, vz);
        }
      }

      for (var i = 0; i < segU; i++) {
        for (var j = 0; j < segV; j++) {
          var a = i * (segV + 1) + j;
          var b = (i + 1) * (segV + 1) + j;
          var c = (i + 1) * (segV + 1) + (j + 1);
          var d = i * (segV + 1) + (j + 1);
          indices.push(a, b, d, b, c, d);
        }
      }

      /* 320-Particle Atmospheric Vortex */
      var pCount = 320;
      var partVerts = [];
      for (var k = 0; k < pCount; k++) {
        var phi = Math.acos(2 * Math.random() - 1);
        var theta = Math.random() * Math.PI * 2;
        var rad = 1.8 + Math.random() * 2.6;
        partVerts.push(
          rad * Math.sin(phi) * Math.cos(theta),
          rad * Math.sin(phi) * Math.sin(theta),
          rad * Math.cos(phi)
        );
      }

      var posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

      var normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);

      var idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

      var partBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(partVerts), gl.STATIC_DRAW);

      function matMul(a, b) {
        var out = new Float32Array(16);
        for (var c = 0; c < 4; c++) {
          for (var r = 0; r < 4; r++) {
            out[c * 4 + r] =
              a[0 * 4 + r] * b[c * 4 + 0] +
              a[1 * 4 + r] * b[c * 4 + 1] +
              a[2 * 4 + r] * b[c * 4 + 2] +
              a[3 * 4 + r] * b[c * 4 + 3];
          }
        }
        return out;
      }

      function resizeBG() {
        var cw = Math.max(320, Math.round(window.innerWidth * dpr));
        var ch = Math.max(320, Math.round(window.innerHeight * dpr));
        if (bgCanvas.width !== cw || bgCanvas.height !== ch) {
          bgCanvas.width = cw;
          bgCanvas.height = ch;
        }
        gl.viewport(0, 0, bgCanvas.width, bgCanvas.height);
      }
      resizeBG();
      window.addEventListener('resize', resizeBG);

      var t0 = performance.now();
      function renderBG(now) {
        var tSec = (now - t0) * 0.001;
        camX += (ptrX * 0.35 - camX) * 0.05;
        camY += (-ptrY * 0.25 - camY) * 0.05;

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        var aspect = bgCanvas.width / Math.max(1, bgCanvas.height);
        var f = 1 / Math.tan(Math.PI / 6.5);
        var near = 0.1, far = 30;
        var proj = new Float32Array([
          f / aspect, 0, 0, 0,
          0, f, 0, 0,
          0, 0, (far + near) / (near - far), -1,
          0, 0, (2 * far * near) / (near - far), 0
        ]);

        /* Scroll drives 3D rotation, depth zoom, and lateral sweep */
        var rx = 0.4 + tSec * 0.16 + scrollRatio * 3.4;
        var ry = 0.6 + tSec * 0.22 + scrollRatio * 5.2;
        var cx = Math.cos(rx), sx = Math.sin(rx);
        var cy = Math.cos(ry), sy = Math.sin(ry);
        var shiftX = (aspect > 1 ? 0.85 : 0.0) * (1 - scrollRatio * 1.4);
        var camZ = -4.2 - Math.sin(scrollRatio * Math.PI) * 0.9;

        var model = new Float32Array([
          cy, sx * sy, -cx * sy, 0,
          0, cx, sx, 0,
          sy, -sx * cy, cx * cy, 0,
          shiftX, 0, 0, 1
        ]);
        var view = new Float32Array([
          1, 0, 0, 0,
          0, 1, 0, 0,
          0, 0, 1, 0,
          -camX, -camY, camZ, 1
        ]);
        var mvp = matMul(proj, matMul(view, model));

        gl.useProgram(prog);
        var aPos = gl.getAttribLocation(prog, 'aPos');
        var aNorm = gl.getAttribLocation(prog, 'aNorm');
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
        gl.enableVertexAttribArray(aNorm);
        gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uMVP'), false, mvp);
        gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uModel'), false, model);
        gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), tSec);
        gl.uniform1f(gl.getUniformLocation(prog, 'uScroll'), scrollRatio);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

        /* Particle Vortex */
        gl.useProgram(pProg);
        var pPos = gl.getAttribLocation(pProg, 'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
        gl.enableVertexAttribArray(pPos);
        gl.vertexAttribPointer(pPos, 3, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(pProg, 'uMVP'), false, mvp);
        gl.uniform1f(gl.getUniformLocation(pProg, 'uSize'), 2.4 * dpr);
        gl.drawArrays(gl.POINTS, 0, pCount);

        if (!reduceMotion) requestAnimationFrame(renderBG);
      }
      requestAnimationFrame(renderBG);
    }
  }

  /* ============================================================
     5. Igloo-Style Text Scramble ([data-scramble])
     ============================================================ */
  if (!reduceMotion) {
    var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-';
    var scrambleEls = document.querySelectorAll('[data-scramble]');

    function runScramble(el) {
      var orig = el.getAttribute('data-orig') || el.textContent;
      el.setAttribute('data-orig', orig);
      if (el._scrTimer) clearInterval(el._scrTimer);
      var iter = 0;
      el._scrTimer = setInterval(function () {
        var out = '';
        for (var i = 0; i < orig.length; i++) {
          if (orig[i] === ' ' || i < iter) out += orig[i];
          else out += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
        el.textContent = out;
        iter += 0.65;
        if (iter >= orig.length) {
          clearInterval(el._scrTimer);
          el.textContent = orig;
        }
      }, 28);
    }

    scrambleEls.forEach(function (el) {
      el.addEventListener('pointerenter', function () { runScramble(el); });
    });
  }

  /* ============================================================
     6. Optional Ambient Web Audio Synth Toggle (#audioBtn)
     ============================================================ */
  var audioBtn = document.getElementById('audioBtn');
  if (audioBtn && (window.AudioContext || window.webkitAudioContext)) {
    var actx = null;
    var masterGain = null;
    var isPlaying = false;

    audioBtn.addEventListener('click', function () {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        actx = new AC();
        masterGain = actx.createGain();
        masterGain.gain.value = 0.0001;
        masterGain.connect(actx.destination);

        [110, 164.81, 220, 329.63].forEach(function (freq) {
          var osc = actx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          var g = actx.createGain();
          g.gain.value = 0.025;
          osc.connect(g);
          g.connect(masterGain);
          osc.start();
        });
      }
      if (actx.state === 'suspended') actx.resume();
      isPlaying = !isPlaying;
      masterGain.gain.setTargetAtTime(isPlaying ? 0.35 : 0.0001, actx.currentTime, 0.25);
      audioBtn.setAttribute('aria-pressed', String(isPlaying));
      audioBtn.textContent = isPlaying ? 'SOUND: ON' : 'SOUND: OFF';
    });
  }

  /* ============================================================
     7. 3D Perspective Tilt + Magnetic Buttons + Cursor Halo
     ============================================================ */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var px = (x / rect.width) - 0.5;
        var py = (y / rect.height) - 0.5;
        card.style.setProperty('--mx', x.toFixed(1) + 'px');
        card.style.setProperty('--my', y.toFixed(1) + 'px');
        card.style.transform =
          'perspective(1100px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-3px)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });

    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var rect = btn.getBoundingClientRect();
        var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
        btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = '';
      });
    });

    var halo = document.createElement('div');
    halo.className = 'cursor-halo';
    halo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(halo);

    var hx = -100, hy = -100, tx = -100, ty = -100;
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX - 17;
      ty = e.clientY - 17;
      halo.classList.add('is-visible');
      halo.classList.toggle('is-hover', !!e.target.closest('a, button, summary, [data-tilt]'));
    });
    document.addEventListener('pointerleave', function () { halo.classList.remove('is-visible'); });

    function tickHalo() {
      hx += (tx - hx) * 0.18;
      hy += (ty - hy) * 0.18;
      halo.style.transform = 'translate3d(' + hx.toFixed(1) + 'px, ' + hy.toFixed(1) + 'px, 0)';
      requestAnimationFrame(tickHalo);
    }
    requestAnimationFrame(tickHalo);
  }

  /* ============================================================
     8. Interactive Showcase & Domain Tabs
     ============================================================ */
  var showcaseTabs = document.querySelectorAll('[data-showcase-tab]');
  var showcasePanels = document.querySelectorAll('[data-showcase-panel]');
  if (showcaseTabs.length && showcasePanels.length) {
    showcaseTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-showcase-tab');
        showcaseTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        showcasePanels.forEach(function (p) {
          p.hidden = p.getAttribute('data-showcase-panel') !== target;
        });
      });
    });
  }

  var domainTabs = document.querySelectorAll('[data-domain-tab]');
  var domainPanels = document.querySelectorAll('[data-domain-panel]');
  if (domainTabs.length && domainPanels.length) {
    domainTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-domain-tab');
        domainTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        domainPanels.forEach(function (p) {
          p.hidden = p.getAttribute('data-domain-panel') !== target;
        });
      });
    });
  }

  /* ============================================================
     9. Server config -> render
     ============================================================ */
  function setText(sel, value) {
    if (!value) return;
    var nodes = document.querySelectorAll(sel);
    Array.prototype.forEach.call(nodes, function (n) { n.textContent = value; });
  }

  function applyConfig(cfg) {
    if (!cfg) return;

    if (cfg.pricing) {
      ['starter', 'growth', 'signature'].forEach(function (name) {
        if (cfg.pricing[name]) {
          setText('[data-price="' + name + '"]', '$' + cfg.pricing[name]);
          setText('[data-price-tag="' + name + '"]', '$' + cfg.pricing[name]);
        }
      });
    }

    if (cfg.studio) {
      var pills = document.querySelectorAll('[data-status-pill]');
      Array.prototype.forEach.call(pills, function (p) {
        p.setAttribute('data-status', cfg.studio.status);
        var label = p.querySelector('span');
        if (label && cfg.studio.statusLabel) label.textContent = cfg.studio.statusLabel;
      });
    }

    var mp = cfg.marketplace || {};
    var links = cfg.links || {};

    Array.prototype.forEach.call(document.querySelectorAll('[data-market="fiverr"]'), function (b) {
      if (mp.fiverr && links.fiverr) {
        b.hidden = false;
        if (b.tagName === 'A') b.href = links.fiverr;
      } else {
        b.hidden = true;
      }
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-market="upwork"]'), function (b) {
      if (mp.upwork && links.upwork) {
        b.hidden = false;
        if (b.tagName === 'A') b.href = links.upwork;
      } else {
        b.hidden = true;
      }
    });

    if (cfg.announcement) {
      var bar = document.getElementById('announce');
      if (bar) {
        bar.textContent = cfg.announcement;
        bar.classList.add('on');
      }
    }
  }

  fetch('/api/public/config', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(applyConfig)
    .catch(function () { /* keep server-rendered defaults */ });

  /* ============================================================
     10. Contact form
     ============================================================ */
  var form = document.getElementById('inquiryForm');
  if (form) {
    var statusBox = document.getElementById('formStatus');
    var submitBtn = form.querySelector('button[type="submit"]');

    try {
      var params = new URLSearchParams(window.location.search);
      var pkgParam = params.get('package');
      if (pkgParam && form.budget) form.budget.value = pkgParam;
    } catch (_) {}

    function fieldError(name, message) {
      var input = form.querySelector('[name="' + name + '"]');
      var slot = form.querySelector('[data-error="' + name + '"]');
      if (input) {
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
      if (slot) slot.textContent = message || '';
    }

    function clearErrors() {
      ['clientName', 'businessName', 'contactChannel', 'contactValue', 'scopeSummary']
        .forEach(function (n) { fieldError(n, ''); });
    }

    function showStatus(kind, message) {
      if (!statusBox) return;
      statusBox.className = 'form-status show ' + kind;
      statusBox.textContent = message;
      statusBox.setAttribute('role', kind === 'bad' ? 'alert' : 'status');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors();

      var data = {
        clientName:     form.clientName.value.trim(),
        businessName:   form.businessName.value.trim(),
        contactChannel: form.contactChannel.value,
        contactValue:   form.contactValue.value.trim(),
        budget:         form.budget ? form.budget.value : '',
        scopeSummary:   form.scopeSummary.value.trim(),
        website:        form.website ? form.website.value : ''
      };

      var invalid = false;
      if (data.clientName.length < 2) {
        fieldError('clientName', 'Please enter your name.');
        invalid = true;
      }
      if (data.businessName.length < 2) {
        fieldError('businessName', 'Please enter your business name.');
        invalid = true;
      }
      if (!data.contactChannel) {
        fieldError('contactChannel', 'Choose how we should reply.');
        invalid = true;
      }
      if (data.contactValue.length < 3) {
        fieldError('contactValue', 'Please add your contact detail.');
        invalid = true;
      }
      if (data.scopeSummary.length < 15) {
        fieldError('scopeSummary', 'Tell us a little more — at least a sentence.');
        invalid = true;
      }

      if (invalid) {
        showStatus('bad', 'Please check the highlighted fields.');
        var firstBad = form.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
      showStatus('ok', 'Sending your brief…');

      fetch('/api/public/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (res) {
          return res.json().then(function (body) {
            return { status: res.status, body: body };
          });
        })
        .then(function (out) {
          if (out.status === 200) {
            form.reset();
            showStatus('ok', out.body.message || 'Thank you — your brief has reached us.');
          } else if (out.status === 422 && out.body.fields) {
            Object.keys(out.body.fields).forEach(function (k) {
              fieldError(k, out.body.fields[k]);
            });
            showStatus('bad', out.body.error || 'Please check the highlighted fields.');
          } else {
            showStatus('bad', out.body.error || 'Something went wrong. Please email us directly.');
          }
        })
        .catch(function () {
          showStatus('bad', 'Network error. Please email asbusinessofficial01@gmail.com instead.');
        })
        .then(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send project brief';
        });
    });

    form.addEventListener('input', function (e) {
      var name = e.target.name;
      if (name) fieldError(name, '');
    });
  }
})();
