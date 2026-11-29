#!/bin/bash
PAGE="https://dinojuanfrayala-commits.github.io/BARTONU---COMMAND/BARTONU%20Command/"

if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$PAGE" --new-window
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="$PAGE" --new-window
else
  open "$PAGE"
fi
