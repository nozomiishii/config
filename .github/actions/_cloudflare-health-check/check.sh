#!/usr/bin/env bash
set -euo pipefail

# 指定された HTTPS URL がすべて HTTP 200 を返すかリトライ付きで確認する。
# ACCESS_ENV_FILE が指定されているときは Cloudflare Access Service Token ヘッダを付ける。
: "${URLS:?}"
: "${INITIAL_DELAY:=10}"
: "${ATTEMPTS:=6}"
: "${INTERVAL:=10}"

if [[ ! "$INITIAL_DELAY" =~ ^[0-9]+$ ]]; then
  echo "::error::initial-delay must be a non-negative integer" >&2
  exit 1
fi
if [[ ! "$ATTEMPTS" =~ ^[1-9][0-9]*$ ]]; then
  echo "::error::attempts must be a positive integer" >&2
  exit 1
fi
if [[ ! "$INTERVAL" =~ ^[0-9]+$ ]]; then
  echo "::error::interval must be a non-negative integer" >&2
  exit 1
fi

use_access=false
if [[ -n "${ACCESS_ENV_FILE:-}" ]]; then
  : "${CF_ACCESS_CLIENT_ID:?}"
  : "${CF_ACCESS_CLIENT_SECRET:?}"
  use_access=true
fi

url_list=()
while IFS= read -r url; do
  if [[ "$url" == *$'\r'* ]]; then
    echo "::error::URL must not contain CR characters" >&2
    exit 1
  fi
  [[ "$url" =~ ^[[:space:]]*$ ]] && continue
  if [[ ! "$url" =~ ^https://[^][:space:]{}]+$ ]]; then
    echo "::error::invalid HTTPS URL: ${url}" >&2
    exit 1
  fi
  url_list+=("$url")
done <<< "$URLS"

if (( ${#url_list[@]} == 0 )); then
  echo "::error::no URLs to check" >&2
  exit 1
fi

check_url() {
  local url="$1"
  local status
  if [[ "$use_access" == "true" ]]; then
    status=$(
      printf 'header = "CF-Access-Client-Id: %s"\nheader = "CF-Access-Client-Secret: %s"\n' \
        "$CF_ACCESS_CLIENT_ID" "$CF_ACCESS_CLIENT_SECRET" |
        curl -sS -g --proto '=https' --config - --max-time 15 -o /dev/null -w '%{http_code}' -- "$url"
    ) || status=000
  else
    status=$(
      curl -sS -g --proto '=https' --max-time 15 -o /dev/null -w '%{http_code}' -- "$url"
    ) || status=000
  fi

  if [[ "$status" != "200" ]]; then
    echo "Health check failed (status ${status}): ${url}" >&2
    return 1
  fi
}

# 新版のエッジ反映前に旧版へ当たって誤通過しないよう少し待ってから確認する。
if (( INITIAL_DELAY > 0 )); then
  sleep "$INITIAL_DELAY"
fi

for (( attempt = 1; attempt <= ATTEMPTS; attempt++ )); do
  ok=true
  for url in "${url_list[@]}"; do
    if ! check_url "$url"; then
      echo "Attempt ${attempt}/${ATTEMPTS} failed." >&2
      ok=false
      break
    fi
  done

  if [[ "$ok" == "true" ]]; then
    echo "Health check passed on attempt ${attempt}/${ATTEMPTS}"
    exit 0
  fi

  if (( attempt < ATTEMPTS )); then
    sleep "$INTERVAL"
  fi
done

echo "::error::Health check failed after ${ATTEMPTS} attempts." >&2
exit 1
