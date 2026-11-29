#!/bin/bash
cd "$(dirname "$0")"
PAGE="file://$(pwd)/index.html"

if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$PAGE" --new-window --allow-file-access-from-files
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="$PAGE" --new-window --allow-file-access-from-files
else
  open "index.html"
fi
