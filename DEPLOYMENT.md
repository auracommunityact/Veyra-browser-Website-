# VEYRA Browser – Official Website Deployment & Repository Sync Guide

## 1. Synchronizing Official Release Information
Edit `src/config/veyraConfig.ts` once a verified Android release is published in `AuraCommunityActOfficial/VEYRA-Browser-Android`:

- `RELEASE_CONFIG`:
  - `projectStage`: Current development stage (currently `Phase 0 — Documentation & Project-Planning Scaffold`)
  - `verifiedGithubReleaseUrl`: Verified GitHub Releases URL once a real signed APK release is published (`null` until published)
  - `currentVersion`: Official release tag once published
  - `fileSize`: Verified APK size once published
  - `releaseDate`: Official publication date
  - `minAndroidVersion`: Pinned minimum Android API/version once Gradle module defines `minSdk`
  - `sha256Checksum`: Verified SHA-256 checksum for APK integrity
- `VEYRA_FEATURES`, `TECHNOLOGY_STACK`, `ROADMAP_PHASES`, `CHANGELOG_ENTRIES`:
  - Update each item's `status` (`'Planned' | 'In Development' | 'Implemented' | 'Available'`) strictly based on verified source code and milestones in `VEYRA-Browser-Android`.

## 2. Local Development & Production Build
```bash
npm install
npm run lint
npm run build
```

The production static bundle is generated in `dist/` (including per-route pre-rendered HTML for all 8 routes, `404.html`, `sitemap.xml`, `robots.txt`, `CNAME`, and `.nojekyll`).

## 3. GitHub Pages Deployment
GitHub Actions (`.github/workflows/deploy.yml`) builds `dist/` on Node.js 22 and deploys via `actions/upload-pages-artifact` and `actions/deploy-pages` to `https://veyra.auracommunityact.me/`.
In GitHub Repository **Settings → Pages → Build and deployment**, ensure **Source** is set to **GitHub Actions** (not "Deploy from a branch" / Jekyll).
