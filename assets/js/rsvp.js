(function () {
    var sb = supabase.createClient(
        'https://sgeuhwabvytbgylnyysz.supabase.co',
        'sb_publishable_7RX2PZvpnmI8zAwIPrKTlQ_Yad2Nwtu'
    );

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('rsvpSaved')); } catch (e) {}

    function remember(obj) {
        try { localStorage.setItem('rsvpSaved', JSON.stringify(obj)); } catch (e) {}
    }

    function forget() {
        saved = null;
        try { localStorage.removeItem('rsvpSaved'); } catch (e) {}
    }

    // Works on older phones and non-HTTPS pages too
    function newToken() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            var r;
            if (window.crypto && crypto.getRandomValues) {
                r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
            } else {
                r = Math.floor(Math.random() * 16);
            }
            return (c === 'x' ? r : (r & 3) | 8).toString(16);
        });
    }

    var form = document.getElementById('rsvpForm');
    if (!form) return;

    var fields = document.getElementById('rsvpFields');
    var success = document.getElementById('rsvpSuccess');
    var errorBox = document.getElementById('rsvpError');
    var submitBtn = document.getElementById('rsvpSubmit');
    var label = submitBtn.querySelector('.btn-label');

    var nameEl = document.getElementById('rsvpName');
    var addressEl = document.getElementById('rsvpAddress');
    var attendingEl = document.getElementById('rsvpAttending');
    var guestsEl = document.getElementById('rsvpGuests');
    var guestsWrap = document.getElementById('guestsWrap');
    var wishEl = document.getElementById('rsvpWish');

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sending = false;

    function syncGuests() {
        guestsWrap.hidden = attendingEl.value === 'Not Attending';
    }
    attendingEl.addEventListener('change', syncGuests);
    syncGuests();

    function mark(el, bad) {
        var box = el.closest('label');
        if (box) box.classList.toggle('invalid', bad);
    }

    function showError(text) {
        errorBox.textContent = text;
        errorBox.hidden = !text;
    }

    [nameEl, addressEl, attendingEl, guestsEl].forEach(function (el) {
        var clear = function () { mark(el, false); showError(''); };
        el.addEventListener('input', clear);
        el.addEventListener('change', clear);
    });

    function check() {
        var bad = [];
        var attending = attendingEl.value;
        var guests = parseInt(guestsEl.value, 10);

        if (nameEl.value.trim().length < 2) bad.push(nameEl);
        if (addressEl.value.trim().length < 2) bad.push(addressEl);
        if (!attending) bad.push(attendingEl);
        if (attending === 'Attending' && !(guests >= 1 && guests <= 10)) bad.push(guestsEl);

        [nameEl, addressEl, attendingEl, guestsEl].forEach(function (el) {
            mark(el, bad.indexOf(el) !== -1);
        });
        return bad;
    }

    function buildData() {
        var attending = attendingEl.value;
        return {
            name: nameEl.value.trim(),
            address: addressEl.value.trim(),
            attending: attending === 'Attending' ? 'Joyfully accepts' : 'Regretfully declines',
            guests: attending === 'Attending' ? parseInt(guestsEl.value, 10) : 0,
            wish: wishEl.value.trim()
        };
    }

    function setSending(on) {
        sending = on;
        submitBtn.disabled = on;
        label.textContent = on ? 'Sending\u2026'
            : (saved ? 'Update my response' : 'Send my response');
    }

    function showThanks(data, quiet) {
        var first = data.name.split(/\s+/)[0];
        var coming = data.guests > 0;
        success.querySelector('.success-title').textContent = 'Thank you, ' + first + '!';
        success.querySelector('.success-text').textContent = coming
            ? 'Your response is with us. We can\u2019t wait to celebrate with you.'
            : 'Your response is with us. You will be missed, and thank you for letting us know.';

        fields.classList.add('fade');
        setTimeout(function () {
            fields.hidden = true;
            success.hidden = false;
            success.classList.add('show');
            if (!quiet) form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        }, (quiet || reduce) ? 0 : 350);
    }

    // Put the page back to a fresh, empty form
    function resetToEmptyForm() {
        forget();
        form.reset();
        [nameEl, addressEl, attendingEl, guestsEl].forEach(function (el) { mark(el, false); });
        showError('');
        syncGuests();
        success.hidden = true;
        success.classList.remove('show');
        fields.classList.remove('fade');
        fields.hidden = false;
        label.textContent = 'Send my response';
    }

    // Ask Supabase if this guest's row still exists.
    // If it was deleted in the database, clear the saved copy on this device.
    function verifySaved(quiet) {
        if (!saved || !saved.token || !saved.data) return;

        sb.rpc('rsvp_exists', { p_token: saved.token }).then(function (res) {
            if (res.error) {
                // Could not check (offline etc.): trust the saved copy
                if (quiet) showThanks(saved.data, true);
                return;
            }
            if (res.data === true) {
                if (quiet) showThanks(saved.data, true);
            } else {
                resetToEmptyForm();
            }
        }).catch(function () {
            if (quiet) showThanks(saved.data, true);
        });
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (sending) return;

        if (check().length) {
            showError('Please fill in the highlighted fields.');
            return;
        }

        var data = buildData();
        setSending(true);

        var token = saved && saved.token ? saved.token : newToken();

        function insertRow() {
            return sb.from('rsvps').insert([Object.assign({ edit_token: token }, data)]);
        }

        var req;
        if (saved && saved.token) {
            req = sb.rpc('update_rsvp', {
                p_token: token, p_name: data.name, p_address: data.address,
                p_attending: data.attending, p_guests: data.guests, p_wish: data.wish
            }).then(function (res) {
                // Row was deleted in the database: create it again
                if (!res.error && res.data === false) return insertRow();
                return res;
            });
        } else {
            req = insertRow();
        }

        req.then(function (res) {
            setSending(false);
            if (res.error) {
                console.error('RSVP error:', res.error);
                showError('Sorry, we could not send your response. Please try again.');
                return;
            }
            saved = { token: token, data: data };
            remember(saved);
            showThanks(data);
        }).catch(function (err) {
            console.error('RSVP error:', err);
            setSending(false);
            showError('Sorry, we could not send your response. Please check your internet and try again.');
        });
    });

    document.getElementById('rsvpEdit').addEventListener('click', function () {
        if (!saved || !saved.data) return;
        var d = saved.data;
        nameEl.value = d.name;
        addressEl.value = d.address;
        attendingEl.value = d.attending === 'Joyfully accepts' ? 'Attending' : 'Not Attending';
        guestsEl.value = d.guests || 1;
        wishEl.value = d.wish;
        syncGuests();
        success.hidden = true;
        success.classList.remove('show');
        fields.classList.remove('fade');
        fields.hidden = false;
        label.textContent = 'Update my response';
    });

    // On page load: check the database before showing the "thank you" screen
    verifySaved(true);

    // If the guest comes back to an already-open tab, check again
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && !success.hidden) verifySaved(false);
    });
})();
