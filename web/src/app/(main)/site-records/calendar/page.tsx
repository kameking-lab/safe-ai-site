import type { Metadata } from "next";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { SafetyCalendarClient } from "./safety-calendar-client";

const _title = "年間 安全衛生カレンダー｜全国安全週間・労働衛生週間・季節リスク・毎月の法定義務を一覧";
const _desc =
  "全国安全週間（7月）・全国労働衛生週間（10月）・年末年始無災害運動、季節ごとの災害リスク（熱中症・凍結等）、毎月の安全衛生委員会・パトロール・KYなどを月別に一覧化。今月やるべき安全衛生の活動が一目で分かり、各ツールへワンタップで進めます。無料・登録不要。";

export const metadata: Metadata = {
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/calendar" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl("年間 安全衛生カレンダー"), width: 1200, height: 630 }],
  },
};

export const revalidate = 86400;

export default function SafetyCalendarPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd name="年間 安全衛生カレンダー" description={_desc} path="/site-records/calendar" />
      <h1 className="text-2xl font-black text-slate-950 dark:text-white sm:text-3xl">年間 安全衛生カレンダー</h1>
      <div className="mt-3">
        <SafetyCalendarClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">月の予定を現場の段取りに落とす</h2>
        <p>今月の欄で季節の危険を拾い、工程表で影響を受ける作業日を探します。準備に時間がかかるものは前月の予定にも書き込みます。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          屋外の搬入が暑い時期に重なるなら、搬入担当が休憩場所と移動経路を下見し、朝礼で案内できるよう現場図に記入します。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">予定より早く暑くなったら？</summary>
          <p>掲載月は計画の目安です。実際の暑さや作業の負担を見て対策を前倒しし、翌月の欄にも準備漏れがないか目を通します。</p>
        </details>
      </section>
    </PageContainer>
  );
}
