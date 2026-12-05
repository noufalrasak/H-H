(function () {
    var btn = document.querySelector('.heart-btn');
    if (!btn) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Layer that holds the flying hearts (never blocks taps)
    var layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;' +
                          'z-index:2200;pointer-events:none;overflow:hidden;';
    document.body.appendChild(layer);

    var COLORS = ['#d6336c', '#ff6b9d', '#c9184a', '#e8a598', '#f7c9b6', '#f0d18f', '#ffd6e0'];
    var HEART = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">' +
                '<path fill="currentColor" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06' +
                'a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';

    var MAX_HEARTS = 140;     // never more than this on screen at once
    var live = 0;
    var likedTimer;

    function rand(a, b) {
        return a + Math.random() * (b - a);
    }

    function launch(x, y, scale) {
        var el = document.createElement('span');
        var size = rand(16, 38) * scale;

        el.innerHTML = HEART;
        el.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;' +
                           'width:' + size + 'px;height:' + size + 'px;' +
                           'color:' + COLORS[Math.floor(Math.random() * COLORS.length)] + ';' +
                           'opacity:0;will-change:transform,opacity;';
        layer.appendChild(el);
        live++;

        function remove() {
            if (el.parentNode) el.parentNode.removeChild(el);
            live--;
        }

        if (!el.animate) {
            remove();
            return;
        }

        var dx = rand(-130, 130) * scale;
        var dy = -rand(150, 380) * scale;
        var spin = rand(-55, 55);
        var end = rand(0.6, 1.1);
        var base = 'translate(-50%,-50%) ';

        var timing = {
            duration: rand(1800, 3000),
            delay: rand(0, 260),
            fill: 'both'
        };

        // Movement: quick start, slow float (eased)
        el.animate(
            reduce ? [
                { transform: base + 'scale(0.6)' },
                { transform: base + 'scale(1)' }
            ] : [
                { transform: base + 'translate(0,0) scale(0.2) rotate(0deg)' },
                { transform: base + 'translate(' + dx * 0.45 + 'px,' + dy * 0.4 + 'px) scale(1) rotate(' + spin * 0.5 + 'deg)', offset: 0.3 },
                { transform: base + 'translate(' + dx + 'px,' + dy + 'px) scale(' + end + ') rotate(' + spin + 'deg)' }
            ],
            { duration: timing.duration, delay: timing.delay, fill: 'both', easing: 'cubic-bezier(0.25, 0.6, 0.35, 1)' }
        );

        // Fade: appear fast, stay visible, then melt away (kept linear so the timing is predictable)
        var fade = el.animate(
            [
                { opacity: 0 },
                { opacity: 1, offset: 0.1 },
                { opacity: 1, offset: 0.55 },
                { opacity: 0 }
            ],
            { duration: timing.duration, delay: timing.delay, fill: 'both', easing: 'linear' }
        );

        fade.onfinish = remove;
        fade.oncancel = remove;
    }

    btn.addEventListener('click', function () {
        var box = btn.getBoundingClientRect();
        var x = box.left + box.width / 2;
        var y = box.top + box.height / 2;
        var scale = Math.min(Math.max(window.innerWidth, 320), 700) / 420;

        var count = reduce ? 6 : 24;
        if (live + count > MAX_HEARTS) count = MAX_HEARTS - live;

        for (var i = 0; i < count; i++) {
            launch(x, y, scale);
        }

        // The small heart fills in for a moment
        btn.classList.add('liked');
        clearTimeout(likedTimer);
        likedTimer = setTimeout(function () {
            btn.classList.remove('liked');
        }, 700);

        if (!reduce && btn.firstElementChild && btn.firstElementChild.animate) {
            btn.firstElementChild.animate(
                [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }],
                { duration: 340, easing: 'ease-out' }
            );
        }

        // Tiny buzz on phones that support it
        if (navigator.vibrate) navigator.vibrate(12);
    });
})();
