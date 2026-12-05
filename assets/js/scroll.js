(function () {
    /* ---------- 0. Always start at the top on refresh ---------- */
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    // Keep anchor links like /#rsvp working
    if (!location.hash) {
        window.scrollTo(0, 0);
    }

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- 1. Reveal on scroll ---------- */
    // Everything marked .reveal in the HTML, plus the invitation text and the RSVP block
    var items = document.querySelectorAll('.reveal, .invite > *, .rsvp-copy, .rsvp form');

    if (!reduce && 'IntersectionObserver' in window) {
        Array.prototype.forEach.call(items, function (el) {
            el.classList.add('reveal');
        });

        var io = new IntersectionObserver(function (entries) {
            var n = 0;

            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;

                var el = entry.target;
                var delay = Math.min(n * 0.12, 0.5);
                n++;

                el.style.transitionDelay = delay + 's';
                el.classList.add('in');
                io.unobserve(el);

                // After it has appeared, hand control back to the normal styles
                // so hover effects keep working
                setTimeout(function () {
                    el.classList.remove('reveal', 'in');
                    el.style.transitionDelay = '';
                }, (delay + 1.1) * 1000);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

        Array.prototype.forEach.call(items, function (el) {
            io.observe(el);
        });
    }

    /* ---------- 2. Scroll cue and progress bar ---------- */
    var cue = document.querySelector('.scroll-cue');
    var bar = document.querySelector('.scroll-progress');
    var ticking = false;

    function onScroll() {
        var y = window.pageYOffset || document.documentElement.scrollTop;

        if (cue) {
            cue.classList.toggle('hide', y > 60);
        }

        if (bar) {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.setProperty('--p', max > 0 ? Math.min(y / max, 1) : 0);
        }

        ticking = false;
    }

    window.addEventListener('scroll', function () {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(onScroll);
        }
    }, { passive: true });

    onScroll();
})();
