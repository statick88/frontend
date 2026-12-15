#!/usr/bin/env bash
# Request the scoped Render service deploy; acceptance is not live deployment proof.
set -u

reject() {
  printf '%s\n' 'Render deploy request was not accepted.' >&2
  exit 1
}

hook_url="${RENDER_DEPLOY_HOOK_URL:-}"
commit_sha="${GITHUB_SHA:-}"

if [[ -z "$hook_url" || "$hook_url" == *$'\r'* || "$hook_url" == *$'\n'* ]]; then
  reject
fi

if [[ ! "$hook_url" =~ ^https://api\.render\.com/deploy/srv-dcgd5sc9v7es7395bmlg\?key=[^[:space:]\&#]+$ ]]; then
  reject
fi

if [[ ! "$commit_sha" =~ ^[0-9a-fA-F]{40}$ ]]; then
  reject
fi

request_url="${hook_url}&ref=${commit_sha}"

if ! status="$(curl --request POST --silent --fail --output /dev/null --write-out '%{http_code}' \
  --connect-timeout 5 --max-time 15 "$request_url" 2>/dev/null)"; then
  reject
fi

case "$status" in
  200)
    printf '%s\n' 'Render deploy request accepted (HTTP 200); deployment has started but is not confirmed live.'
    ;;
  202)
    printf '%s\n' 'Render deploy request accepted (HTTP 202); deployment is queued but is not confirmed live.'
    ;;
  *)
    reject
    ;;
esac
