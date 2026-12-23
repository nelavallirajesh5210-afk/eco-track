#!/usr/bin/env bash
# EcoTrack pre-push security verification script.
# Never prints matched secret values; reports rule label, file path, and line number only.
# Note: Automated pattern checks reduce risk but cannot guarantee detecting 100% of possible secrets.
set -euo pipefail

REQUIRE_GITLEAKS=0
SKIP_BUILD=0
for arg in "$@"; do
  case "$arg" in
    --require-gitleaks) REQUIRE_GITLEAKS=1 ;;
    --skip-build) SKIP_BUILD=1 ;;
  esac
done

echo "==> 1/7 Checking for forbidden tracked, staged, or local secret files..."
node -e '
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const forbiddenRe = [
  /(^|\/)\.env($|\.(?!example$))/,
  /\.env$/i,
  /(^|\/)\.envrc$/,
  /(^|\/)\.secret\.local$/,
  /(^|\/)\.firebase(\/|$)/,
  /(^|\/)(secrets|credentials)(\/|$)/,
  /service[-_]?account.*\.json$/i,
  /serviceAccount.*\.json$/i,
  /-adminsdk-.*\.json$/i,
  /(^|\/)(credentials|secrets)\.json$/i,
  /\.(pem|key|p12|pfx|jks|keystore)$/i,
];

function isForbidden(filePath) {
  const norm = filePath.replace(/\\/g, "/").replace(/^\.\//, "");
  if (norm === ".env.example") return false;
  return forbiddenRe.some((re) => re.test(norm));
}

let isGit = false;
try {
  execSync("git rev-parse --is-inside-work-tree", { stdio: "ignore" });
  isGit = true;
} catch {
  isGit = false;
}

const bad = new Set();
if (isGit) {
  const tracked = execSync("git ls-files", { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  const staged = execSync("git diff --cached --name-only", { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  for (const f of [...tracked, ...staged]) {
    if (isForbidden(f)) bad.add(f);
  }
  if (bad.size > 0) {
    console.error("FAIL: Forbidden secret or credential files are tracked or staged in Git:");
    for (const f of bad) console.error("  " + f);
    console.error("Remediate with: git rm --cached <file> (and rotate/revoke any exposed credentials).");
    process.exit(1);
  }
  console.log("PASS: No forbidden env, cache, or credential files tracked or staged.");
} else {
  const skipDirs = new Set(["node_modules", "dist", ".git", ".playwright-cli", ".aistudio"]);
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (isForbidden(full)) {
        bad.add(full);
        continue;
      }
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) walk(full);
      }
    }
  }
  walk(".");
  if (bad.size > 0) {
    console.error("FAIL: Forbidden secret or credential files exist in workspace:");
    for (const f of bad) console.error("  " + f);
    process.exit(1);
  }
  console.log("PASS: No forbidden env, cache, or credential files found (no .git directory initialized yet).");
}
'

echo "==> 2/7 Scanning source files and Git changes for secret patterns (values suppressed)..."
node -e '
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const skipDirs = new Set(["node_modules", "dist", ".git", ".playwright-cli", ".aistudio"]);
const skipFiles = new Set(["bun.lock", "package-lock.json", "security-check.sh", ".gitleaks.toml"]);

let publicFbKey = "";
try {
  const fbCfg = JSON.parse(fs.readFileSync("firebase-applet-config.json", "utf8"));
  if (typeof fbCfg.apiKey === "string") publicFbKey = fbCfg.apiKey;
} catch {
  // Optional config absent
}

const rules = [
  ["google_api_key", /AIza[0-9A-Za-z_-]{20,}/g],
  ["google_oauth_token", /ya29\.[0-9A-Za-z_-]{20,}/g],
  ["openai_style_key", /\bsk-[0-9A-Za-z]{20,}/g],
  ["github_token", /\b(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,}/g],
  ["slack_token", /\bxox[baprs]-[0-9A-Za-z-]{10,}/g],
  ["aws_access_key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["private_key_block", /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/g],
  ["service_account_json", /"(?:private_key|private_key_id|client_email|client_x509_cert_url)"\s*:/g],
  ["hardcoded_bearer_header", /Authorization["'\'']?\s*[:=]\s*["'\'']Bearer\s+[A-Za-z0-9._-]{20,}/gi],
  ["credentialed_db_uri", /\b(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s"'\'']+:[^@\s"'\'']+@/gi],
  ["client_exposed_secret_env", /\bVITE_(?:GEMINI|OPENAI|ANTHROPIC|SECRET|PRIVATE_KEY|SERVICE_ACCOUNT|DB_PASSWORD)[A-Z0-9_]*/g],
  ["gemini_key_assignment", /\bGEMINI_API_KEY\s*[:=]\s*["'\'']?(?!MY_GEMINI_API_KEY\b|\$|process\.env\b)[A-Za-z0-9_-]{12,}/g],
];

const findings = [];
function scanText(labelPath, text, allowPublicFbKey) {
  const lines = text.split(/\r?\n/);
  lines.forEach((line, idx) => {
    for (const [ruleName, re] of rules) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line)) !== null) {
        if (allowPublicFbKey && ruleName === "google_api_key" && publicFbKey && m[0] === publicFbKey) {
          continue;
        }
        findings.push(`${labelPath}:${idx + 1} [${ruleName}]`);
      }
    }
  });
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name).replace(/\\/g, "/");
    if (entry.isDirectory()) { walk(full); continue; }
    if (skipFiles.has(entry.name)) continue;
    let stat;
    try { stat = fs.statSync(full); } catch { continue; }
    if (stat.size > 2 * 1024 * 1024) continue;
    if (/\.(png|jpe?g|webp|gif|ico|woff2?|ttf|eot|pdf|mp4|webm|zip)$/i.test(full)) continue;
    const text = fs.readFileSync(full, "utf8");
    const norm = full.replace(/^\.\//, "");
    scanText(norm, text, norm === "firebase-applet-config.json");
  }
}
walk(".");

