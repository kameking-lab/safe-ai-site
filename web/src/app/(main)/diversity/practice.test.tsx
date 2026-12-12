import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider } from "@/contexts/language-context";
import { FuriganaProvider } from "@/contexts/furigana-context";
import { EasyJapaneseProvider } from "@/contexts/easy-japanese-context";
import Disability from "./disability/page";
import Elderly from "./elderly/page";
import ForeignWorkers from "./foreign-workers/page";
import Lgbtq from "./lgbtq/page";
import NonRegular from "./non-regular/page";
import Remote from "./remote/page";
import Sogi from "./sogi/page";
import DiversityQuarantineLayout from "./layout";

describe("多様性の実務ガイド", () => {
  it("個別ページの公開経路は引き続きガイドへ恒久転送する", () => {
    expect(() => DiversityQuarantineLayout({ children: <Elderly /> })).toThrow(
      expect.objectContaining({ digest: expect.stringContaining(";/guides;308;") }),
    );
  });

  it("各テーマに固有の手順と質問が初期HTMLにある", () => {
    const questions = new Set<string>();
    for (const Page of [Disability, Elderly, ForeignWorkers, Lgbtq, NonRegular, Remote, Sogi]) {
      const html = renderToStaticMarkup(
        <LanguageProvider>
          <FuriganaProvider>
            <EasyJapaneseProvider><Page /></EasyJapaneseProvider>
          </FuriganaProvider>
        </LanguageProvider>,
      );
      const doc = new DOMParser().parseFromString(html, "text/html");
      expect(doc.body.textContent).not.toContain("骨組み公開中");
      expect(doc.querySelector("#official-refs + p time")?.getAttribute("datetime")).toBe("2026-12-12");
      expect(doc.querySelector('[aria-labelledby="related-resources"] a')).toBeTruthy();
      expect(doc.querySelectorAll('[aria-labelledby="key-points"] ol li')).toHaveLength(3);
      const question = doc.querySelector("details summary")?.textContent;
      expect(question).toBeTruthy();
      expect(doc.querySelector("details p")?.textContent).toBeTruthy();
      questions.add(question!);
    }
    expect(questions.size).toBe(7);
  });
});
