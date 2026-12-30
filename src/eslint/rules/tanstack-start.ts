import tanstackStartPlugin from "@tanstack/eslint-plugin-start";
import { defineConfig } from "eslint/config";
import { GLOB_TS, GLOB_TSX } from "../utils/globs";
import { name } from "../utils/name";

/**
@returns `@tanstack/eslint-plugin-start`

全 rule が TypeScript の型情報を必要とするため、projectService が有効な TS / TSX のみを対象にする。

@see https://github.com/TanStack/router/tree/main/packages/eslint-plugin-start
*/
export function _tanstackStart() {
  return defineConfig(
    // 要素が増えても落とさないよう配列のまま扱う。upstream は name を持たない。
    tanstackStartPlugin.configs["flat/recommended"].map((config) => ({
      ...config,
      files: [GLOB_TS, GLOB_TSX],
      name: name("tanstack-start"),
    })),
  );
}
