#!/usr/bin/env bash
set -euo pipefail

pr_title=$(gh pr view "${PR_NUMBER}" --repo "${REPO}" --json title --jq .title)

# 呼び出し側の package.json に入った @commitlint/cli と設定ファイルをそのまま実行する
printf '%s' "${pr_title}" | env -u GH_TOKEN pnpm exec commitlint \
  --help-url https://github.com/nozomiishii/config \
  --verbose
