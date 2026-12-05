#!/usr/bin/env bash
set +x
set +a
set -euo pipefail

script_dir=.
if [[ ${BASH_SOURCE[0]} == */* ]]; then
  script_dir=${BASH_SOURCE[0]%/*}
fi

# Keep the key out of argv and out of the runner's inherited environment.
{
  if [[ ${2-} != --mock ]]; then
    builtin printf '%s' "${GEMINI_API_KEY-}"
  fi
} | command -p env -i PATH="$PATH" SystemRoot="${SystemRoot-${SYSTEMROOT-}}" \
  node "$script_dir/run.mjs" "$@"
