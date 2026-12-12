// 掲載ページの全角数字と、PDFからコピーした文書番号の文字間の空白を吸収する。
export function normalizeNoticeSearch(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}
