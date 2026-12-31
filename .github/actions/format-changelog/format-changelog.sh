#!/usr/bin/env bash
set -euo pipefail

# Release PR が作成・更新されなかった実行では何もせず終える
if [[ -z "${RELEASE_PRS_JSON:-}" || "${RELEASE_PRS_JSON}" == "[]" ]]; then
  exit 0
fi

# release-please の prs 出力（JSON 配列）から対象 PR の head ブランチ名を重複なく取り出して検証する
branches=()
while IFS= read -r branch; do
  if [[ -n "${branch}" ]]; then
    git check-ref-format --branch "${branch}" >/dev/null
    branches+=("${branch}")
  fi
done < <(
  env -u GH_TOKEN node -e '
    const prs = JSON.parse(process.env.RELEASE_PRS_JSON || "[]");
    const unique = [...new Set(prs.map((pr) => pr?.headBranchName).filter(Boolean))];
    for (const name of unique) {
      console.log(name);
    }
  '
)

if (( ${#branches[@]} == 0 )); then
  exit 0
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
gh_bin="$(command -v gh)"

# self-hosted runner の ~/.gitconfig を汚さないよう、著者情報と認証ヘルパーをリポジトリローカルに設定する
git config --local user.name "nozomiishii-ci[bot]"
git config --local user.email "nozomiishii-ci[bot]@users.noreply.github.com"
git config --local credential.helper ""
git config --local --add credential.helper "!\"${gh_bin}\" auth git-credential"

for branch in "${branches[@]}"; do
  # 対象の Release PR ブランチを取得して切り替える
  git fetch --depth=1 origin "${branch}"
  git checkout -B "${branch}" FETCH_HEAD

  # Git 管理下の CHANGELOG.md を集める（モノレポの各パッケージ配下を含み、シンボリックリンクは除外）
  files=()
  while IFS= read -r -d '' file; do
    if [[ ( "${file}" == "CHANGELOG.md" || "${file}" == */CHANGELOG.md ) && -f "${file}" && ! -L "${file}" ]]; then
      files+=("${file}")
    fi
  done < <(git ls-files -z '*.md')

  if (( ${#files[@]} == 0 )); then
    continue
  fi

  # PR 内の lockfile 変更と整合させたうえで、GitHub App トークンを隔離してルート依存のみ導入する
  env -u GH_TOKEN pnpm install --frozen-lockfile --ignore-scripts --filter .

  pkg_json="node_modules/@nozomiishii/config/package.json"
  if [[ ! -f "${pkg_json}" ]]; then
    # nozomiishii/config 自身は remark-gfm を直接 dependencies に持つ
    pkg_json="package.json"
  fi
  remark_gfm=$(
    env -u GH_TOKEN node --input-type=module -e '
      import { realpathSync } from "node:fs";
      import { createRequire } from "node:module";
      const req = createRequire(realpathSync(process.argv[1]));
      try {
        console.log(req.resolve("remark-gfm"));
      } catch {
        console.error("Failed to resolve remark-gfm from " + process.argv[1] + ". Install @nozomiishii/config or remark-gfm in root dependencies.");
        process.exit(1);
      }
    ' "${pkg_json}"
  )

  # remark で箇条書き記号・空行を整形し、unwrap-strong.js で太字ノードを平文へ展開する
  env -u GH_TOKEN pnpm exec remark \
    --no-config \
    --use "${remark_gfm}" \
    --use "${script_dir}/unwrap-strong.js" \
    --setting 'bullet:"-"' \
    --setting 'emphasis:"_"' \
    --output \
    --quiet \
    -- "${files[@]}"

  # 整形差分が出たときだけコミットを追加して Release PR ブランチへ push する
  git add -- "${files[@]}"
  if git diff --cached --quiet; then
    echo "No CHANGELOG.md changes on ${branch}"
    continue
  fi

  git commit -m "chore: format CHANGELOG.md" --no-verify
  git push origin "HEAD:${branch}"
done
