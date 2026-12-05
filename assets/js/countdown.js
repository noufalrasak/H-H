(function () {
    var box = document.getElementById('countdown');
    if (!box) return;

    // Nikah ceremony: 09 January 2027, 10:30 AM (India time)
    var target = new Date('2027-01-09T10:30:00+05:30').getTime();

    var grid = box.querySelector('.cd-grid');
    var done = box.querySelector('.cd-done');
    var out = {
        days: box.querySelector('[data-unit="days"]'),
        hours: box.querySelector('[data-unit="hours"]'),
        minutes: box.querySelector('[data-unit="minutes"]'),
        seconds: box.querySelector('[data-unit="seconds"]')
    };

    function pad(n) {
        return n < 10 ? '0' + n : String(n);
    }

    var timer;

    function tick() {
        var left = Math.floor((target - Date.now()) / 1000);

        if (left <= 0) {
            clearInterval(timer);
            grid.hidden = true;
            done.hidden = false;
            return;
        }

        out.days.textContent = pad(Math.floor(left / 86400));
        out.hours.textContent = pad(Math.floor((left % 86400) / 3600));
        out.minutes.textContent = pad(Math.floor((left % 3600) / 60));
        out.seconds.textContent = pad(left % 60);
    }

    tick();
    timer = setInterval(tick, 1000);
})();
