import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileImage, Languages, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { PageJsonLd } from "@/components/page-json-ld";
import { SafetyImageEditor } from "@/components/safety-image-library/safety-image-editor";
import { SafetyImageLibraryReturnLink } from "@/components/safety-image-library/safety-image-library-return-link";
import { SafetySignCustomization } from "@/components/safety-image-library/safety-sign-customization";
import {
  getSafetyImageTheme,
  SAFETY_IMAGE_LIBRARY_PATH,
  SAFETY_IMAGE_LIBRARY_RIGHTS_PATH,
  SAFETY_IMAGE_THEMES,
} from "@/data/safety-image-library";
import { defaultOutputSize } from "@/data/safety-image-library/sizes";
import { SITE_URL, withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SAFETY_IMAGE_THEMES.map((theme) => ({ slug: theme.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const theme = getSafetyImageTheme((await params).slug);
  if (!theme) return {};
  const title = PUBLIC_COMMERCE_PAUSED ? `${theme.title}｜安全看板を編集・ダウンロード` : `${theme.title}｜安全看板を無料編集・ダウンロード`;
  const description = `${theme.title}のオリジナル安全看板。文字なし・推奨文字入り・自由編集を5言語、JPEG・PNG・PDF、A4・A3・市場サイズで利用できます。`;
  return {
    title,
    description,
    alternates: { canonical: theme.detailPath },
    robots: { index: true, follow: true },
    openGraph: withSiteOpenGraph(theme.detailPath, {
      title,
      description,
      type: "article",
      images: [{
        url: theme.previewPath,
        width: theme.orientation === "portrait" ? 720 : theme.orientation === "square" ? 720 : 1080,
        height: theme.orientation === "portrait" ? 1080 : theme.orientation === "square" ? 720 : 720,
        alt: `${theme.title}を表す文字なし安全看板イラスト`,
      }],
    }),
    twitter: withSiteTwitter({ title, description, images: [theme.previewPath] }),
  };
}

const postingTips: Partial<Record<string, string>> = {
  "helmet-required": "資材搬入口と通用口が別なら、どちらから入っても着用区画の手前で立ち止まれる位置に掲示します。貸出用の保護帽がある場合は受取場所も案内します。",
  "safety-glasses-required": "研削作業を始める人に加え、火花や破片が届く範囲を通る人からも読めるか、作業台の外側から確認します。",
  "goggles-required": "薬液を扱う区画で使う場合は、現場で指定したゴーグルと図を見比べ、通常の眼鏡で代用できると誤解されない表現にします。",
  "earplugs-required": "騒音区域に入ってから耳栓を探さずに済むよう、入口の手前で配布場所と着用区間を一緒に示します。",
  "dust-mask-required": "粉じんの発生する工程名を添えます。作業に応じて指定された種類と、装着状態を確認する場所を入場者に伝えます。",
  "respiratory-protection-required": "複数の呼吸用保護具を保管している場合は、作業名と指定品の表示をそろえ、選定に迷ったときの照会先を示します。",
  "protective-gloves-required": "手袋を使う工程と巻き込まれるおそれのある工程が隣接するときは、対象作業を明記し、区画全体への一律の指示に見えないようにします。",
  "safety-shoes-required": "来訪者が履き替えられるよう、荷受けヤードへ向かう前の受付で指定の履物と貸出の有無を知らせます。",
  "full-body-harness-required": "装着確認を行う場所で掲示します。器具を着けた後に取付設備や使用方法を誰と確認するか、班で決めておきます。",
  "fall-restraint-required": "作業床へ移る前に、使用が必要な区間と現場で定めた取付先を指し示せるか確認します。着用だけで作業を始めないよう声を掛け合います。",
  "ppe-required": "「保護具」が何を指すか、初めて来た応援者に尋ねてみます。答えが分かれたら、区画名と必要な品目を並べて示します。",
  "complete-ppe-required": "入場前の相互確認に使う場合は、点検する品目を更衣場所に掲示し、装着漏れが見つかったときの戻り先を決めます。",
  "protective-clothing-required": "更衣場所で、どの作業に使う防護服かを示します。退出時の脱衣場所や使用後の扱いは別に案内し、動線が交わらないか確認します。",
  "life-jacket-required": "桟橋に出る人が陸側で準備できる位置に掲示します。別の乗降口を使う人にも着用場所が伝わるか歩いて確認します。",
  "mask-required": "衛生上のお願いか、特定の作業に必要な保護具の指示かを明記します。指定品がある場合は「マスク」だけで済ませず名称を添えます。",
  "no-entry": "仮囲いの切れ目や裏側の通路からも境界が分かるか確認します。通行者が引き返せる位置で別の経路を案内します。",
  "authorized-personnel-only": "「関係者」の範囲が曖昧な場合は、入場を受け付ける担当と待機場所を併記します。納品に来た人が区画外から読める位置を選びます。",
  "no-access": "一方通行の出口で使うなら、逆方向から来た人にだけ禁止の向きが伝わるか、正規の進行方向からも見比べます。",
  "no-vehicle-entry": "車両が向きを変えられる分岐まで戻って、禁止区間と配送車の行き先を同時に確認できるか確かめます。",
  "operation-prohibited": "対象機の識別番号と運転を止めている理由を添え、交代者が始動前に気付く位置に表示します。現場の誤始動防止措置も別途確認します。",
  "no-smoking": "屋外の休憩所全体を禁煙にしている場合は、入口に「休憩所内は全面禁煙」と掲示します。人が並んだときも、列の後ろから表示が読めるか確かめます。",
  "no-open-flames": "喫煙だけを指すと誤解されないよう、火花を伴う作業など現場で制限する行為を具体的に伝えます。協力会社にも作業前に範囲を共有します。",
  "do-not-use": "貸出棚にある不具合品なら、使用できる品と分け、管理番号と返却先を添えます。持ち出した後に表示だけが棚に残らないようにします。",
  "do-not-operate": "同じ設備を複数の盤から動かせる場合は、対象の操作箇所を洗い出します。表示だけに頼らず現場の隔離手順を確認します。",
  "do-not-touch": "展示中の部材と使用中の部材が並ぶ場合は、触れてはいけない対象を絞り込み、手を伸ばす前に読める位置を選びます。",
  "no-climbing": "仮設階段を閉鎖するときは上下の乗り口で案内し、途中階から入れる場所も確認します。利用できる階段の位置を添えます。",
  "do-not-open-close": "似た扉や弁が並ぶ場合は対象の番号と現在の状態を示します。交代時には表示を外せる担当者を引き継ぎます。",
  "no-mobile-phone": "入室前に電源や保管に関する現場ルールを確認できるよう、使用できない範囲と、外で連絡を取れる場所を案内します。",
  "no-parking": "搬入口を空けておく目的なら、車が止まると隠れる壁面を避け、待機可能な場所を運転者に示します。",
  "no-passage": "工事で通路を閉じるときは、両端からの迂回経路を確認します。行き止まりまで進まなくても経路を選べるよう手前の分岐にも案内を置きます。",
  "fall-hazard": "床の端に近づく動線を現場図でたどり、手前で危険箇所が分かる位置に掲示します。手すりなどの防護状況も併せて確認します。",
  "floor-opening-hazard": "開口部を囲う区画の外側から、立ち入れない範囲と通れる側が分かるか確認します。資材で囲いの表示が隠れたときは配置を見直します。",
  "falling-objects-hazard": "上階の作業位置が移ったら、下の通路で影響を受ける範囲も見直します。上を見なくても迂回できるよう手前で案内します。",
  "overhead-hazard": "低い梁の直前だけに表示すると、荷物を持った人は見落とすことがあります。手前の目線の高さでも梁の位置を知らせます。",
  "watch-your-step": "仮設ケーブルなど足元の何に注意するのかを書き添えます。通路から取り除けるものは先に移し、残る危険に合わせて掲示します。",
  "slippery-surface": "雨の日に床が濡れる出入口なら、乾いた側で進路を変えられる位置に置きます。表示台自体が通路を狭めていないか確認します。",
  "trip-fall-hazard": "敷物のめくれや通路の障害物を点検し、転倒につながる状態を取り除きます。改善までの間は通行できる経路を具体的に示します。",
  "level-change-hazard": "同じ段差でも、上りと下りでは縁の見え方が変わります。両方向から床の境目を確かめ、台車用の別経路があれば案内します。",
  "cutting-hazard": "加工台で使う場合は、刃物による危険か材料の鋭い縁による危険かを示し、どこに手を近づけないかを作業前に共有します。",
  "collision-hazard": "棚の角で台車同士が出会うなら、双方の通路から相手が来る方向を示します。積み荷で表示が隠れない位置を選びます。",
  "no-under-suspended-load": "荷を上げる位置だけでなく、移動先までの経路を現場図で確認します。下を横切る通路の手前で、立入規制と迂回先を知らせます。",
  "equipment-swing-zone": "重機の位置や向きが変わったら、作業区域と立入規制の境界を改めて確認します。背面側から近づく人の経路も忘れずに見直します。",
  "forklift-hazard": "倉庫のシャッター脇など、歩行者から車両が見えにくい地点で使います。歩行者が横断前に止まる位置から見えるか確認します。",
  "pinch-point-hazard": "扉と枠、荷と壁など、どの間に身体が挟まれるかを具体的に示します。合図をする人の立ち位置も作業前に確認します。",
  "entanglement-hazard": "搬送設備のどこに衣服や手が引き込まれるか、作業者の視点で確認します。清掃時の停止・隔離手順も別に共有します。",
  "electric-shock-hazard": "仮設配電盤の周囲で使うときは、対象の盤を識別できるようにし、異常を見つけた人が離れた場所から連絡できる窓口を示します。",
  "high-voltage-hazard": "区画に入る前に設備名と管理担当が読める位置を選びます。扉を開けたときに表示が裏側に隠れないかも確認します。",
  "oxygen-deficiency-hazard": "槽やピットの入口で、立入りを管理する担当者と待機場所を知らせます。においや見た目で安全を判断せず、入場の管理手順を確認します。",
  "laser-radiation-hazard": "入室前に対象装置と運転状態を確認できるようにします。装置を移設したら、別の入口や見学経路からの見え方も再点検します。",
  "organic-solvent-in-use": "塗装や洗浄の工程名を添え、隣の工程から入ってくる人にも作業区画を伝えます。作業後の表示の扱いは管理担当と確認します。",
  "asbestos-removal-in-progress": "除去区画に近づく前に、他の工事の担当者が迂回先を判断できる位置で案内します。必要な正式掲示の内容は工事責任者に確認します。",
  "hot-surface-hazard": "加熱中の設備と冷却中の設備を区別します。停止後も熱が残る部分は、担当者が状態を確認するまで表示を外さない運用にします。",
  "burn-hazard": "蒸気が出る場所か、熱い部材に触れやすい場所かを添えます。運搬担当に引き渡す際にも、熱が残る箇所を伝えます。",
  "high-pressure-gas-hazard": "容器の保管区画と搬入時の仮置き区画を照合し、対象の場所が明確になるようにします。容器自体の識別表示を隠さない位置を選びます。",
  "toxic-substances-hazard": "保管庫の内容と表示が一致するか管理担当に確認します。毒物と劇物の区分を推測せず、容器や保管場所の正式な表示と照合します。",
  "construction-in-progress": "工事範囲が日ごとに変わる場合は、通行できる側を現場図と照らし合わせます。工事を知らない来訪者が入口を探せるか確認します。",
  "work-in-progress": "作業名と影響を受ける区画を添えます。次の班が入る前に、作業が継続中か終了したかを誰が伝えるか決めておきます。",
  "work-at-height-in-progress": "下を通る人には上の作業が見えないことがあります。階下の出入口で規制範囲を伝え、作業位置が変わるたびに案内を見直します。",
  "scaffold-assembly-in-progress": "組立てや解体の途中で使えない昇降口を確認します。完成している部分と区別し、利用再開の連絡を誰が出すかを決めます。",
  "hot-work-in-progress": "火花が届く可能性のある隣接区画や下階にも作業を知らせます。作業終了後の確認と表示の撤去を担当者間で引き継ぎます。",
  "inspection-in-progress": "点検対象の番号と点検を担当する班を記します。点検が交代時間をまたぐ場合は、再開の判断を誰に確認するかも伝えます。",
  "cleaning-in-progress": "床を洗うときは、清掃区間に入る前に乾いた通路へ回れるよう案内します。清掃が終わっても床の状態を見てから表示を片付けます。",
  "repair-in-progress": "取り外した部品と本体で管理番号が対応するようにします。修理の終了と使用再開の確認を分け、交代者へ状態を伝えます。",
  "inspected": "何をいつ点検したか、対象機の番号で点検記録と照合します。点検後に異常が出た場合は古い表示が残らないよう管理します。",
  "out-of-service": "故障した機器が使用可能な機器と並んでいる場合は、対象を明示し、代替機の保管場所や管理担当への連絡方法を案内します。",
  "adjustment-in-progress": "試運転で動く可能性のある範囲を周囲に知らせます。調整を行う班と通常の運転担当が、引渡しの合図を共有しているか確認します。",
  "equipment-operating": "離れた場所から起動する設備では、現場側の入口でも運転状態が分かるようにします。固定の看板と実際の状態が食い違わないように管理します。",
  "material-storage": "置いてよい資材の種類を添え、床の区画線と照合します。積み上げた後も置場名が見え、隣の通路にはみ出していないか確認します。",
  "safe-passage": "入口から出口まで歩き、曲がり角で次の案内を見失わないか確かめます。資材搬入で経路を変えたら旧経路の案内も見直します。",
  "housekeeping": "共用工具の棚なら「使用後は番号の位置へ戻す」など、片付けを終えた状態が分かる言葉を添えます。",
  "stop": "停止位置と看板の位置がずれていないか確認します。運転席から見たときに、どの交差点の手前で止まるか分かるようにします。",
  "slow": "徐行が必要な理由を「この先、歩行者横断」などと添え、運転者が交差地点に入る前に気付ける位置を選びます。",
  "one-way": "構内の進行方向を案内図と照合します。途中の駐車区画から合流する車にも、曲がる方向が伝わるか確かめます。",
  "road-closed-to-vehicles": "車両だけが対象の場合は歩行者の扱いも案内します。大型車が引き返せない場所では、進入する前の分岐で迂回路を示します。",
  "vehicle-entrance": "門の外を歩く人と、構内から出る運転者では視線が異なります。塀や開いた門扉が双方の視界を遮らないか確認します。",
  "pedestrian-route": "受付から目的地まで初めて来た人と歩いてみます。通路が車道と交わる場所では、次の歩行区間へ渡る位置を明示します。",
  "forklift-operating": "荷役を始める前に稼働区画を確認し、休憩所から戻る人にも周知します。運転終了後に表示を更新する担当を決めます。",
  "look-both-ways": "左右に何が通るかを添えます。停止位置から片側が見えない場合は、確認の呼び掛けだけで済ませず経路や誘導方法を見直します。",
  "road-shoulder-hazard": "路肩の境界が草や暗さで分かりにくい箇所を確認します。狭い区間に入る前に、対向車を待てる場所を知らせます。",
  "watch-for-vehicles": "建物から屋外へ出る人に向けて、車の来る方向を知らせます。扉を押し開ける動作で看板が隠れないか確認します。",
  "site-speed-limit": "構内の運行ルールと速度の値・単位を照合します。制限が変わる区間では、どこから新しい値が適用されるかを明示します。",
  "maximum-load": "対象設備の銘板や管理資料から値を転記します。似た機器の値を流用せず、設備番号と単位を別の担当者にも読み合わせてもらいます。",
  "platform-load-limit": "どの作業床の値か、階や区画を添えて示します。床全体の値と単位面積当たりの値を取り違えていないか計画書で確認します。",
  "height-limit": "通行経路のどの箇所が制限の根拠か管理者に確認します。積荷を含めた高さと照合できるよう、進路を変えられる場所で知らせます。",
  "weight-limit": "車両全体の重量と積荷だけの重量を区別します。対象区間の管理資料で、表示する値が何を含むか確かめてから入力します。",
  "maximum-width": "管理者が指定した通行可能幅と単位を確認します。仮囲いが移動した場合は、以前の幅のまま案内していないか点検します。",
  "work-radius-no-entry": "機種名だけで半径を決めず、当日の配置と作業計画で規制範囲を確認します。表示の値と現地の区画が一致するか見比べます。",
  "accident-free-record": "起算日と集計対象を引き継ぎ記録で確認し、更新日を添えます。記録の継続を意識して報告をためらう人がいないよう、相談先も周知します。",
  "emergency-contact": "昼夜で連絡先が異なる場合は時間帯を明記します。掲示前に担当部署と番号を照合し、公開範囲に合う連絡先だけを使います。",
  "fire-safety-manager": "どの区画を担当する人かを明記します。担当交代時は引継ぎ表と掲示を見比べ、不在時の連絡先も確認します。",
  "heat-illness-alert": "暑さを感じる前に相談できるよう、体調の変化を伝える相手と休憩場所を添えます。直射日光で文字が読みにくくないか確認します。",
  "wbgt-display": "測定場所と時刻を添え、別の作業場所の値と混同しないようにします。更新が止まったときは古い値が現在値に見えないようにします。",
  "heat-illness-prevention": "給水場所と休憩場所が離れている場合は、それぞれの行き方を示します。移動する班が次の作業場所でも利用できるか確認します。",
  "evacuation-exit": "避難経路図と出口の位置を照合します。手前の分岐から実際に歩いて、案内が途中で途切れたり逆向きになったりしていないか確かめます。",
  "first-aid-station": "救護を受けられる場所と、担当者が不在のときの連絡方法を併記します。仮設の救護所を移したら古い案内も回収します。",
  "first-aid-kit": "収納棚の前に立って、どの扉を開けるか迷わないか確認します。中身を使った後の補充依頼先も近くに示します。",
  "emergency-exit": "扉を開けた状態と閉じた状態で出口の位置が分かるか確認します。既設の誘導灯や正式な標識を覆わないようにします。",
  "aed-location": "建物名、階、目印を現物と照合します。夜間に施錠される経路があれば、その時間帯に利用できる経路を施設管理者に確認します。",
  "stretcher-location": "保管庫の位置と開け方を担当者に確認します。担架を取り出す空間や搬送経路に荷物が置かれていないかも点検します。",
  "fire-extinguisher-location": "資材を置いた後でも消火器の位置が分かり、手前を塞いでいないか確認します。移設時は旧位置に案内だけが残らないようにします。",
};

export default async function SafetyImageDetailPage({ params }: PageProps) {
  const theme = getSafetyImageTheme((await params).slug);
  if (!theme) notFound();
  const related = SAFETY_IMAGE_THEMES.filter(
    (candidate) => candidate.category === theme.category && candidate.slug !== theme.slug,
  ).slice(0, 4);
  const description = `${theme.title}の文字なしクリーンマスターへ、文字・言語・数値・ブランドを後付けして利用できます。`;
  const outputSize = defaultOutputSize(theme.recommendedSize, theme.orientation);
  return (
    <div className="pb-16">
      <PageJsonLd
        name={theme.title}
        description={description}
        path={theme.detailPath}
        breadcrumbs={[
          { name: "ホーム", url: SITE_URL },
          { name: "現場安全看板ライブラリ", url: `${SITE_URL}${SAFETY_IMAGE_LIBRARY_PATH}` },
          { name: theme.title, url: `${SITE_URL}${theme.detailPath}` },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "ImageObject",
          name: theme.title,
          caption: description,
          description,
          contentUrl: `${SITE_URL}${theme.originalPath}`,
          thumbnailUrl: `${SITE_URL}${theme.previewPath}`,
          license: `${SITE_URL}${SAFETY_IMAGE_LIBRARY_RIGHTS_PATH}`,
          acquireLicensePage: `${SITE_URL}${SAFETY_IMAGE_LIBRARY_RIGHTS_PATH}`,
          creditText: "安全AIポータル作成",
          copyrightNotice: "© 安全AIポータル",
          creator: { "@type": "Organization", name: "安全AIポータル", url: SITE_URL },
          inLanguage: ["ja", "en", "vi", "zh-CN", "id"],
          representativeOfPage: true,
        }}
      />
      <header className="border-b border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-sky-50 px-4 pb-8 pt-3 sm:px-6 dark:border-emerald-950 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950">
        <div className="mx-auto max-w-7xl">
          <SafetyImageLibraryReturnLink />
          <div className="mt-3 grid items-center gap-7 lg:grid-cols-[minmax(18rem,.78fr)_minmax(25rem,1.22fr)]">
            <div className={`relative mx-auto w-full max-w-lg overflow-hidden rounded-3xl border-4 border-white bg-[#eef7f7] shadow-xl ${theme.orientation === "portrait" ? "aspect-[4/5]" : theme.orientation === "square" ? "aspect-square" : "aspect-[3/2]"}`}>
              <Image src={theme.previewPath} alt={`${theme.title}を表す、文字やロゴを含まない安全看板用イラスト`} fill priority sizes="(max-width: 1024px) 92vw, 36vw" className="object-contain" />
            </div>
            <div>
              <p className="text-sm font-black text-emerald-800 dark:text-emerald-300">{theme.categoryLabel}</p>
              <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl dark:text-white">{theme.title}</h1>
              <p className="mt-3 max-w-2xl text-base font-bold leading-7 text-slate-700 dark:text-slate-200">{theme.commonWording}</p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs font-black text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"><Languages className="h-4 w-4" aria-hidden="true" />5言語</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900"><FileImage className="h-4 w-4" aria-hidden="true" />{theme.signFormat}・{theme.recommendedSize}</span>
                <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900">JPEG / PNG / PDF</span>
              </div>
              <p className="mt-5 flex items-start gap-2 text-sm font-black leading-6 text-slate-700 dark:text-slate-200">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />安全AIポータル作成／商用利用可／加工可
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <SafetyImageEditor theme={theme} />

        {postingTips[theme.slug] && (
          <section className="mt-6 max-w-3xl border-l-4 border-emerald-500 pl-4 print:hidden">
            <h2 className="text-lg font-bold">「{theme.title}」を掲示する前に</h2>
            <p className="mt-2 leading-7">{postingTips[theme.slug]}</p>
          </section>
        )}

        <details className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-950">
          <summary className="min-h-11 cursor-pointer font-black text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 dark:text-white">JavaScriptなしで利用する</summary>
          <p className="mt-2 text-sm font-bold text-slate-600 dark:text-slate-300">文字なし画像、既定の日本語PDF、印刷用HTMLは通常リンクで開けます。</p>
          <div className="mt-3 flex flex-wrap gap-4">
            <a href={theme.originalPath} download={`${theme.slug}-clean-master.png`} className="font-black text-emerald-800 underline dark:text-emerald-300">文字なしPNG</a>
            <a href={`/api/safety-images/${theme.slug}/download?mode=default&lang=ja&brand=branded&size=${outputSize}&format=pdf`} className="font-black text-emerald-800 underline dark:text-emerald-300">推奨サイズPDF</a>
            <a href={`${theme.detailPath}/print`} className="font-black text-emerald-800 underline dark:text-emerald-300">印刷用HTML</a>
          </div>
        </details>

        <section className="mt-10" aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-2xl font-black text-slate-950 dark:text-white">同じカテゴリの看板</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((candidate) => (
              <Link key={candidate.slug} href={candidate.detailPath} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 dark:border-slate-800 dark:bg-slate-950">
                <div className={candidate.orientation === "portrait" ? "relative aspect-[4/5] bg-slate-100" : candidate.orientation === "square" ? "relative aspect-square bg-slate-100" : "relative aspect-[3/2] bg-slate-100"}>
                  <Image src={candidate.previewPath} alt={`${candidate.title}の安全看板イラスト`} fill sizes="(max-width: 640px) 92vw, 24vw" className="object-contain" />
                </div>
                <p className="p-3 font-black text-slate-950 dark:text-white">{candidate.title}</p>
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-8"><SafetySignCustomization /></div>
        <p className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold leading-7 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          個別に確認していない法定標識・JIS適合品の代替ではありません。現場条件と必要な正式標識を確認し、
          <Link href={SAFETY_IMAGE_LIBRARY_RIGHTS_PATH} className="mx-1 font-black text-emerald-800 underline underline-offset-4 dark:text-emerald-300">利用条件</Link>
          に従ってください。
        </p>
      </div>
    </div>
  );
}
