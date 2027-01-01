#!/usr/bin/env bash
set -euo pipefail

# 指定した Worker を 1 つ前の deployment（直前の版）へ戻す。
: "${OP_SERVICE_ACCOUNT_TOKEN:?}"
: "${WORKER:?}"
: "${ENV_FILE:=.env.deploy}"

if [[ ! "$WORKER" =~ ^[a-z0-9_][a-z0-9_-]*$ ]]; then
  echo "::error::invalid Worker name: ${WORKER}" >&2
  exit 1
fi

cf() {
  op run --env-file="$ENV_FILE" -- env -u OP_SERVICE_ACCOUNT_TOKEN pnpm exec cf "$@"
}

deployments_json=$(cf workers deployments list --worker "$WORKER" --per-page 2)
prev_versions=$(
  jq -ce '
    .deployments[1].versions
    | select(type == "array" and length > 0)
    | map({version_id, percentage})
  ' <<< "$deployments_json"
) || {
  echo "::error::Previous deployment not found for ${WORKER}; skipping rollback." >&2
  exit 1
}

run_url=""
if [[ -n "${GITHUB_REPOSITORY:-}" && -n "${GITHUB_RUN_ID:-}" ]]; then
  run_url=" (https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID})"
fi

rollback_body=$(
  jq -cn \
    --argjson versions "$prev_versions" \
    --arg message "auto rollback: health check failed${run_url}" \
    '{strategy: "percentage", versions: $versions, annotations: {"workers/message": $message}}'
)

echo "::warning::Rolling back ${WORKER} to previous deployment..." >&2
cf workers deployments create \
  --worker "$WORKER" \
  --bypass-deployment-checks \
  --body "$rollback_body"
