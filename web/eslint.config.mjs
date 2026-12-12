import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // アンダースコア接頭辞の引数・変数・分割代入残余は意図的な未使用として扱う
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  // 保存用ハッシュの対象。生成元が付けた先頭コメントを削除せずに検査する。
  {
    files: [
      "src/data/laws/egov-verified-corpus.generated.ts",
      "src/data/laws/egov-verified-excerpts.generated.ts",
    ],
    linterOptions: { reportUnusedDisableDirectives: "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next.bak/**",
    ".cache/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
    "public/mediapipe/vision_*", // Vendored MediaPipe runtime from the npm package.
  ]),
]);

export default eslintConfig;