// Also scan staged diff and recent committed diffs when inside a Git repository
try {
  execSync("git rev-parse --is-inside-work-tree", { stdio: "ignore" });
  const stagedDiff = execSync("git diff --cached -U0 --no-color -- . \":!scripts/security-check.sh\" \":!.gitleaks.toml\"", {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  const addedStaged = stagedDiff.split(/\r?\n/).filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1)).join("\n");
  if (addedStaged) scanText("[git-staged-diff]", addedStaged, true);

  const hasCommits = (() => {
    try { execSync("git rev-parse --verify HEAD", { stdio: "ignore" }); return true; } catch { return false; }
  })();
  if (hasCommits) {
    const historyDiff = execSync("git log -p -n 200 --no-color -- . \":!scripts/security-check.sh\" \":!.gitleaks.toml\" \":!bun.lock\"", {
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024,
    });
    const addedHistory = historyDiff.split(/\r?\n/).filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1)).join("\n");
    if (addedHistory) scanText("[git-history]", addedHistory, true);
  }
} catch {
  // No Git repo initialized yet
}

if (findings.length > 0) {
  console.error("FAIL: Potential hardcoded secret(s) detected (values suppressed):");
  for (const f of [...new Set(findings)]) console.error("  " + f);
  console.error("Remove the secret, rotate/revoke it immediately, and if committed rewrite Git history before pushing.");
  process.exit(1);
}
console.log("PASS: No hardcoded secret patterns detected.");
'

echo "==> 3/7 Running Gitleaks secret scan..."
if command -v gitleaks >/dev/null 2>&1; then
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    gitleaks detect --source . --config .gitleaks.toml --redact --no-banner
  else
    gitleaks dir . --config .gitleaks.toml --redact --no-banner
  fi
  echo "PASS: Gitleaks reported no leaks."
else
  if [ "$REQUIRE_GITLEAKS" -eq 1 ]; then
    echo "FAIL: gitleaks is required but not installed."
    exit 1
  fi
  echo "WARN: gitleaks CLI not installed locally (enforced automatically in GitHub Actions)."
fi

echo "==> 4/7 Auditing dependencies..."
if [ -f bun.lock ] && command -v bun >/dev/null 2>&1; then
  bun audit
elif [ -f package-lock.json ] && command -v npm >/dev/null 2>&1; then
  npm audit --audit-level=high
else
  echo "WARN: No matching lockfile audit runner available; skipping."
fi

echo "==> 5/7 Running TypeScript and Firestore security rules checks..."
npm run lint
npx eslint firestore.rules

echo "==> 6/7 Checking Firestore rules for overly permissive wildcards..."
if grep -nE 'allow[[:space:]]+(read|write|read,[[:space:]]*write)[[:space:]]*:[[:space:]]*if[[:space:]]+true\b' firestore.rules storage.rules >/dev/null 2>&1; then
  echo "FAIL: Overly permissive rule (allow ...: if true) detected in rules file."
  exit 1
fi
echo "PASS: No open wildcard rules detected."

if [ "$SKIP_BUILD" -eq 0 ]; then
  echo "==> 7/7 Building production bundle and inspecting dist/ for leaked credentials..."
  npm run build
  node -e '
const fs = require("fs");
const path = require("path");
const fbCfg = JSON.parse(fs.readFileSync("firebase-applet-config.json", "utf8"));
const publicFbKey = typeof fbCfg.apiKey === "string" ? fbCfg.apiKey : "";
const envGeminiKey = (process.env.GEMINI_API_KEY || "").trim();

const rules = [
  ["non_firebase_google_api_key", /AIza[0-9A-Za-z_-]{20,}/g],
  ["google_oauth_token", /ya29\.[0-9A-Za-z_-]{20,}/g],
  ["openai_style_key", /\bsk-[0-9A-Za-z]{20,}/g],
  ["github_token", /\b(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,}/g],
  ["slack_token", /\bxox[baprs]-[0-9A-Za-z-]{10,}/g],
  ["aws_access_key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["private_key_block", /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/g],
  ["service_account_json", /"(?:private_key|private_key_id|client_email|client_x509_cert_url)"\s*:/g],
];

const hits = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name).replace(/\\/g, "/");
    if (entry.isDirectory()) { walk(full); continue; }
    if (/\.(png|jpe?g|webp|gif|ico|woff2?|ttf|eot)$/i.test(full)) continue;
    const text = fs.readFileSync(full, "utf8");
    if (envGeminiKey && envGeminiKey.length >= 12 && envGeminiKey !== "MY_GEMINI_API_KEY" && text.includes(envGeminiKey)) {
      hits.push(`${full} [env_gemini_api_key_value]`);
    }
    for (const [label, re] of rules) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text)) !== null) {
        if (label === "non_firebase_google_api_key" && publicFbKey && m[0] === publicFbKey) {
          continue;
        }
        hits.push(`${full} [${label}]`);
      }
    }
  }
}
walk("dist");
if (hits.length > 0) {
  console.error("FAIL: Unexpected secret pattern(s) detected in built dist/ assets (values suppressed):");
  for (const h of [...new Set(hits)]) console.error("  " + h);
  process.exit(1);
}
console.log("PASS: dist/ contains zero private credentials or non-Firebase API keys.");
'
else
  echo "==> 7/7 Build inspection skipped (--skip-build)."
fi

echo "All EcoTrack security checks passed."
echo "Reminder: Pattern scanning cannot guarantee 100% detection; keep GitHub Secret Scanning & Push Protection enabled."
