import { expect, test } from "@playwright/test";

test("短い画面でも共有先を操作でき、Escapeで元のボタンに戻る", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 360 });
  await page.goto("/features");
  const trigger = page.getByRole("button", { name: "シェアメニューを開く" });
  await expect(trigger).toBeVisible({ timeout: 30_000 });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "シェアメニュー" });
  await expect(dialog.getByRole("button", { name: "閉じる" })).toBeFocused();
  const copy = dialog.getByRole("button", { name: "URLをコピー" });
  await copy.focus();
  await expect(copy).toBeInViewport({ ratio: 1 });
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
