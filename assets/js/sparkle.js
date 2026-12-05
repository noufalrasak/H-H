(function () {
    // No animation for people who asked their device to reduce motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    /* ---------- Canvas that sits on top of the page (never blocks taps) ---------- */
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;' +
                           'z-index:2100;pointer-events:none;';
    document.body.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    /* ---------- Rose gold palette (r,g,b) ---------- */
    var COLORS = [
        '247,201,182',   // light rose gold
        '232,165,152',   // rose gold
        '212,135,122',   // deep rose gold
        '255,227,214',   // pink-white highlight
        '240,209,143'    // soft gold accent
    ];
    var WEIGHTS = [3, 4, 2, 3, 1];   // how often each colour appears

    function pickColor() {
        var total = 0, i;
        for (i = 0; i < WEIGHTS.length; i++) total += WEIGHTS[i];
        var r = Math.random() * total;
        for (i = 0; i < WEIGHTS.length; i++) {
            r -= WEIGHTS[i];
            if (r <= 0) return i;
        }
        return 0;
    }

    /* ---------- Pre-drawn glow and star sprites (fast to draw) ---------- */
    function makeGlow(rgb) {
        var s = 64, c = document.createElement('canvas');
        c.width = c.height = s;
        var g = c.getContext('2d');
        var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.12, 'rgba(' + rgb + ',0.95)');
        grad.addColorStop(0.4, 'rgba(' + rgb + ',0.28)');
        grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, s, s);
        return c;
    }

    function makeStar(rgb) {
        var s = 96, m = 48, c = document.createElement('canvas');
        c.width = c.height = s;
        var g = c.getContext('2d');

        var halo = g.createRadialGradient(m, m, 0, m, m, 28);
        halo.addColorStop(0, 'rgba(' + rgb + ',0.75)');
        halo.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(m, m, 28, 0, Math.PI * 2);
        g.fill();

        var body = g.createRadialGradient(m, m, 0, m, m, m);
        body.addColorStop(0, 'rgba(255,255,255,1)');
        body.addColorStop(0.35, 'rgba(255,240,232,0.95)');
        body.addColorStop(1, 'rgba(' + rgb + ',0.55)');
        g.fillStyle = body;
        g.beginPath();
        g.moveTo(m, 2);
        g.quadraticCurveTo(m + 3, m - 3, s - 2, m);
        g.quadraticCurveTo(m + 3, m + 3, m, s - 2);
        g.quadraticCurveTo(m - 3, m + 3, 2, m);
        g.quadraticCurveTo(m - 3, m - 3, m, 2);
        g.closePath();
        g.fill();
        return c;
    }

    var glows = COLORS.map(makeGlow);
    var stars = COLORS.map(makeStar);

    /* ---------- State ---------- */
    var W = 0, H = 0, dpr = 1;
    var particles = [];
    var flash = null;
    var running = false;
    var rafId = 0;
    var last = 0;
    var clock = 0;
    var lastScroll = window.pageYOffset || 0;

    function rand(a, b) {
        return a + Math.random() * (b - a);
    }

    function fitCanvas() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = canvas.clientWidth || window.innerWidth;
        H = canvas.clientHeight || window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Floating dust that stays on the page
    function makeDust(initial) {
        var star = Math.random() < 0.26;
        return {
            burst: false,
            star: star,
            c: pickColor(),
            x: rand(0, W),
            y: initial ? rand(0, H) : H + rand(10, 60),
            vx: rand(-5, 5),
            vy: -rand(6, 20),
            size: star ? rand(15, 30) : rand(6, 16),
            base: rand(0.6, 1),
            speed: rand(0.9, 2.8),
            phase: rand(0, Math.PI * 2),
            sway: rand(4, 14),
            depth: rand(0.1, 0.55),
            age: 0
        };
    }

    // Glitter thrown out when the envelope opens
    function makeSpark(cx, cy, scale) {
        var star = Math.random() < 0.25;
        var angle = rand(0, Math.PI * 2);
        var power = rand(70, 380) * scale;
        return {
            burst: true,
            star: star,
            c: pickColor(),
            x: cx + rand(-18, 18),
            y: cy + rand(-18, 18),
            vx: Math.cos(angle) * power,
            vy: Math.sin(angle) * power - rand(0, 60) * scale,
            size: star ? rand(12, 26) : rand(4, 12),
            base: rand(0.6, 1),
            speed: rand(3, 7),
            phase: rand(0, Math.PI * 2),
            life: 0,
            max: rand(1.8, 3.4)
        };
    }

    function dustCount() {
        return Math.max(42, Math.min(100, Math.round((W * H) / 8500)));
    }

    function startEffects(withBurst) {
        if (running) return;
        running = true;

        fitCanvas();

        var i, n = dustCount();
        for (i = 0; i < n; i++) {
            particles.push(makeDust(true));
        }

        if (withBurst) {
            var scale = Math.min(W, H) / 500;
            var count = W * H > 600000 ? 150 : 95;
            for (i = 0; i < count; i++) {
                particles.push(makeSpark(W / 2, H / 2, scale));
            }
            flash = { x: W / 2, y: H / 2, t: 0 };
        }

        last = performance.now();
        rafId = requestAnimationFrame(frame);
    }

    /* ---------- Animation loop ---------- */
    function frame(now) {
        rafId = requestAnimationFrame(frame);

        var dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        clock += dt;

        var sy = window.pageYOffset || 0;
        var dy = sy - lastScroll;
        lastScroll = sy;

        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';

        // Soft rose gold light as the envelope opens
        if (flash) {
            flash.t += dt;
            var k = flash.t / 1.2;
            if (k >= 1) {
                flash = null;
            } else {
                var r = Math.min(W, H) * (0.3 + 0.55 * k);
                ctx.globalAlpha = 0.38 * (1 - k) * (1 - k);
                ctx.drawImage(glows[1], flash.x - r, flash.y - r, r * 2, r * 2);
            }
        }

        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            var alpha;

            if (p.burst) {
                p.life += dt;
                if (p.life >= p.max) {
                    particles.splice(i, 1);
                    continue;
                }
                var drag = Math.pow(0.18, dt);
                p.vx *= drag;
                p.vy = p.vy * drag + 70 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;

                var left = 1 - p.life / p.max;
                var tw = 0.5 + 0.5 * Math.sin(clock * p.speed * 3 + p.phase);
                alpha = p.base * Math.pow(left, 1.2) * (0.4 + 0.6 * tw);
            } else {
                p.age += dt;
                p.x += (p.vx + Math.sin(clock * 0.6 + p.phase) * p.sway) * dt;
                p.y += p.vy * dt - dy * p.depth;

                if (p.y < -30 || p.x < -30 || p.x > W + 30 || p.y > H + 80) {
                    particles[i] = makeDust(false);
                    continue;
                }

                var s = 0.5 + 0.5 * Math.sin(clock * p.speed + p.phase);
                alpha = p.base * (0.3 + 0.7 * Math.pow(s, 1.4)) * Math.min(1, p.age / 1.4);
            }

            if (alpha < 0.01) continue;

            var size = p.size * (p.star ? (0.7 + 0.3 * Math.sin(clock * p.speed * 2 + p.phase)) : 1);
            ctx.globalAlpha = Math.min(alpha, 1);
            ctx.drawImage(p.star ? stars[p.c] : glows[p.c], p.x - size, p.y - size, size * 2, size * 2);
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------- Pause when the tab is hidden, fix size when the screen changes ---------- */
    document.addEventListener('visibilitychange', function () {
        if (!running) return;
        if (document.hidden) {
            cancelAnimationFrame(rafId);
        } else {
            last = performance.now();
            lastScroll = window.pageYOffset || 0;
            rafId = requestAnimationFrame(frame);
        }
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (running) fitCanvas();
        }, 150);
    });

    /* ---------- Start when the envelope opens ---------- */
    var screen = document.getElementById('envelopeScreen');

    if (!screen || screen.style.display === 'none') {
        startEffects(false);
    } else {
        var watcher = new MutationObserver(function () {
            if (screen.classList.contains('done')) {
                watcher.disconnect();
                startEffects(true);
            } else if (screen.style.display === 'none') {
                watcher.disconnect();
                startEffects(false);
            }
        });
        watcher.observe(screen, { attributes: true, attributeFilter: ['class', 'style'] });
    }
})();
