import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FatalAccidentsFilter } from "../fatal-accidents/fatal-accidents-filter";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

// The latest-report list lives in a client component so the iOS app can refresh it.
const source = ["page.tsx", "latest-news-client.tsx"]
  .map((file) => readFileSync(resolve(process.cwd(), "src/app/(main)/accident-news", file), "utf8"))
  .join(String.fromCharCode(10));
const fatalSource = readFileSync(
  resolve(process.cwd(), "src/app/(main)/fatal-accidents/page.tsx"),
  "utf8",
);
const filterSource = readFileSync(
  resolve(process.cwd(), "src/app/(main)/fatal-accidents/fatal-accidents-filter.tsx"),
  "utf8",
);
const browserSource = readFileSync(
  resolve(process.cwd(), "src/app/(main)/fatal-accidents/fatal-accidents-browser.tsx"),
  "utf8",
);

describe("事故速報と死亡事故データベースの役割分離", () => {
  it("/accident-news は報道ベース速報をserver renderし、媒体と確認状態を表示する", () => {
    expect(source).toContain("buildLegacyFatalAccidentsRedirect(await searchParams)");
    expect(source).toContain("permanentRedirect(legacyRedirect)");
    expect(source).toContain("await loadHomeLatestAccidentNews()");
    expect(source).toContain("国内の死亡事故速報");
    expect(source).toContain("report.publishedAt");
    expect(source).toContain("report.publisher");
    expect(source).toContain("報道・内容未確認");
    expect(source).toContain("公表日時は記事の掲載日時であり、事故発生日ではありません");
    expect(source).toContain("報道媒体：{report.publisher}");
    expect(source).toContain('<time dateTime={report.publishedAt}>');
    expect(source).not.toContain("{report.summary}");
    expect(source.match(/報道・内容未確認/g)).toHaveLength(1);
    expect(source).toContain('href="/fatal-accidents"');
    expect(source).not.toContain("SERIOUS_CASES_META");
  });

  it("/fatal-accidents は死亡災害検索をserver HTMLで返す", () => {
    expect(fatalSource).toContain("const resolvedSearchParams = await searchParams");
    expect(fatalSource).toContain("<Suspense fallback={<FatalAccidentsResultsFallback />}>");
    expect(fatalSource).toContain("await FatalAccidentResults({");
    expect(fatalSource).toContain("死亡事故データベース");
    expect(fatalSource).toContain("<FatalAccidentsBrowser");
    expect(browserSource).toContain("<FatalAccidentsFilter");
    const html = renderToStaticMarkup(createElement(FatalAccidentsFilter, {
      options: { industries: [], types: [], years: [] },
      selected: { industry: "", type: "", year: "", q: "" },
      keyword: "", pending: false,
      onKeywordChange: vi.fn(), onKeywordSearch: vi.fn(), startTransition: vi.fn(),
    }));
    const doc = new DOMParser().parseFromString(html, "text/html");
    const form = doc.querySelector('form[action="/fatal-accidents"][method="get"]');
    expect(form?.querySelector('button[type="submit"][data-primary-action="true"]')).toBeTruthy();
    expect(Array.from(form!.querySelectorAll("select"), (select) => select.name)).toEqual(["industry", "type", "year"]);
    expect(form!.querySelector('input[name]')).toBeNull();
    expect(doc.querySelector("noscript")).toBeTruthy();
    expect(filterSource).not.toContain('params.set("q"');
    expect(fatalSource).not.toContain("<TaskPageIntro");
  });

  it("公式データと集約した注意事項だけを短く案内する", () => {
    expect(fatalSource).toContain("SERIOUS_CASES_META.sources.map");
    expect(fatalSource).toContain("<UsageNotesLink");
    expect(fatalSource).not.toContain("公式検索への自動引継ぎ: 停止中");
    expect(fatalSource).not.toContain("出典・公式データ・取り扱い");
  });
});
