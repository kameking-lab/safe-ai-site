// @vitest-environment node
import { readFileSync } from "node:fs";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { proxy } from "../proxy";
import { ADSENSE_ACCOUNT_META } from "./adsense-account";

const apex = "anzen-ai-portal.jp";

function route(host: string, path: string) {
  return unstable_getResponseFromNextConfig({
    url: `https://${host}${path}`,
    headers: { host },
    nextConfig,
  });
}

describe("public/ads.txt", () => {
  it("matches the publisher in the site's AdSense metadata", () => {
    const publisher = ADSENSE_ACCOUNT_META.replace(/^ca-/, "");
    expect(readFileSync("public/ads.txt", "utf8").trimEnd()).toBe(
      `google.com, ${publisher}, DIRECT, f08c47fec0942fa0`,
    );
  });

  it.each([apex, `www.${apex}`])("allows anonymous requests on %s", async (host) => {
    const response = await route(host, "/ads.txt");
    expect(response.status).toBe(200);
    expect(response.headers.has("x-middleware-rewrite")).toBe(false);
    const result = proxy(new NextRequest(`https://${host}/ads.txt`));
    expect(result.headers.get("x-middleware-next")).toBe("1");
  });

  it.each(["/", "/tools/example?q=1", "/adsXtxt", "/ads.txt.bak", "/other/ads.txt"])(
    "keeps the apex redirect for %s",
    async (path) => {
      const response = await route(apex, path);
      expect(response.status).toBe(301);
      expect(response.headers.get("location")).toBe(`https://www.${apex}${path}`);
    },
  );
});
