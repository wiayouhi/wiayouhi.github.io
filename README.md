# WIA — Project Hub
One space. Every project. Full control.

## Preview
![Overview](docs/home.png)
![Projects](docs/projects.png)
<img src="docs/mobile.png" alt="Overview on a phone" width="300">

## Features
- 3D art made from `$ - : ; ' _`: a bouquet on the home page (drag to turn, tap to scatter), a different piece on each section, and flying butterflies
- SVG decorations with draw-in, exit and looping animation
- Loading bar, then a circular opening into the site
- One-screen layout with tabs and pages instead of long scrolling
- Menu that shrinks on scroll and stretches between sections
- GitHub data, task board, server health checks, notifications, dark mode

## Run
`python3 -m http.server 8000` in this folder, then open http://localhost:8000. Hosts as-is on GitHub Pages.

## Server health endpoint
`GET <url>` returning `{"status":"online|offline|starting|maintenance","uptime":"3d 4h"}` with CORS allowing your site.
Unreachable or CORS-blocked endpoints show Unknown. Use HTTPS if the hub is on HTTPS.

## Limits
- Unauthenticated GitHub API: 60 requests/hour per IP. Never put a token in frontend code.
- First 100 repos listed; releases from 10 latest repos; activity commits from 3.
- Tasks, servers and theme live in localStorage (`store` in js/github.js is the swap point for a backend).
- Manual announcements: `ANNOUNCEMENTS` in js/app.js.
- Start/Stop controls are omitted until a secure authenticated backend exists.
