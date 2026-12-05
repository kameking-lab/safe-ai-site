import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_OPERATOR } from "./lib/public-operator";

const guardScript = resolve(
  process.cwd(),
  "scripts/audit/public-identity-guard.mjs",
);

describe("公開画面の権威・監修表示境界", () => {
  it(
    "recursively scans source, public assets, Office files, and metadata",
    () => {
      expect(() =>
        execFileSync(process.execPath, [guardScript], {
          cwd: process.cwd(),
          encoding: "utf8",
          stdio: "pipe",
        }),
      ).not.toThrow();
    },
    // This scans the entire repository plus PDF/Office assets. Concurrent
    // Windows builds exceeded 30s during SEC3; keep every assertion enabled.
    90_000,
  );

  it("uses the approved operator and qualification without a registration number", () => {
    const byline = readFileSync(
      resolve(process.cwd(), "src/components/SupervisorByline.tsx"),
      "utf8",
    );
    const privateRegistration = ["260", "022"].join("");
    expect(byline).toContain("運営・開発・監修：${PUBLIC_OPERATOR}");
    expect(PUBLIC_OPERATOR).toMatch(/^\p{Script=Han}{2} \p{Script=Han}{2}（労働安全コンサルタント）$/u);
    expect(PUBLIC_OPERATOR).not.toContain(privateRegistration);
  });

  it("publishes article authors as the editorial Organization, not a Person", () => {
    const jsonLd = readFileSync(
      resolve(process.cwd(), "src/components/json-ld.tsx"),
      "utf8",
    );
    const personType = ["@type", "Person"].join('\": \"');
    expect(jsonLd).not.toContain(personType);
    expect(jsonLd).toContain("author: PUBLISHER_REF");
  });
});
