# Inclusive Bible Generator — Progressive Web App (PWA)

An offline-first, accessibility-first **Bible Reader & Verse Card Generator** PWA converted from [`inclusive-bible-generator-ios`](https://github.com/ronalds1979/inclusive-bible-generator-ios).

## Features

- **Offline-First Scripture Reader & Picker**
  - 66 canonical books in **Português (BR)**, **English**, and **Español**, supporting Bolls.life and GetBible v2 translations.
  - Bundled curated offline Bible dataset (`public/data/offline-bible.json`), automatic **IndexedDB** + Service Worker chapter caching, and a **Save Book Offline** downloader in the Bible Reader.
  - Verse of the Day, Quick Jump book/chapter/verse grid, and keyword/topic search (with local offline search fallback).
- **WYSIWYG High-Resolution Verse Card Studio (`<canvas>`)**
  - Export full-resolution PNGs (`1:1` 1080×1080, `3:4` 1080×1440, `9:16` 1080×1920, `4:3` 1440×1080).
  - 34 bundled serene backgrounds + custom photo picker + adjustable dim + Auto-Dim.
  - Bundled offline fonts (`Playfair Display`, `Lora`, `Montserrat`, `Atkinson Hyperlegible`, `Lexend`) + system fonts.
  - Scrim / Frosted / Solid backdrops, Soft / Strong shadows, Divider / Frame accents, 6 Quick Style Presets, and interactive vertical drag repositioning.
- **Accessibility-First (WCAG 2.1/2.2 AA & AAA)**
  - Real pixel-band background luminance sampling + Protanopia / Deuteranopia / Tritanopia worst-case contrast checks + **Suggest Safe Color** & **Best Position**.
  - **Vision & Contrast Simulator** (`Protanopia`, `Deuteranopia`, `Tritanopia`, `Grayscale`, `Low Vision`).
  - Automatic trilingual Alt-Text + Social Caption + PNG `iTXt` `Description` metadata chunk + 4/4 Inclusivity Readiness Checklist.
  - Web Speech API narration preview with live word-highlighted transcript.
  - Light / Dark mode, High-Contrast UI mode, and Color-Blind-Friendly status colors.
- **Native iOS Safari PWA Feel**
  - `apple-mobile-web-app-capable`, translucent status bar, `viewport-fit=cover`, safe-area insets (`env(safe-area-inset-top/bottom)`), and dismissible Safari **Share → Add to Home Screen** install prompt.
  - Native Share Sheet via Web Share API (`navigator.share({ files })`) with automatic clipboard copy (Alt-Text + Caption) and PNG download fallback.

## Local Development

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

## Hosting

Zero-cost static hosting compatible with:
- **GitHub Pages** (workflow included in `.github/workflows/deploy-pages.yml`)
- **Cloudflare Pages** (`npm run build` → publish `dist`)
- **Vercel / Netlify** (`npm run build` → publish `dist`)
