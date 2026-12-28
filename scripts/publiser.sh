#!/usr/bin/env bash
# Publiserer grenen du står på, etter at Jan Rune har sagt ja. Bruk: npm run publiser
# Rekkefølgen er fast: test, send ut, vent til GitHub er ferdig, og først da sjekk nettsiden.
# Sjekker vi før GitHub er ferdig, kan de gamle sidene bli liggende i mellomlageret i ti minutter til.
set -euo pipefail
cd "$(dirname "$0")/.."
stopp() { echo "STOPP: $1" >&2; exit 1; }
gren="$(git branch --show-current)"
[ -n "$gren" ] && [ "$gren" != main ] || stopp "stå på grenen som skal ut, ikke på main."
[ -z "$(git status --porcelain)" ] || stopp "det finnes endringer som ikke er lagret i en commit."
git fetch -q origin main
fra="$(git rev-parse origin/main)"; til="$(git rev-parse HEAD)"
[ "$fra" != "$til" ] || stopp "det er ingenting nytt å publisere."
git merge-base --is-ancestor "$fra" "$til" || stopp "main har fått nye commits. Kjør git rebase origin/main og npm run merkeguider først."
echo "1/4 Tester"; npm test --silent >/dev/null 2>&1 || stopp "testene feiler. Ingenting er sendt ut."
echo "2/4 Sender ut $(git rev-list --count "$fra..$til") commit(s) fra $gren"
sendt="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
git push -q origin "$til:refs/heads/main"
git switch -q main && git merge -q --ff-only "$til"
echo "3/4 Venter på GitHub"
status=""
for _ in $(seq 60); do
  # Byggingen kjennes igjen på tidspunktet. GitHub oppgir av og til forrige commit på en ny bygging.
  status="$(gh run list -R bjojan72/skoop --workflow pages-build-deployment -L 5 --json status,conclusion,createdAt -q "[.[] | select(.createdAt >= \"$sendt\")][0] | if . then .status + \" \" + (.conclusion // \"\") else \"\" end" 2>/dev/null || true)"
  case "$status" in "completed success") break ;; completed*) stopp "GitHub klarte ikke å bygge siden ($status). Den gamle siden ligger ute." ;; esac
  sleep 5
done
[ "$status" = "completed success" ] || stopp "GitHub var ikke ferdig etter fem minutter. Kjør npm run livesjekk -- $fra senere."
echo "4/4 Sjekker nettsiden"
exec node scripts/livesjekk.js "$fra"
