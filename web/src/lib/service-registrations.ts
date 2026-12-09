type ServiceRegistration = {
  registry: string;
  number: string;
  url: string;
};

/** 公的データベースで登録を確認した掲載情報を追加する。 */
export const serviceRegistrations: readonly ServiceRegistration[] = [];
