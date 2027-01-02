#!/usr/bin/env bash
set -euo pipefail

# main へ取り込み済みの D1 migration SQL を書き換えていないか確認する。
# 本番の cf d1 migrations apply はファイル名だけで適用済みかを判定するため、
# 既存ファイルを書き換えても本番へ再適用されずスキーマずれが起きる。
# drizzle-kit 側に書き換え検知が入ったら置き換えを検討する: https://github.com/nozomiishii/dev/issues/3277
: "${D1_MIGRATIONS_DIR:?D1_MIGRATIONS_DIR is required}"

if ! git rev-parse --verify --quiet HEAD^1 >/dev/null; then
  exit 0
fi

dir="${D1_MIGRATIONS_DIR%/}"
changed=$(
  git diff --name-only --diff-filter=a HEAD^1 HEAD -- \
    "${dir}/*/migration.sql" \
    "${dir}/*.sql"
)

if [[ -n "$changed" ]]; then
  echo "::error::Merged D1 migration files must not be modified, deleted, or renamed. Add a new migration instead."
  echo "$changed"
  exit 1
fi
