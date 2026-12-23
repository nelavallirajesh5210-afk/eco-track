#!/usr/bin/env bash
# Installs EcoTrack's local Git pre-push hook so `git push` is blocked if secrets are detected.
set -euo pipefail

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Git is not initialized yet. Run 'git init -b main' first, then re-run 'npm run security:install-hooks'."
  exit 1
fi

HOOK_PATH="$(git rev-parse --git-path hooks)/pre-push"
mkdir -p "$(dirname "$HOOK_PATH")"

cat > "$HOOK_PATH" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
echo "Running EcoTrack pre-push security checks..."
bash scripts/security-check.sh
EOF

chmod +x "$HOOK_PATH"
echo "Installed pre-push security hook at $HOOK_PATH"
