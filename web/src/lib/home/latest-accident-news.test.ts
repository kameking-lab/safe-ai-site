import { describe, expect, it } from "vitest";
import type { LaborRssItem } from "@/lib/signage/parse-labor-rss";
import { selectHomeLatestAccidentReports } from "./latest-accident-news";

const NOW = new Date("2026-07-31T12:00:00+09:00").getTime();
const rss = (
  title: string,
  date: string,
  suffix: string,
): LaborRssItem => ({
  title,
  link: `https://news.google.com/rss/articles/${suffix}`,
  pubDate: new Date(date).toUTCString(),
});

describe("selectHomeLatestAccidentReports", () => {
  it("shows recent domestic fatal reports in publication order with explicit unverified provenance", () => {
    const reports = selectHomeLatestAccidentReports(
      [
        rss(
          "工事現場で作業員が転落し死亡 愛知県 - 中日新聞Web",
          "2026-07-30T10:00:00+09:00",
          "a",
        ),
        rss(
          "補修工事の警備員がトラックにはねられ死亡 福島県 - 福島テレビ",
          "2026-07-28T10:00:00+09:00",
          "c",
        ),
      ],
      NOW,
      3,
    );

    expect(reports.map((report) => report.publisher)).toEqual([
      "中日新聞Web",
      "福島テレビ",
    ]);
    expect(reports.every((report) => report.verification === "reported-unverified")).toBe(true);
    expect(reports[0]?.industry).toContain("建設業");
    expect(reports[0]?.accidentType).toContain("墜落・転落");
    expect(reports[1]?.accidentType).toContain("交通事故");
  });

  it("excludes stale, future, foreign, commentary, and non-incident items", () => {
    const reports = selectHomeLatestAccidentReports(
      [
        rss(
          "建設現場で作業員が死亡 コソボ - kossev.info",
          "2026-07-30T10:00:00+09:00",
          "foreign",
        ),
        rss(
          "ハイフォン市の工場で作業員が重傷 ベトナム - 地方紙",
          "2026-07-30T10:00:00+09:00",
          "haiphong",
        ),
        rss(
          "大阪府の工場で従業員が重傷 - 地方紙",
          "2026-07-30T10:00:00+09:00",
          "injury",
        ),
        rss(
          "工事現場で作業員が死亡 - 地方紙",
          "2026-07-30T10:00:00+09:00",
          "location-unconfirmed",
        ),
        rss(
          "死亡災害 リスクアセスメントの重点点検を - 労働新聞社",
          "2026-07-30T10:00:00+09:00",
          "commentary",
        ),
        rss(
          "工事現場で作業員が転落し死亡 - 地方紙",
          "2026-07-01T10:00:00+09:00",
          "stale",
        ),
        rss(
          "工場で従業員が重傷 - 地方紙",
          "2026-08-02T10:00:00+09:00",
          "future",
        ),
      ],
      NOW,
      4,
    );

    expect(reports).toEqual([]);
  });

  it("excludes prosecution, judgment, lawsuit, aggregate, and administrative follow-up headlines", () => {
    const reports = selectHomeLatestAccidentReports(
      [
        rss(
          "ビル鉄骨落下2人死亡、工事現場監督らを書類送検 - 経済紙",
          "2026-07-30T11:00:00+09:00",
          "prosecution",
        ),
        rss(
          "労災で重傷の作業員、一審から一転して高裁で逆転勝訴 - 法律媒体",
          "2026-07-30T10:00:00+09:00",
          "judgment",
        ),
        rss(
          "建設業での労災死亡事故すでに3件 労働局が業界に緊急要請 - 地方紙",
          "2026-07-30T09:00:00+09:00",
          "request",
        ),
        rss(
          "工事現場で足場から作業員が転落し死亡 岐阜県 - 地方テレビ",
          "2026-07-30T08:00:00+09:00",
          "incident",
        ),
      ],
      NOW,
      10,
    );

    expect(reports.map((report) => report.title)).toEqual([
      "工事現場で足場から作業員が転落し死亡 岐阜県",
    ]);
  });

  it("deduplicates reports that describe the same event", () => {
    const reports = selectHomeLatestAccidentReports(
      [
        rss(
          "川崎のクレーン解体事故で41歳作業員の遺体を発見 - 媒体A",
          "2026-07-30T12:00:00+09:00",
          "same-a",
        ),
        rss(
          "川崎クレーン解体事故、41歳の作業員遺体を発見 - 媒体B",
          "2026-07-30T11:00:00+09:00",
          "same-b",
        ),
      ],
      NOW,
      3,
    );

    expect(reports).toHaveLength(1);
  });

  it("国内で働く外国籍労働者の死亡事故は国籍だけで除外しない", () => {
    const reports = selectHomeLatestAccidentReports([
      rss("大阪府の工事現場でベトナム人作業員が死亡 - 地方紙", "2026-07-30T10:00:00+09:00", "domestic-worker"),
    ], NOW, 3);
    expect(reports).toHaveLength(1);
  });
});

it("掲載判定時点から直近14日の両端を含み、少しでも未来の公表日時を除外する", () => {
  const title = "工事現場で作業員が転落し死亡 愛知県 - 中日新聞Web";
  const count = (ms: number) => selectHomeLatestAccidentReports(
    [rss(title, new Date(ms).toISOString(), "boundary")], NOW,
  ).length;
  const start = NOW - 14 * 86_400_000;
  expect(count(start - 1000)).toBe(0);
  expect(count(start)).toBe(1);
  expect(count(NOW)).toBe(1);
  expect(count(NOW + 1000)).toBe(0);
});
