#!/usr/bin/env bash
set -euo pipefail

# ビルド済み Worker の本番シークレット展開・D1 migration・cf deploy --prebuilt を実行する。
: "${OP_SERVICE_ACCOUNT_TOKEN:?}"
: "${ENV_FILE:=.env.deploy}"

worker_config=".cloudflare/output/v1/workers/default/worker.config.json"

cf() {
  op run --env-file="$ENV_FILE" -- env -u OP_SERVICE_ACCOUNT_TOKEN pnpm exec cf "$@"
}

extract_d1_database_ids() {
  local config_path="$1"
  jq -er '
    [.env | to_entries[] | select(.value.type == "d1") | .value.id]
    | if length == 0 then error("No D1 database found in worker.config.json")
      elif any(type != "string" or length == 0) then error("Invalid D1 database id in worker.config.json")
      else .[]
      end
  ' "$config_path"
}

worker_name=$(jq -er '.name | strings | select(length > 0)' "$worker_config")
if [[ ! "$worker_name" =~ ^[a-z0-9_][a-z0-9_-]*$ ]]; then
  echo "::error::invalid Worker name in worker.config.json: ${worker_name}" >&2
  exit 1
fi

# シークレットと任意の Access 参照を先に検証する（失敗時は DB・Worker を触らず止める）。
secrets=""
if jq -e '.scripts["env:production"]' package.json >/dev/null 2>&1; then
  secrets=$(pnpm --silent run env:production)
elif [[ -f .env.production ]]; then
  secrets=$(op inject -i .env.production)
fi

if [[ -n "${ACCESS_ENV_FILE:-}" ]]; then
  op run --env-file="$ACCESS_ENV_FILE" -- true
fi

# D1 を使うアプリはビルド成果物の UUID へ migration を適用する。
if [[ -n "${D1_MIGRATIONS_DIR:-}" ]]; then
  dir="${D1_MIGRATIONS_DIR%/}"
  pattern="${dir}/*/migration.sql"
  compgen -G "$pattern" >/dev/null || pattern="${dir}/*.sql"
  database_ids=$(extract_d1_database_ids "$worker_config")
  while IFS= read -r database_id; do
    cf d1 migrations apply "$database_id" \
      --dir "$dir" \
      --pattern "$pattern" \
      < /dev/null
  done <<< "$database_ids"
fi

# Version History の message はリンクにならないので、コピーして開ける PR の URL にする。
tag=$(git rev-parse --short HEAD)
message=$(git log -1 --format=%s | sed -E "s|\\(#([0-9]+)\\)\$|(https://github.com/${GITHUB_REPOSITORY}/pull/\\1)|")

if [[ -n "$secrets" ]]; then
  printf '%s\n' "$secrets" |
    cf deploy \
      --prebuilt \
      --secrets-file=/dev/stdin \
      --tag="$tag" \
      --message="$message"
else
  cf deploy \
    --prebuilt \
    --tag="$tag" \
    --message="$message"
fi

printf 'worker-name=%s\n' "$worker_name" >> "$GITHUB_OUTPUT"
