(function () {
    var screen = document.getElementById('envelopeScreen');
    var envelope = document.getElementById('envelopeBtn');
    var audio = document.getElementById('bgMusic');
    var musicBtn = document.getElementById('musicBtn');

    if (!screen || !envelope) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var shown = false;
    var root = document.documentElement;

    // Keep the page still while the envelope is showing
    document.body.classList.add('env-lock');
    window.scrollTo(0, 0);

    // Show the invitation without the envelope (used if something fails to load)
    function skip() {
        if (shown) return;
        shown = true;
        screen.style.display = 'none';
        document.body.classList.remove('env-lock');
        root.classList.add('go');
    }

    // The sharp envelope is ready: let it be tapped, and let the other pictures start loading
    function ready() {
        if (shown) return;
        screen.classList.add('ready');
        root.classList.add('go');
    }

    var img = new Image();

    img.onload = function () {
        var decoded = img.decode ? img.decode().catch(function () {}) : Promise.resolve();

        // Wait for the card's script font only briefly; the card appears about a second after the tap
        var font = (document.fonts && document.fonts.load)
            ? document.fonts.load('1em "Great Vibes"').catch(function () {})
            : Promise.resolve();
        var wait = new Promise(function (resolve) { setTimeout(resolve, 400); });

        decoded.then(function () {
            return Promise.race([font, wait]);
        }).then(ready);
    };

    img.onerror = skip;
    img.src = 'assets/images/envelope.jpg';

    // Safety: if the picture takes too long, go straight to the invitation
    setTimeout(function () {
        if (!screen.classList.contains('ready')) skip();
    }, 8000);

    envelope.addEventListener('click', function () {
        if (envelope.classList.contains('open')) return;

        var k = reduce ? 0.1 : 1;

        // 1. Flap lifts and the card slides out
        envelope.classList.add('open');

        // Start the music on this tap (browsers allow it after a tap)
        if (audio && musicBtn && audio.paused) {
            musicBtn.click();
        }

        // 2. Camera pushes into the card
        setTimeout(function () {
            envelope.classList.add('zoom');
        }, 1900 * k);

        // 3. Fade into the invitation
        setTimeout(function () {
            screen.classList.add('done');
            document.body.classList.remove('env-lock');
        }, 2700 * k);

        // 4. Remove the envelope screen
        setTimeout(function () {
            shown = true;
            screen.style.display = 'none';
        }, 3800 * k);
    });
})();
