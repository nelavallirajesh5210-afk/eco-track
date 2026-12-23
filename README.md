# EcoTrack – Smart Carbon Footprint Tracker

A full-stack sustainability dashboard built with React, TypeScript, Tailwind CSS, Express, Firebase Authentication, Cloud Firestore, and Recharts.

## Features

- Daily, weekly, and monthly CO₂e tracking across **Transportation**, **Food**, and **Electricity**
- Interactive charts, rolling comparisons, carbon budget tracking, and achievements
- 3-step personalized onboarding (`Welcome` → `Profile` → `Goals`) stored in Cloud Firestore
- **Smart Carbon Reduction Coach** (EcoTrack 4.0) with personal-only analysis, reduction goals, and tracked recommendations
- Firebase Authentication (Google Sign-In + Email/Password with email verification) and strict per-user Firestore rules

## Local Development

1. Install dependencies:
   ```bash
   bun install
   ```
   *(or `npm install` if using npm)*
2. Copy the environment template into a local gitignored `.env` file:
   ```bash
   cp .env.example .env
   ```
3. Configure optional server environment variables in `.env` (never commit `.env`):
   - `APP_URL` — Optional public URL where EcoTrack is hosted.
   - `PORT` — Server listening port (defaults to `3000`).
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

> **If an API key was previously exposed:** Revoke/delete the exposed key immediately in Google AI Studio / Google Cloud Console and generate a new key. Removing a key from files or deleting a repo does not revoke the key itself.

## Firebase Security Configuration

`firebase-applet-config.json` contains **public Firebase web client identifiers** (`projectId`, `appId`, `authDomain`, `apiKey`, `firestoreDatabaseId`, `storageBucket`) required by the browser SDK. It contains **no** service-account private keys, Admin SDK credentials, or Gemini keys.

Protections enforced in code and rules:
- `firestore.rules` uses a global default-deny safety net, requires `email_verified == true` and strict `request.auth.uid == userId` ownership, isolates PII emails under `/users/{userId}/private/account`, and validates schemas, field sets, types, bounds, and immutable fields on every write.
- `storage.rules` restricts avatar uploads to the verified owner (`users/{userId}/profile/avatar`, JPG/PNG/WebP, max 5 MB).
- `src/services/firebase.ts` preserves `experimentalForceLongPolling: true` for reliable Cloud Firestore connectivity behind proxies, VPNs, and sandboxed iframes.
- `server.ts` serves the app with baseline HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and disables `X-Powered-By`.

Recommended Firebase / Google Cloud Console hardening:
- Restrict the public Firebase browser API key by **HTTP referrers** (your exact app domains) and **API restrictions** (Identity Toolkit, Token Service, Firestore, etc.).
- Add only your trusted production/preview domains under **Firebase Authentication → Settings → Authorized domains**.
- Keep Cloud Billing alerts configured and never commit Admin SDK JSON keys (`*service-account*.json`, `*-adminsdk-*.json`, `*.pem`, `*.key`).

## Pre-Push Security Verification

Run the repeatable security verification command before publishing or pushing:

```bash
npm run security:check
```

It checks:
1. No forbidden `.env`, `.firebase/`, `secrets/`, `credentials/`, service-account, or key files exist locally, tracked, or staged
2. Source files, staged diffs, and recent Git history for secret patterns (values suppressed; only rule label, path, and line number are printed)
3. Gitleaks scan (if installed locally; always enforced in GitHub Actions)
4. Dependency audit (`bun audit` / `npm audit`)
5. TypeScript (`npm run lint`) and Firestore rules ESLint (`npx eslint firestore.rules`)
6. Firestore and Storage rules for overly permissive `allow ...: if true` wildcards
7. Production build (`npm run build`) and verification that `dist/` contains zero private credentials or non-Firebase API keys

> **Limitation:** Regex-based scanning reduces the risk of accidental leaks but cannot guarantee detecting 100% of possible secret formats. Always combine it with Gitleaks and GitHub's native Secret Scanning / Push Protection.

### Installing the Automatic Git Pre-Push Hook

After initializing a Git repository, install the local pre-push hook with:

```bash
npm run security:install-hooks
```

Every subsequent `git push` will automatically run `npm run security:check` and block the push if any issue is found.

The same checks (plus full-history Gitleaks scanning and all unit tests) run automatically in GitHub Actions via `.github/workflows/security.yml`.

## Publishing Safely to a Fresh Public GitHub Repository

1. **Do NOT reuse an old `.git` folder** that ever contained an exposed key. Initialize a clean repository:
   ```bash
   git init -b main
   ```
2. Install the pre-push security hook:
   ```bash
   npm run security:install-hooks
   ```
3. Verify ignored files and stage carefully:
   ```bash
   git status
   git add .
   git diff --cached --name-only
   ```
4. Run the full check before committing and pushing:
   ```bash
   npm run security:check
   ```
5. After creating the new repository on GitHub, enable **Secret scanning** and **Push protection** under *Settings → Code security and analysis*.
