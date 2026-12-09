import { serviceSchema } from "@/lib/service-schema";
import { SITE_URL } from "@/lib/seo-metadata";

export const AUTOMATION_PAGE_PATH = "/services/automation";
export const AUTOMATION_PAGE_TITLE = "業務自動化の外注・業務委託";
export const AUTOMATION_PAGE_DESCRIPTION =
  "小規模チーム向けにExcel集計、KY・点検帳票、定型通知を一業務から自動化。試作・操作手順までの対応範囲と料金の目安をご覧ください。";
export const AUTOMATION_PAGE_URL = SITE_URL + AUTOMATION_PAGE_PATH;

export function buildAutomationServiceSchema() {
  return serviceSchema({
    path: AUTOMATION_PAGE_PATH,
    title: AUTOMATION_PAGE_TITLE,
    description: AUTOMATION_PAGE_DESCRIPTION,
    category: "automation",
    serviceType: ["業務自動化支援", "AI導入支援", "マニュアル・手順書作成"],
  });
}
