/**
 * AS Studio — Awwwards 3D & Kinetic Engine (v5)
 * Zero dependencies, CSP-safe ('self'), zero opacity:0 traps.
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
     3. Header scroll state, progress hairline & back-to-top
     ============================================================ */
  var nav = document.querySelector('.nav');
  var progressBar = null;
  var toTopBtn = null;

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

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle('scrolled', y > 12);
    if (toTopBtn) toTopBtn.classList.toggle('show', y > 420);
    if (progressBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docH > 0 ? Math.min(Math.max(y / docH, 0), 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ============================================================
     4. Real-Time 3D Hero Stage (<canvas id="hero3d">)
     ============================================================ */
  var canvas = document.getElementById('hero3d');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var stage = canvas.parentElement;
    var w = 400;
    var h = 310;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas() {
      var rect = stage.getBoundingClientRect();
      w = Math.max(260, Math.round(rect.width));
      h = Math.max(240, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    /* Build icosahedron vertices & edges */
    var t = (1 + Math.sqrt(5)) / 2;
    var rawVerts = [
      [-1,  t,  0], [ 1,  t,  0], [-1, -t,  0], [ 1, -t,  0],
      [ 0, -1,  t], [ 0,  1,  t], [ 0, -1, -t], [ 0,  1, -t],
      [ t,  0, -1], [ t,  0,  1], [-t,  0, -1], [-t,  0,  1]
    ];
    var verts = rawVerts.map(function (v) {
      var len = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / len, v[1] / len, v[2] / len];
    });
    var edges = [
      [0,11],[0,5],[0,1],[0,7],[0,10],
      [1,5],[5,11],[11,10],[10,7],[7,1],
      [3,9],[3,4],[3,2],[3,6],[3,8],
      [4,9],[9,8],[8,6],[6,2],[2,4],
      [1,9],[5,4],[11,2],[10,6],[7,8],
      [9,5],[4,11],[2,10],[6,7],[8,1]
    ];

    /* Orbital package satellites */
    var satellites = [
      { angle: 0.4,  radius: 1.52, tiltX: 0.45, label: 'STARTER $95',  color: '#60a5fa' },
      { angle: 2.5,  radius: 1.62, tiltX: -0.5, label: 'GROWTH $275',  color: '#c6934b' },
      { angle: 4.6,  radius: 1.56, tiltX: 0.25, label: 'SIGNATURE $600', color: '#a78bfa' }
    ];

    var rotX = 0.35;
    var rotY = 0.6;
    var targetVelX = 0.0025;
    var targetVelY = 0.0055;
    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    stage.addEventListener('pointerdown', function (e) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    stage.addEventListener('pointermove', function (e) {
      if (dragging) {
        var dx = e.clientX - lastX;
        var dy = e.clientY - lastY;
        rotY += dx * 0.008;
        rotX += dy * 0.008;
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (finePointer) {
        var rect = stage.getBoundingClientRect();
        var nx = (e.clientX - rect.left) / rect.width - 0.5;
        var ny = (e.clientY - rect.top) / rect.height - 0.5;
        targetVelY = 0.004 + nx * 0.014;
        targetVelX = 0.001 + ny * 0.01;
      }
    });

    function project(x, y, z, scale) {
      var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      var cosY = Math.cos(rotY), sinY = Math.sin(rotY);

      var y1 = y * cosX - z * sinX;
      var z1 = y * sinX + z * cosX;
      var x2 = x * cosY + z1 * sinY;
      var z2 = -x * sinY + z1 * cosY;

      var fov = 4.2;
      var factor = fov / (fov - z2);
      return {
        x: w * 0.5 + x2 * scale * factor,
        y: h * 0.48 + y1 * scale * factor,
        z: z2,
        scale: factor
      };
    }

    function drawFrame() {
      ctx.clearRect(0, 0, w, h);
      var radius = Math.min(w, h) * 0.25;

      /* Subtle core ambient glow */
      var glow = ctx.createRadialGradient(w * 0.5, h * 0.48, 4, w * 0.5, h * 0.48, radius * 1.9);
      glow.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
      glow.addColorStop(0.5, 'rgba(198, 147, 75, 0.08)');
      glow.addColorStop(1, 'rgba(8, 10, 16, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      var projected = verts.map(function (v) {
        return project(v[0], v[1], v[2], radius);
      });

      /* Draw geodesic edges depth-sorted */
      edges.forEach(function (edge) {
        var a = projected[edge[0]];
        var b = projected[edge[1]];
        var depth = (a.z + b.z) * 0.5;
        var alpha = Math.max(0.14, Math.min(0.82, 0.42 + depth * 0.35));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = depth > 0.15
          ? 'rgba(198, 147, 75, ' + alpha.toFixed(2) + ')'
          : 'rgba(96, 165, 250, ' + (alpha * 0.75).toFixed(2) + ')';
        ctx.lineWidth = depth > 0.1 ? 1.5 : 1;
        ctx.stroke();
      });

      /* Draw vertices */
      projected.forEach(function (p) {
        var r = Math.max(1.8, 3 * p.scale);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = p.z > 0.1 ? '#f5d08a' : '#60a5fa';
        ctx.fill();
      });

      /* Draw orbital ring & package satellites */
      ctx.beginPath();
      for (var i = 0; i <= 64; i++) {
        var a = (i / 64) * Math.PI * 2;
        var rx = Math.cos(a) * 1.55;
        var ry = Math.sin(a) * 0.42;
        var rz = Math.sin(a) * 1.55;
        var pt = project(rx, ry, rz, radius);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      satellites.forEach(function (sat) {
        if (!reduceMotion && !dragging) sat.angle += 0.004;
        var sx = Math.cos(sat.angle) * sat.radius;
        var sy = Math.sin(sat.angle) * sat.tiltX;
        var sz = Math.sin(sat.angle) * sat.radius;
        var sp = project(sx, sy, sz, radius);

        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.5 * sp.scale, 0, Math.PI * 2);
        ctx.fillStyle = sat.color;
        ctx.fill();

        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = sp.z > -0.2 ? 'rgba(255,255,255,0.92)' : 'rgba(148,163,184,0.6)';
        ctx.textAlign = 'center';
        ctx.fillText(sat.label, sp.x, sp.y - 10);
      });

      if (!reduceMotion && !dragging) {
        rotX += targetVelX;
        rotY += targetVelY;
      }
      if (!reduceMotion) requestAnimationFrame(drawFrame);
    }

    drawFrame();
  }

  /* ============================================================
     5. 3D Perspective Tilt + Specular Spotlight ([data-tilt])
     ============================================================ */
  if (finePointer && !reduceMotion) {
    var tiltCards = document.querySelectorAll('[data-tilt]');
    tiltCards.forEach(function (card) {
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

    /* Magnetic Buttons */
    var magBtns = document.querySelectorAll('[data-magnetic]');
    magBtns.forEach(function (btn) {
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

    /* Precision Cursor Halo */
    var halo = document.createElement('div');
    halo.className = 'cursor-halo';
    halo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(halo);

    var hx = -100, hy = -100, tx = -100, ty = -100;
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX - 17;
      ty = e.clientY - 17;
      halo.classList.add('is-visible');
      var overInteractive = !!e.target.closest('a, button, summary, [data-tilt]');
      halo.classList.toggle('is-hover', overInteractive);
    });
    document.addEventListener('pointerleave', function () {
      halo.classList.remove('is-visible');
    });

    function tickHalo() {
      hx += (tx - hx) * 0.18;
      hy += (ty - hy) * 0.18;
      halo.style.transform = 'translate3d(' + hx.toFixed(1) + 'px, ' + hy.toFixed(1) + 'px, 0)';
      requestAnimationFrame(tickHalo);
    }
    requestAnimationFrame(tickHalo);
  }

  /* ============================================================
     6. Interactive Showcase Tabs (Concept Demos)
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

  /* ============================================================
     7. Interactive Domain Switcher
     ============================================================ */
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
     8. Server config -> render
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
     9. Contact form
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
