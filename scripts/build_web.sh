#!/bin/sh
# Builds the web version into docs/app/ for GitHub Pages (https://saumyashahi.github.io/wordlore/app/).
#   sh scripts/build_web.sh <python-with-pillow>
set -e
cd "$(dirname "$0")/.."
PY="${1:-python3}"
rm -rf /tmp/wordlore-web && npx expo export --platform web --output-dir /tmp/wordlore-web
python3 -I scripts/export_web_data.py assets/dictionary.db /tmp/wordlore-web/data
"$PY" -I scripts/web_home_screen.py assets/icon.png /tmp/wordlore-web
rm -rf docs/app && cp -R /tmp/wordlore-web docs/app
touch docs/.nojekyll  # serve _expo/ as-is (Jekyll would hide folders starting with _)
echo "web build -> docs/app"
