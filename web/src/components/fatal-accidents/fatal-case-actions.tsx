import type { ReactNode } from "react";
import { TransientChatLink } from "@/components/home-safety-cockpit/transient-chat-link";
import { KyHandoffLink } from "@/components/ky-handoff-link";
import type { KySafeAccidentType } from "@/lib/ky/handoff";

const accidentTypes: Readonly<Record<string, KySafeAccidentType>> = {
  "墜落、転落": "fall",
  "はさまれ、巻き込まれ": "caught",
  "交通事故（道路）": "traffic",
  "交通事故（その他）": "traffic",
  "崩壊、倒壊": "collapse",
  "飛来、落下": "falling-object",
  "火災": "fire-explosion",
  "爆発": "fire-explosion",
  "感電": "electric-shock",
  "有害物等との接触": "chemical",
};

export function FatalCaseActions({
  item, children,
}: {
  item: { id: string; type: string | null; industry: string | null };
  children?: ReactNode;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 text-xs">
      <TransientChatLink
        question={`${item.industry ?? ""}の${item.type ?? "災害"}を防ぐための労働安全衛生法上の措置と関連条文は？`}
        className="ui-press inline-flex min-h-11 items-center font-semibold text-blue-700 hover:underline"
      >
        AIに対策を質問 →
      </TransientChatLink>
      {children}
      <KyHandoffLink
        handoff={{
          source: "accident",
          accidentId: item.id,
          accidentType: accidentTypes[item.type ?? ""] ?? "unknown",
        }}
        className="ui-press inline-flex min-h-11 items-center font-semibold text-emerald-700 hover:underline"
      >
        KYを新規作成 →
      </KyHandoffLink>
    </div>
  );
}
