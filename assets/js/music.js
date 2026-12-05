/* Background music toggle (also triggered by the envelope tap in envelope.js) */
(function () {
    var btn = document.getElementById('musicBtn');
    var audio = document.getElementById('bgMusic');
    if (!btn || !audio) return;

    function setIcon(name) {
        btn.innerHTML = '<i data-lucide="' + name + '"></i>';
        lucide.createIcons();
    }

    btn.addEventListener('click', async function () {
        try {
            if (audio.paused) {
                await audio.play();
                btn.classList.add('playing');
                btn.setAttribute('aria-label', 'Pause melody');
                setIcon('pause');
            } else {
                audio.pause();
                btn.classList.remove('playing');
                btn.setAttribute('aria-label', 'Play melody');
                setIcon('music-2');
            }
        } catch (err) {
            console.error('Music could not play:', err);
        }
    });

    lucide.createIcons();
})();
