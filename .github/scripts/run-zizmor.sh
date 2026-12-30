#!/usr/bin/env bash
set -euo pipefail

config_path=".github/zizmor.yaml"
if [[ ! -f "${config_path}" ]]; then
  if [[ "${REPO_PRIVATE:-false}" == "true" ]]; then
    config_path="${RUNNER_TEMP}/workflows/.github/zizmor-private.yaml"
  else
    config_path="${RUNNER_TEMP}/workflows/.github/zizmor.yaml"
  fi
fi

uvx --from "zizmor==${ZIZMOR_VERSION}" zizmor --persona auditor --config "${config_path}" .
