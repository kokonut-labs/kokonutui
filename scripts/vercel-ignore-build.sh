#!/usr/bin/env bash
# Vercel "Ignored Build Step" (vercel.json ignoreCommand).
# Exit 0 skips the build, exit 1 builds. Anything unexpected builds.
#
# 1. Previews build only for commits on an open pull request. Pushes to a
#    branch with no PR yet are skipped; put "[preview]" in the commit message
#    to force one, or hit Redeploy in Vercel. Branches under claude/ and
#    coconut/ never reach this script: git.deploymentEnabled turns their
#    deploys off.
# 2. The registry bot commit after each merge is skipped: the merge build
#    already ran build-registry.ts (see buildCommand), so it would ship the
#    same files again.
# 3. Commits that only touch repo tooling (.github, .claude, root *.md) are
#    skipped everywhere.

set -u

build() {
  echo "Building: $1"
  exit 1
}

skip() {
  echo "Skipping build: $1"
  exit 0
}

message="${VERCEL_GIT_COMMIT_MESSAGE:-}"

if [[ "$message" == *"[preview]"* ]]; then
  build "commit asks for a preview"
fi

if [[ "${VERCEL_ENV:-}" == "preview" && -z "${VERCEL_GIT_PULL_REQUEST_ID:-}" ]]; then
  skip "preview for ${VERCEL_GIT_COMMIT_REF:-unknown branch} has no pull request"
fi

# The bot's own commit is judged alone: the merge build before it may still be
# running, so the last deployed commit can be older than the merge.
author="$(git log -1 --format=%an 2>/dev/null)"
own="$(git diff --name-only HEAD^ HEAD 2>/dev/null)"
if [[ "$author" == "github-actions[bot]" && -n "$own" ]] &&
  ! grep -qvE '^(registry\.json|public/r/|public/\.well-known/agent-skills/|plugins/|\.claude-plugin/)' <<<"$own"; then
  skip "registry bot commit; the merge build already generated these files"
fi

# A push can hold several commits, so compare with the last deployed one when
# Vercel names it. Shallow clones may not have either; build to be safe.
base="${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}"
changed="$(git diff --name-only "$base" HEAD 2>/dev/null)" ||
  build "could not diff against $base"

if [[ -z "$changed" ]]; then
  build "empty diff"
fi

if ! grep -qvE '^(\.github/|\.claude/|[^/]+\.md$)' <<<"$changed"; then
  skip "only repo tooling or root Markdown changed"
fi

build "site files changed"
