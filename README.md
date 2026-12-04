# Vela Duo

A dual-pane breathwork web studio designed for 90° foldable device postures, real-time accelerometer chest-rise tracking, and generative Web Audio pacing.

## Features

- **90° Duo Tabletop Mode**: Splits the interface across the fold hinge—an uncluttered, 60fps procedural breathing horizon on the upper vertical screen and a tactile instrument deck resting flat on the lower screen.
- **0° Chest-Rest Biofeedback**: Uses `DeviceMotionEvent` and `DeviceOrientationEvent` (with iOS Safari permission handling) plus band-pass filtering to track diaphragmatic rise and fall, estimate live breaths per minute (BPM), and calculate rhythm sync and postural stillness.
- **180° Dual-Screen Book Layout**: Adapts automatically to wide screens and native foldable CSS Viewport Segments (`horizontal-viewport-segments` / `vertical-viewport-segments`), with an interactive fold-angle simulator on desktop.
- **Curated Protocols & Custom Cadence Builder**: Includes Coherent Resonance (5.5s–5.5s), Box Clarity (4–4–4–4), Physiological Sigh, 4-7-8 Downshift, and Crisp Awakening, plus a custom rhythm composer with 0.5-second precision.
- **Generative Web Audio & Microphone Exhale Sensing**: Synthesizes a breath-modulated harmonic drone, filtered pink-noise ocean bed, pentatonic phase chimes, and optional 6 Hz theta binaural beats—with optional microphone exhale ripple detection.
- **Private Practice Journal**: Logs completed sessions (15+ seconds) locally in `localStorage` with cycle counts, coherence metrics, and editable reflection notes.
- **Obsidian & Daylight Themes**: High-contrast dark and light themes with Screen Wake Lock support during active sessions.

## Local Development

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev

# Type-check with TypeScript
npm run lint

# Build production static bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

## Deploying to GitHub Pages

This repository is pre-configured for zero-config static deployment on GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`), using relative asset paths (`base: './'`) so it works under any repository subpath (`https://<username>.github.io/<repo>/`) or custom domain.

1. Push this repository to GitHub with `main` as the default branch.
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push a commit to `main` (or run **Deploy Vela Duo to GitHub Pages** manually from the **Actions** tab).

> **Note for iPhone / iOS Safari Sensors**: iOS requires a secure HTTPS context for `DeviceMotionEvent.requestPermission()`, `DeviceOrientationEvent.requestPermission()`, Microphone exhale sensing, and Screen Wake Lock. GitHub Pages automatically serves your deployed app over HTTPS so live hardware sensors work directly on mobile.

## Tech Stack

- **UI & Styling**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build Tooling**: Vite
- **Browser APIs**: HTML5 Canvas 2D, Web Audio API, DeviceMotion & DeviceOrientation APIs, MediaDevices (`getUserMedia`), Screen Wake Lock API, CSS Viewport Segments
