# H & H — Wedding Invitation Website

Static invitation site for Noufal Rasak and **Haneena & Hafis** (Nikah • 09 January 2027, 10:30 AM IST).

Envelope intro, background music, countdown, venue map, family contacts and an RSVP form (Supabase).

## Project structure

```
hh-wedding-invitation/
├── index.html                  # Single page (all sections)
├── README.md
├── .gitignore
└── assets/
    ├── css/
    │   ├── main.css            # Layout, sections, typography
    │   └── envelope.css        # Envelope intro animation
    ├── js/
    │   ├── envelope.js         # Envelope open + intro sequence
    │   ├── music.js            # Music play/pause button
    │   ├── countdown.js        # Countdown to the ceremony
    │   ├── rsvp.js             # RSVP form + Supabase
    │   ├── scroll.js           # Reveal on scroll, progress bar
    │   ├── sparkle.js          # Sparkle effect
    │   └── hearts.js           # Floating hearts effect
    ├── images/                 # hero-*, invitation-background, rsvp-background, envelope, couple
    ├── fonts/                  # hugh-is-life.ttf
    └── audio/                  # background-music.mp3
```

## Run locally

Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Editing guide

| To change…            | Edit                                              |
| --------------------- | ------------------------------------------------- |
| Names, text, venue    | `index.html`                                      |
| Ceremony date/time    | `index.html` (display) + `assets/js/countdown.js` |
| Colours / fonts       | `assets/css/main.css`                             |
| RSVP database         | `assets/js/rsvp.js`                               |
| Music                 | replace `assets/audio/background-music.mp3`       |

## Deploy

Upload the whole folder to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages).
`index.html` must stay at the root.

## Pre-release checklist

- [ ] Supabase Row Level Security enabled on `rsvps` (public key is visible in the browser)
- [ ] Test RSVP submit + "Change my response"
- [ ] Test on iPhone Safari and Android Chrome (envelope + music)
- [ ] Verify Google Maps link and phone numbers
- [ ] Confirm font licence (current file is "Personal Use")
