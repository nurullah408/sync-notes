#!/usr/bin/env bash
input=$(cat)
printf '%s' "$input" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -z "$(git status --porcelain -- apps/web packages/shared)" ] && exit 0

if ! out=$(pnpm --filter @sync-notes/shared --filter @sync-notes/web typecheck 2>&1 &&
    pnpm --filter @sync-notes/web lint 2>&1); then
    printf 'Fix these before finishing:\n%s\n' "$out" | tail -n 40 >&2
    exit 2
fi
