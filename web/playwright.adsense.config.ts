import { readFileSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// 開発・Preview では広告を出さないため、ローカルの本番ビルド専用に分離する。
const port = process.env.PLAYWRIGHT_PORT ?? "3315";
const baseURL = `http://127.0.0.1:${port}`;
const publisher = readFileSync("public/ads.txt", "utf8").match(/^google\.com,\s*(pub-\d+),\s*DIRECT,/m)?.[1];
if (!publisher) throw new Error("ads.txt に公開者 ID がありません");

export default defineConfig({
  testDir: "./e2e-adsense",
  use: { baseURL, serviceWorkers: "block" },
  webServer: {
    command: `npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    env: {
      VERCEL_ENV: "production",
      NEXT_PUBLIC_ADSENSE_PUB_ID: `ca-${publisher}`,
      CSP_STRICT_ENFORCEMENT_VERIFIED: "true",
    },
  },
});
