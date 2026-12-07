# VEYRA Browser – Official Website Deployment & Configuration

## 1. Configuring Official Release Metadata
Edit `src/config/veyraConfig.ts` before publishing an Android release:

- `RELEASE_CONFIG`:
  - `currentVersion`: Official release version string (e.g. `"1.0.0"`)
  - `apkDownloadUrl`: HTTPS URL to the signed VEYRA Android APK
  - `fileSize`: Exact APK size (e.g. `"42.5 MB"`)
  - `releaseDate`: Release publication date (e.g. `"2026-12-10"`)
  - `minAndroidVersion`: Minimum supported Android API/version
  - `sha256Checksum`: SHA-256 checksum for package integrity verification
- `RELEASE_HISTORY`: Prepend a new entry object for each official release.
- `VEYRA_FEATURES`: Toggle any feature's `status` (`'available' | 'in_development' | 'roadmap'`) and `statusLabel`.
- `SUPPORT_CONFIG`:
  - `submissionEndpoint`: Optional HTTPS POST endpoint for Bug Report, Feature Request, and Feedback forms.
  - `supportEmail`: Optional support email for `mailto:` draft fallback.

## 2. Local Development & Production Build
```bash
npm install
npm run dev
npm run build
```

The production static bundle is generated in `dist/` and can be deployed directly to Cloudflare Pages, Vercel, Netlify, GitHub Pages, or any static host serving `veyra.auracommunityact.me`.
