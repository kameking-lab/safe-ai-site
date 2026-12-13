import { MessageCircle } from "lucide-react";
import type { LawArticle } from "@/data/laws";
import { getFreshPlainArticle } from "@/data/plain";

/**
 * 条文ページの「現場ことば版」区画（原文の直下）。
 *
 * 表示条件は getFreshPlainArticle が一元判定:
 *  - 言い換えが存在し、fidelity 検証済み（verified）で、
 *  - 言い換えの元にした原文がコーパス現行原文とハッシュ一致（＝改正未反映の
 *    stale ではない）ときだけ描画する。未生成・stale は区画ごと出さない（空枠なし）。
 *
 * 免責は区画内に1回だけ・「正本はe-Gov」を明示。生成メタ（モデル・日付・機械照合済み）を
 * 小さく表示して、AI生成であることを隠さない。
 */
export function PlainLanguageSection({
  egovLawId,
  article,
}: {
  egovLawId: string;
  article: Pick<LawArticle, "articleNum" | "text">;
}) {
  const plain = getFreshPlainArticle(egovLawId, article);
  if (!plain) return null;

  return (
    <section
      aria-label="現場ことば版（わかりやすい言い換え）"
      className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm"
    >
      <h2 className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-amber-900">
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        現場ことば版（わかりやすい言い換え）
      </h2>
      <div className="space-y-2 text-[15px] leading-7 text-slate-800">
        {plain.plainText.split(/(?<=。)(?![）」])/u).map((sentence, index) => (
          <p key={index}>{sentence}</p>
        ))}
      </div>
      {plain.omissions && plain.omissions.length > 0 && (
        <div className="mt-3 text-sm leading-6 text-amber-950">
          <p className="font-semibold">言い換えで省いた内容</p>
          <ul className="list-disc pl-5">
            {plain.omissions.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        </div>
      )}
      {plain.fieldCheck && (
        <div className="mt-4 border-l-4 border-amber-500 pl-3 text-sm leading-6 text-slate-900">
          <h3 className="font-bold">現場での確認ポイント</h3>
          <p>{plain.fieldCheck}</p>
        </div>
      )}
      <p className="mt-4 border-t border-amber-200 pt-3 text-xs leading-5 text-slate-700">
        AIによる理解の補助です。判断の前に、上のリンクからe-Govで適用時点の条文と例外を確認してください。
        <span className="mt-1 block">
          {plain.generatedAt} 生成（{plain.model}）。サイト収録本文と数値・義務主体・参照条を機械照合しています。最新の改正の反映を保証するものではありません。
        </span>
      </p>
    </section>
  );
}
