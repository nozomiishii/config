#!/usr/bin/env bash
set -euo pipefail

# Git 管理下の .md を集める（外部スキルなどシンボリックリンク先は除外）
files=()
while IFS= read -r -d '' file; do
  if [[ -f "${file}" && ! -L "${file}" ]]; then
    files+=("${file}")
  fi
done < <(git ls-files -z '*.md')

if (( ${#files[@]} == 0 )); then
  exit 0
fi

# 呼び出し側の remark-cli と .remarkrc.js で検証し、.remarkignore 対象ファイルでのエラーを防ぐ
pnpm exec remark --silently-ignore --no-stdout --quiet -- "${files[@]}"
