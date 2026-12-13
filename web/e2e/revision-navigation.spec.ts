import { expect, test, type Page } from "@playwright/test";
import type { LawRevision } from "../src/lib/types/domain";

async function openList(page: Page, query = "") {
  const response = page.waitForResponse((res) => new URL(res.url()).pathname === "/api/revisions");
  await page.goto("/laws" + query);
  const { revisions }: { revisions: LawRevision[] } = await (await response).json();
  const list = page.getByRole("region", { name: "法改正一覧" });
  await expect(list).toBeVisible();
  return { list, revisions };
}

test("法改正の全件をカードに表示した施行日で並べ替える", async ({ page }) => {
  const { list, revisions } = await openList(page);
  const more = list.getByRole("button", { name: /^もっと見る/ });
  if (await more.isVisible()) await more.click();
  const dates = revisions.map((r) => r.enforcement_date).filter(Boolean).sort();
  const displayed = () => list.locator("li time").evaluateAll((els) => els.map((el) => el.getAttribute("datetime")));
  expect(await displayed()).toEqual([...dates].reverse());
  await list.getByText("詳しく絞り込む").click();
  await list.getByRole("button", { name: "古い順" }).click();
  await expect.poll(displayed).toEqual(dates);
});

test("施行年と公布年を区別し、片側の年を消すとその制限だけ外れる", async ({ page }) => {
  const { list, revisions } = await openList(page);
  const item = revisions.find((r) => r.enforcement_date && r.publication_date &&
    r.enforcement_date.slice(0, 4) !== r.publication_date.slice(0, 4))!;
  const card = page.locator("#rev-" + item.id);
  await list.getByRole("textbox", { name: "キーワード" }).fill(item.title);
  const year = item.enforcement_date!.slice(0, 4);
  const end = list.getByLabel("終了年");
  await end.fill(year);
  await list.getByLabel("開始年").fill(year);
  await expect(card).toBeAttached();
  await list.getByLabel("年の基準").selectOption({ label: "公布年" });
  await expect(card).toHaveCount(0);
  await list.getByLabel("開始年").fill("");
  await expect(card).toBeAttached();
  await end.fill("");
  await expect(end).toHaveValue("");
  await expect(card).toBeAttached();
});

test("全解除で年・施行状況・業種・条文をまとめて外し、再読込後も残さない", async ({ page }) => {
  const { list } = await openList(page, "?status=upcoming&industries=construction&articles=石綿&sort=asc");
  await expect(list.getByText("事故事例から関連法令を絞り込み中")).toBeVisible();
  await list.getByRole("spinbutton").last().fill("1");
  await list.getByRole("button", { name: "条件を全て解除して再検索" }).click();
  await expect(page).toHaveURL(/\/laws\?sort=asc$/);
  await expect(list.locator("li[id^=rev-]").first()).toBeVisible();
  await page.reload();
  await expect(list.locator("li[id^=rev-]").first()).toBeVisible();
  await expect(list.getByText("事故事例から関連法令を絞り込み中")).toHaveCount(0);
});

test("詳細に表示した改正名と算用数字の法令番号で検索し、収録要点を開いても条件を保つ", async ({ page }) => {
  const { list } = await openList(page);
  const card = list.locator('li[id^=rev-]').filter({ has: page.locator('a[href$="001736042.pdf"]') });
  const more = list.getByRole("button", { name: /^もっと見る/ });
  if (await more.isVisible()) await more.click();
  await card.locator("summary").click();
  const title = await card.locator("details p").first().innerText();
  const search = list.getByRole("textbox", { name: "キーワード" });
  await search.fill(title);
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: "収録要点を見る" }).click();
  const panel = page.getByRole("region", { name: "収録要点" });
  await expect(panel).toContainText("解説は未収録");
  await expect(panel.getByRole("heading", { name: "収録要点" })).toBeInViewport();
  await expect(search).toHaveValue(title);
  await page.getByRole("button", { name: "法改正一覧" }).click();
  await expect(search).toHaveValue(title);
  await expect(card.locator("details")).toHaveAttribute("open", "");
});

test("要点の個別リンクで指定した法令を開く", async ({ page }) => {
  const { revisions } = await openList(page);
  const item = revisions.at(-1)!;
  await page.goto("/laws?tab=summary#rev-" + item.id);
  const panel = page.getByRole("region", { name: "収録要点" });
  await expect(panel).toContainText(item.title);
  await expect(panel.getByRole("heading", { name: "収録要点" })).toBeInViewport();
});

test("先に選んだ改正の応答が遅れても、次の法令の要点と入れ替わらない", async ({ page }) => {
  const { list, revisions } = await openList(page);
  const first = revisions[0];
  const next = revisions.find((r) => r.revisionNumber !== first.revisionNumber && r.enforcement_date)!;
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => { release = resolve; });
  const url = "**/api/summaries?revisionId=" + first.id;
  await page.route(url, async (route) => {
    await blocked;
    await route.continue();
  });
  const choose = async (item: LawRevision) => {
    await list.getByRole("textbox", { name: "キーワード" }).fill(item.title);
    const card = list.locator("#rev-" + item.id);
    await card.locator("summary").click();
    await card.getByRole("button", { name: "収録要点を見る" }).click();
  };
  const started = page.waitForRequest(url);
  await choose(first);
  await started;
  await choose(next);
  const panel = page.getByRole("region", { name: "収録要点" });
  await expect(panel).toContainText(next.title);
  const text = await panel.innerText();
  const finished = page.waitForResponse(url);
  release();
  await (await finished).finished();
  await page.waitForLoadState("networkidle");
  await expect(panel).toHaveText(text, { useInnerText: true });
});
