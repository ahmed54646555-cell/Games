# BrainArena

BrainArena is a full-stack browser mind-sports and cognitive gaming platform built with **React 19, TypeScript, Tailwind CSS v4, Express, Phaser.js, and Firebase (Authentication + Cloud Firestore)**.

## Features
- **Five Original Playable Games**:
  - **Memory Match**: Geometric sigil pairing with adaptive grid sizes (`4×4`, `6×4`), combo streaks, and Web Audio feedback.
  - **Math Challenge**: 12-round progressive mental arithmetic sprint with keyboard shortcuts (`1–4`) and server-side answer grading.
  - **Number Puzzle**: Guaranteed-solvable `4×4` 15-puzzle matrix with arrow-key and click/tap slide controls.
  - **Word Challenge**: 7-letter tactical anagram builder with live server dictionary checking and multi-tier hints.
  - **Daily Challenge**: Global deterministic **Phaser.js** neural sequence gauntlet updated daily (`YYYY-MM-DD`).
- **Server-Verified Scoring & Anti-Cheat**:
  - Express backend (`/api/sessions/start`, `/api/sessions/word-check`, `/api/sessions/finish`) issues HMAC-signed session tokens, deterministic seeds, replay protection, and duration/solution validation.
- **Progression & Leaderboards**:
  - Career XP, level progression curve, daily streaks, 8 unlockable achievements, match history, and public PII-isolated leaderboards.
- **Admin Console**:
  - Role-gated dashboard (`ahmed54646555@gmail.com` bootstrapped admin) for game publishing, user role/ban controls, daily challenge scheduling, moderation reports, and platform settings.
- **Policy-Compliant AdSense & SEO Pages**:
  - Clearly separated, labeled AdSense placeholder slots away from interactive game controls, plus `/about`, `/contact`, `/privacy`, `/terms`, `/robots.txt`, and `/sitemap.xml`.

## Prerequisites
- Node.js `>= 20`
- Firebase project configured in `firebase-applet-config.json`

## Environment Variables
Copy `.env.example` to `.env` if running outside AI Studio:
```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

## Installation & Development
```bash
npm install
npm run dev
```
The Express + Vite dev server starts on `http://localhost:3000`.

## Security Rules & Testing
- Lint TypeScript: `npm run lint`
- Lint Firestore Security Rules: `npm run lint:rules`
- Run Automated Scoring & Validation Tests: `npm test`

## Production Build & Start
```bash
npm run build
NODE_ENV=production npm start
```
