import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("delivery UI fail-closed copy", () => {
  it.each([
    ["notifications", join("notifications", "page.tsx")],
    ["newsletter", join("newsletter", "page.tsx")],
  ])("keeps registration and unused notification controls off %s", (_name, relative) => {
    const source = readFileSync(join(process.cwd(), "src", "app", "(main)", relative), "utf8");
    expect(source).toContain("新規登録はできません");
    expect(source).not.toMatch(/NewsletterPanel|SubscribeForm|PushSubscribePanel|NotificationSettingsPanel/);
    expect(source).not.toContain("運用確認中");
  });
});
