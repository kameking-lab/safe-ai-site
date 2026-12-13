import { expect, test } from "@playwright/test";

const calendar = "/site-records/calendar";
const cases = [
  { months: [2, 3], href: "/strategy/plan-generator", status: "計画の自動作成は停止中", link: "編集方針を見る", target: "/about/quality", heading: "編集方針" },
  { months: [4, 9], href: "/health-checkup-scheduler", status: "健診の判定・印刷は停止中", link: "検証状況を見る", target: "/health-checkup-scheduler", heading: "期限計算の再検証中" },
  { months: [5], href: "/heat-illness-prevention/acclimatization", status: "暑熱順化の計画ツールは停止中", link: "熱中症対策を見る", target: "/heat-illness-prevention", heading: "職場の熱中症対策" },
  { months: [7], href: "/heat-illness-prevention/log", status: "WBGT記録簿は停止中", link: "熱中症対策を見る", target: "/heat-illness-prevention", heading: "職場の熱中症対策" },
];

for (const entry of cases) {
  test(`年間予定と今月のチェック欄が実際の案内先を示す ${entry.href}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, entry.months[0] - 1, 10, 12));
    await page.goto(calendar);
    for (const month of entry.months) {
      const card = page.locator("main section").filter({ has: page.getByRole("heading", { level: 3, name: `${month}月`, exact: true }) });
      await expect(card).toContainText(entry.status);
      await expect(card.getByRole("link", { name: entry.link })).toHaveAttribute("href", entry.href);
    }

    const current = page.locator("#this-month");
    await expect(current).toContainText(entry.status);
    const link = current.getByRole("link", { name: entry.link });
    await expect(link).toHaveAttribute("href", entry.href);
    await expect(link).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await link.click();
    await expect(page).toHaveURL(entry.target);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(entry.heading);
  });
}

test("健診の旧記録を期限判定に使わず、今月の予定とチェック履歴を保つ", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 3, 10, 12));
  const task = "定期健康診断の年間計画";
  const legacy = JSON.stringify({ "general-periodic": "2024-01-01" });
  await page.goto(calendar);
  await page.evaluate(({ task, legacy }) => {
    localStorage.setItem("safe-ai:induction-list:v1", JSON.stringify([{ id: "test", date: "2026-04-01" }]));
    localStorage.setItem("safe-ai:hc-tracker:v1:test", legacy);
    localStorage.setItem("safe-ai:calendar-done:v1", JSON.stringify({ "2026-04": [task] }));
  }, { task, legacy });
  await page.goto("/site-records");
  const panel = page.locator("main section").filter({ hasText: "今月の予定（年間カレンダーより）" });
  await expect(panel).toBeVisible();
  await expect(panel).not.toContainText(/健診の期限超過|健診の期限間近|2025-01-01/);
  await expect(panel).toContainText("健診の期限は集計対象外");
  const reminder = panel.getByRole("link", { name: new RegExp(task) });
  await expect(reminder).toContainText("健診の判定・印刷は停止中");
  await expect(reminder).toContainText("検証状況を見る");
  await expect(reminder).toHaveAttribute("href", "/health-checkup-scheduler");
  expect(await page.evaluate(() => localStorage.getItem("safe-ai:hc-tracker:v1:test"))).toBe(legacy);

  await panel.getByRole("link", { name: "カレンダーで全予定" }).click();
  const checkbox = page.getByRole("checkbox", { name: task, exact: true });
  await expect(checkbox).toBeChecked();
  await checkbox.uncheck();
  await page.reload();
  await expect(checkbox).not.toBeChecked();
});
