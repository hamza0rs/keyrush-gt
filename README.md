# KEYRUSH GT — Type Fast. Race Faster.

A local-first typing racer built with React, TypeScript, Vite, Phaser, Tailwind CSS, Motion, and Lucide. Accurate keystrokes move your car; mistakes lower precision and break your combo. Race results, XP, achievements, and settings are saved in the browser.

## Technology

- React 19.3.1 + TypeScript 7.0.2
- Vite 8.4.1 + Tailwind CSS 4.3.5
- Phaser 4.3.0 for the racing scene
- Motion 15.0.2 for interface transitions
- Lucide React 1.91.0 for icons
- Vitest 5.1.2 for unit tests

## Features in this starter

- Phaser-powered live racing track with your car and local AI opponents.
- Physical keyboard input, character highlighting, WPM, accuracy, progress, combo, scoring, Nitro meter, and race results.
- A dedicated race hub for Quick Race, Time Attack, Endless Highway, Ghost Race, Precision Run, Daily Challenge, and Boss Race, plus custom practice sessions.
- Practice library with beginner, intermediate, and advanced drills, custom text, a layout-aware keyboard heatmap, and rule-based recommendations from your most-missed key.
- Career ranks, XP progression, achievements, vehicle selection, and paint customization.
- Real local analytics: WPM history, accuracy history, session archive, and frequently mistyped keys.
- English, French, and Arabic exercise passages; QWERTY and AZERTY preference settings. The application chrome is currently English; the interface-language selector stores the preference but full UI translation is a follow-up.
- Dark/light theme, reduced-motion support in the interface and track, and optional locally generated sound cues (off by default).
- GitHub Actions deployment to GitHub Pages.

The first release is intentionally backend-free. There is no global leaderboard, real online multiplayer, account sync, or cloud backup. Do not present local AI opponents as human players.

## Requirements

- Node.js 22.12+ (Node 22 LTS recommended)
- npm 10+

## Run locally

```bash
npm install
npm run dev
```

Vite prints a local URL, typically `http://localhost:5173`.

## Test and production build

```bash
npm test
npm run build
npm run preview
```

The unit tests cover the core typing formulas, scoring, and rank progression.

## Publish with GitHub Pages

1. Create a GitHub repository, for example `keyrush-gt`.
2. Push this project to the `main` branch.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. Push another commit (or run the workflow manually from the Actions tab).
6. Once the `Deploy KEYRUSH GT to GitHub Pages` workflow succeeds, GitHub will show the published URL under Settings → Pages.

The Vite base path is derived from `GITHUB_REPOSITORY` in GitHub Actions, so a project repository is built for `https://USERNAME.github.io/REPOSITORY/` rather than assuming a root-domain deployment. For a custom local preview path, set `VITE_BASE_PATH=/REPOSITORY/` before the build.

## Suggested Git commands

```bash
git init
git add .
git commit -m "Build KEYRUSH GT typing racer"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

After the first push, updates to `main` automatically run tests, build the static site, and deploy it to GitHub Pages. Keep the generated `package-lock.json` in Git after your first `npm install` so dependency versions stay reproducible across machines.

## Project structure

```text
src/
  components/      # Phaser canvas and race UI
  game/            # Phaser scene and track rendering
  lib/              # Typing calculations, passages, and local persistence
  App.tsx           # Application shell and dashboard pages
  main.tsx          # React entry point
  styles.css        # Design system and responsive UI
.github/workflows/
  deploy.yml        # Test, build, and deploy pipeline
```

## Current scope and roadmap

This is a substantial local-first first release, not a hosted multiplayer service. Some larger items from the original product vision are intentionally left for a later iteration: complete French/Arabic translation of every menu, operating-system keyboard remapping and per-finger coaching, richer engine sound design, local pass-and-play duels, full ghost replay recording, unlockable weather/track environments, and cloud-backed profiles or global leaderboards. The interface language preference is stored, while the current application chrome remains in English. Completing the daily challenge with at least 40 WPM and 95% accuracy grants a 75 XP bonus.

## Notes

- Progress is stored in `localStorage` under `keyrush-gt-profile-v1`.
- Clearing site data or using a different browser/device removes access to that local profile. Export/import and cloud sync are future enhancements.
- AI cars are deterministic local opponents paced by the selected difficulty, not remote competitors.
- The typing area expects the correct next character; a wrong keystroke is recorded but does not advance the passage. Timed and endless modes loop their passage so the exercise remains active for the full run.
- Keyboard layout selection changes the heatmap layout; it does not remap the operating-system keyboard. The browser receives the character produced by the active OS input layout.

## Course screen layout update

The active lesson/race screen now uses a viewport-fitted desktop cockpit layout. On desktop, the race track and typing passage sit side by side, the metrics remain visible above them, and the page itself does not scroll while typing. Long passages scroll automatically inside the passage panel to keep the current character visible. Smaller screens use a normal vertical layout with page scrolling for comfortable touch and keyboard access. The Full Screen button uses the same layout.
