#!/usr/bin/env bash
# Used by the GitHub workflows: add the files in <dir> to <branch> of this repository (what is already there stays).
# Several jobs publish at the same time, so a rejected push is fetched and tried again.
#   GH_TOKEN=... GITHUB_REPOSITORY=owner/name bash tools/ci_publish.sh <branch> <dir> [message]
set -euo pipefail
branch=$1; src=$(cd "$2" && pwd); msg=${3:-"Add results"}
url="https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
for try in 1 2 3 4 5 6 7 8; do
  w=$(mktemp -d); cd "$w"; git init -q
  git config user.name "github-actions[bot]"; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  if git fetch -q --depth 1 "$url" "$branch" 2>/dev/null; then git checkout -q -b "$branch" FETCH_HEAD; else git checkout -q --orphan "$branch"; fi
  cp -r "$src"/. .
  git add -A
  if git diff --cached --quiet; then echo "nothing new for $branch"; exit 0; fi
  git commit -q -m "$msg"
  if git push -q "$url" "HEAD:refs/heads/$branch" 2>/dev/null; then echo "published to $branch (try $try)"; exit 0; fi
  sleep $(( RANDOM % 8 + 2 ))
done
echo "could not publish to $branch"; exit 1
