import type { Locale } from './i18n';

/**
 * /about, /privacy 본문. 언어별(ko/en) 구조가 같도록 Record<Locale, ...> 타입으로 강제합니다.
 * 운영자/시행일/이메일 같은 교체 값은 여기가 아니라 src/lib/site.ts 에서 관리합니다.
 * 이 문안은 현재 앱이 실제로 하는 일만 기술한 초안이며, 공개 전 법률 검토가 필요합니다.
 */

export type LegalBlock =
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] };

export interface LegalSection {
  id: string;
  heading: string;
  blocks: LegalBlock[];
}

export interface LegalDoc {
  lead: string;
  sections: LegalSection[];
}

export const ABOUT_CONTENT: Record<Locale, LegalDoc> = {
  ko: {
    lead: '좋아하는 영화·드라마의 촬영지와 배경지를, 확인된 정보만 믿고 걸어볼 수 있게 만드는 도보 코스 가이드예요.',
    sections: [
      {
        id: 'values',
        heading: 'WalkHere 가 중요하게 여기는 것',
        blocks: [
          {
            type: 'ul',
            items: [
              '검증된 코스: 촬영지 여부, 주소, 운영 정보는 출처를 확인한 것만 적고, 확인하지 못한 값은 추측하지 않고 "확인 필요"로 표시해요.',
              '현장 상태 확인: 스팟마다 원형 유지·업종 변경·외부 관람·세트 철거 같은 현장 상태와 정기 휴무일을 보여주고, 오늘(한국 시간) 휴무인 스팟은 빨간 배너로 알려요.',
              '쉬운 이동: 네이버지도·카카오맵·구글맵 길찾기와 택시 기사님께 보여주는 "Show to Driver" 화면을 제공해요.',
            ],
          },
        ],
      },
      {
        id: 'copyright',
        heading: '저작권 정책',
        blocks: [
          {
            type: 'ul',
            items: [
              'WalkHere 는 영화·드라마의 공식 스틸컷, 포스터, 영상 클립, 대사를 사용하지 않아요.',
              '장면은 텍스트로만 설명하고, 화면의 커버 이미지는 작품 대표색으로 만든 자체 그래픽이에요.',
              '작품명·장소명 등 명칭은 각 권리자에게 귀속되며, 코스 안내를 위한 사실 정보로만 표기해요. WalkHere 는 해당 작품의 제작사·방송사·배급사와 공식 제휴 관계가 없어요.',
              '권리자께서 수정이나 삭제를 요청하시면 확인 후 신속히 조치해요.',
            ],
          },
        ],
      },
      {
        id: 'accuracy',
        heading: '정보 정확성 및 오류 제보',
        blocks: [
          {
            type: 'ul',
            items: [
              '운영시간·휴무일·입장료·현장 상태는 바뀔 수 있어요. 방문 전에 해당 장소의 공식 안내를 꼭 확인해 주세요.',
              '각 스팟의 "마지막 확인" 날짜(last_verified_at)가 비어 있으면 아직 현장 검수 전이라는 뜻이에요.',
              '사유지나 출입 제한 구역이 있을 수 있어요. 현장 안내와 소유주·관리자의 요청을 존중해 주세요.',
              '휴무·폐업·이전, 주소 오류를 발견하시면 스팟 카드의 "현장 상태 제보" 버튼으로 알려주세요. 제보는 검토 후 반영해요.',
            ],
          },
        ],
      },
    ],
  },
  en: {
    lead: 'WalkHere is a walking-route guide to the filming locations and settings of Korean films and dramas, built so you can rely on information that has actually been checked.',
    sections: [
      {
        id: 'values',
        heading: 'What WalkHere cares about',
        blocks: [
          {
            type: 'ul',
            items: [
              'Verified routes: we publish filming status, addresses and visitor details only when we have a source, and mark anything we could not confirm as "to be verified" instead of guessing.',
              'On-site status: each spot shows its current condition (preserved, business changed, exterior only, set removed) and regular closing days, and spots closed today (Korea time) get a red banner.',
              'Easy navigation: directions in Naver Map, KakaoMap and Google Maps, plus a "Show to Driver" screen for taxis.',
            ],
          },
        ],
      },
      {
        id: 'copyright',
        heading: 'Copyright policy',
        blocks: [
          {
            type: 'ul',
            items: [
              'WalkHere does not use official stills, posters, video clips or dialogue from any film or drama.',
              'Scenes are described in text only, and cover images are our own graphics based on each work\'s theme color.',
              'Titles and place names belong to their respective owners and are used only to describe routes factually. WalkHere is not officially affiliated with the producers, broadcasters or distributors of the works mentioned.',
              'If you are a rights holder and want something changed or removed, tell us and we will review it promptly.',
            ],
          },
        ],
      },
      {
        id: 'accuracy',
        heading: 'Accuracy and reporting errors',
        blocks: [
          {
            type: 'ul',
            items: [
              'Opening hours, closing days, admission fees and on-site conditions can change. Always check the official information for each place before you go.',
              'An empty "Last verified" date (last_verified_at) on a spot means it has not been checked on site yet.',
              'Some places are private property or have restricted access. Please respect on-site signs and the owners\' or managers\' requests.',
              'If a place has closed, moved or has a wrong address, tap "Report site status" on its spot card. We review every report.',
            ],
          },
        ],
      },
    ],
  },
  ja: {
    lead: '大好きな映画・ドラマの撮影地や舞台を、確認された情報だけを頼りに歩けるようにした、ウォーキングコースのガイドです。',
    sections: [
      {
        id: 'values',
        heading: 'WalkHere が大切にしていること',
        blocks: [
          {
            type: 'ul',
            items: [
              '検証されたコース: 撮影地かどうか、住所、運営情報は出典を確認できたものだけを掲載し、確認できなかった値は推測せずに「要確認」と表示します。',
              '現地の状況確認: スポットごとに、原形を維持・業種変更・外観のみ見学可・セット撤去といった現地の状況と定休日を表示し、本日（韓国時間）休みのスポットは赤いバナーでお知らせします。',
              '移動のしやすさ: NAVER Map・KakaoMap・Googleマップでの経路案内と、タクシーの運転手さんに見せる「Show to Driver」画面を用意しています。',
            ],
          },
        ],
      },
      {
        id: 'copyright',
        heading: '著作権ポリシー',
        blocks: [
          {
            type: 'ul',
            items: [
              'WalkHere は、映画・ドラマの公式スチール、ポスター、映像クリップ、セリフを使用しません。',
              '場面はテキストのみで説明し、画面のカバー画像は作品のテーマカラーで作った独自のグラフィックです。',
              '作品名・地名などの名称はそれぞれの権利者に帰属し、コース案内のための事実情報としてのみ表記します。WalkHere は、該当作品の制作会社・放送局・配給会社と公式な提携関係にありません。',
              '権利者の方から修正や削除のご要望があった場合は、確認のうえ速やかに対応します。',
            ],
          },
        ],
      },
      {
        id: 'accuracy',
        heading: '情報の正確性とエラーの報告',
        blocks: [
          {
            type: 'ul',
            items: [
              '営業時間、定休日、入場料、現地の状況は変わることがあります。お出かけの前に、各スポットの公式情報を必ずご確認ください。',
              'スポットの「最終確認日」（last_verified_at）が空欄の場合は、まだ現地で確認していないことを意味します。',
              '私有地や立ち入りが制限されている場所もあります。現地の案内表示や、所有者・管理者のお願いを尊重してください。',
              '閉店・移転や住所の誤りを見つけたら、スポットカードの「現地の状況を報告」をタップしてください。すべての報告を確認します。',
            ],
          },
        ],
      },
    ],
  },
  'zh-tw': {
    lead: '這是一份步行路線指南，讓你只憑經過確認的資訊，走訪喜愛的電影與影集的拍攝地與故事背景。',
    sections: [
      {
        id: 'values',
        heading: 'WalkHere 重視的事',
        blocks: [
          {
            type: 'ul',
            items: [
              '經過查證的路線：是否為拍攝地、地址與營運資訊，只刊載能確認資料來源的內容；無法確認的資訊不會臆測，而是標示為「待確認」。',
              '現場狀況確認：每個景點都會顯示保留原貌、改為其他業種、僅能參觀外觀、場景已拆除等現場狀況與固定公休日，今天（韓國時間）公休的景點會以紅色橫幅提醒。',
              '輕鬆移動：提供 NAVER Map、KakaoMap、Google 地圖的導航連結，以及給計程車司機看的「Show to Driver」畫面。',
            ],
          },
        ],
      },
      {
        id: 'copyright',
        heading: '著作權政策',
        blocks: [
          {
            type: 'ul',
            items: [
              'WalkHere 不使用電影或影集的官方劇照、海報、影片片段與台詞。',
              '場景僅以文字說明，畫面上的封面圖片是以各作品代表色製作的自家圖像。',
              '作品名稱、地名等名稱歸各權利人所有，僅作為路線導覽的事實資訊標示。WalkHere 與相關作品的製作公司、電視台、發行商並無官方合作關係。',
              '若權利人要求修改或刪除，我們會在確認後盡速處理。',
            ],
          },
        ],
      },
      {
        id: 'accuracy',
        heading: '資訊正確性與錯誤回報',
        blocks: [
          {
            type: 'ul',
            items: [
              '營業時間、公休日、入場費與現場狀況可能會改變。出發前請務必確認各地點的官方資訊。',
              '景點的「最後確認日」（last_verified_at）若為空白，代表尚未實地確認。',
              '部分地點屬於私人土地或限制進入。請尊重現場告示，以及所有人或管理者的請求。',
              '如果發現地點已歇業、搬遷或地址有誤，請點選景點卡片上的「回報現場狀況」。我們會查看每一則回報。',
            ],
          },
        ],
      },
    ],
  },
};


export const PRIVACY_CONTENT: Record<Locale, LegalDoc> = {
  ko: {
    lead: 'WalkHere 는 회원가입이 없고 이름·연락처 같은 계정 정보를 요구하지 않아요. 아래는 현재 서비스가 실제로 처리하는 정보의 전부입니다.',
    sections: [
      {
        id: 'collected',
        heading: '1. 처리하는 정보',
        blocks: [
          {
            type: 'table',
            head: ['구분', '항목', '목적', '보관 위치'],
            rows: [
              [
                '현장 상태 제보 (spot_reports)',
                '대상 스팟, 제보 유형, 입력한 내용(선택)',
                '정보 오류 확인 및 수정',
                '서비스 데이터베이스(Supabase)',
              ],
              [
                '코스 제작 요청 (walk_requests)',
                '작품명, 지역(선택), 남기신 말씀(선택), 사용 언어',
                '신규 코스 제작 참고',
                '서비스 데이터베이스(Supabase)',
              ],
              [
                '저장한 코스(저장함)',
                '저장한 코스의 ID',
                '저장함 화면 표시',
                '이용자 기기의 브라우저(localStorage)에만 저장하며 서버로 전송하지 않아요',
              ],
              ['이용 통계', '선택한 언어, 이용 유형(거주/여행), 고른 작품, 건너뛴 단계 (이름·연락처는 수집하지 않아요)', '이용자 구성 파악과 서비스 개선', 'Amplitude'],
            ],
          },
          {
            type: 'ul',
            items: [
              '제보·요청은 익명으로 접수되고, 이를 통해 특정 개인을 식별하려 하지 않아요.',
              '제보·요청 입력란에는 이름, 전화번호, 이메일 같은 개인정보를 적지 말아 주세요. 적으셨다면 요청에 따라 삭제해요.',
              '서비스 데이터베이스가 연결되지 않은 환경(로컬 테스트 등)에서는 제보·요청이 서버에 저장되지 않아요.',
              '포토카드 만들기에서 고른 사진은 이용자 기기의 브라우저 안에서만 처리하며, 서버로 전송하거나 저장하지 않아요.',
              '지도 탭에서 [내 위치]를 누르면 브라우저가 알려 주는 현재 위치를 거리 계산에만 쓰며, 서버로 전송하거나 저장하지 않아요. 위치 권한은 브라우저 설정에서 언제든 끌 수 있어요.',
            ],
          },
        ],
      },
      {
        id: 'third-party',
        heading: '2. 외부 서비스',
        blocks: [
          {
            type: 'ul',
            items: [
              '지도 표시를 위해 카카오맵 SDK 를 카카오에서 불러와요. 이 과정에서 카카오가 IP 주소·기기 정보 등을 처리할 수 있으니, 자세한 내용은 카카오의 개인정보 처리방침을 확인해 주세요.',
              '길찾기 버튼을 누르면 네이버지도·카카오맵·구글맵으로 이동하고, 이후 처리는 각 서비스의 정책을 따라요.',
              '웹사이트를 제공하는 호스팅 사업자가 서버 운영을 위해 접속 기록(로그)을 처리할 수 있어요.',
              '이용 통계를 위해 Amplitude 를 써요. 브라우저에 임의의 기기 식별자를 저장하고 접속 국가 정도의 정보가 함께 수집될 수 있으며, 광고에는 쓰지 않아요. 브라우저의 Do Not Track 을 켜 두면 통계를 보내지 않아요.',
            ],
          },
        ],
      },
      {
        id: 'retention',
        heading: '3. 보관 및 삭제',
        blocks: [
          {
            type: 'ul',
            items: [
              '제보·요청 데이터는 처리 목적이 달성되면 지체 없이 삭제해요.',
              '저장함 데이터는 브라우저의 사이트 데이터를 지우면 사라져요.',
              '열람·삭제를 원하시면 아래 문의처로 요청해 주세요.',
            ],
          },
        ],
      },
    ],
  },
  en: {
    lead: 'WalkHere has no sign-up and does not ask for your name or contact details. Below is everything the service actually processes today.',
    sections: [
      {
        id: 'collected',
        heading: '1. Information we process',
        blocks: [
          {
            type: 'table',
            head: ['Category', 'Data', 'Purpose', 'Stored in'],
            rows: [
              [
                'Site status reports (spot_reports)',
                'Reported spot, report type, optional message',
                'Verify and fix information',
                'Service database (Supabase)',
              ],
              [
                'Route requests (walk_requests)',
                'Title, optional region, optional note, language',
                'Plan new routes',
                'Service database (Supabase)',
              ],
              [
                'Saved routes (Saved tab)',
                'IDs of saved routes',
                'Show the Saved screen',
                'Only in your browser (localStorage); never sent to our server',
              ],
              ['Usage statistics', 'Chosen language, user type (resident/visitor), chosen title, skipped step (no name or contact details)', 'Understand our audience and improve the service', 'Amplitude'],
            ],
          },
          {
            type: 'ul',
            items: [
              'Reports and requests are submitted anonymously, and we do not try to identify individuals from them.',
              'Please do not enter personal information such as your name, phone number or email in report or request fields. If you did, we will delete it on request.',
              'Where the service database is not connected (for example local testing), reports and requests are not saved to a server.',
              'Photos you choose in the photo card maker are processed only inside your browser; they are never uploaded to or stored on our server.',
              'If you tap "My location" on the Map tab, the location your browser reports is used only to measure distance; it is never sent to or stored on our server. You can turn location permission off in your browser settings at any time.',
            ],
          },
        ],
      },
      {
        id: 'third-party',
        heading: '2. Third-party services',
        blocks: [
          {
            type: 'ul',
            items: [
              'To show maps we load the Kakao Maps SDK from Kakao, which may process your IP address and device information. See Kakao\'s privacy policy for details.',
              'Direction buttons open Naver Map, KakaoMap or Google Maps, which are governed by their own policies.',
              'The hosting provider that serves the website may process access logs to operate the servers.',
              'We use Amplitude for usage statistics. It stores a random device identifier in your browser and may collect coarse data such as your country; it is not used for advertising. If your browser sends Do Not Track, no statistics are sent.',
            ],
          },
        ],
      },
      {
        id: 'retention',
        heading: '3. Retention and deletion',
        blocks: [
          {
            type: 'ul',
            items: [
              'We delete report and request data without undue delay once its purpose is fulfilled.',
              'Saved routes disappear when you clear this site\'s data in your browser.',
              'To request access or deletion, contact us using the details below.',
            ],
          },
        ],
      },
    ],
  },
  ja: {
    lead: 'WalkHere には会員登録がなく、お名前や連絡先などのアカウント情報も求めません。以下が、現在のサービスが実際に取り扱う情報のすべてです。',
    sections: [
      {
        id: 'collected',
        heading: '1. 取り扱う情報',
        blocks: [
          {
            type: 'table',
            head: ['区分', '項目', '目的', '保管場所'],
            rows: [
              [
                '現地状況の報告（spot_reports）',
                '対象スポット、報告の種類、入力内容（任意）',
                '情報の誤りの確認と修正',
                'サービスのデータベース（Supabase）',
              ],
              [
                'コース制作リクエスト（walk_requests）',
                '作品名、地域（任意）、ひとこと（任意）、使用言語',
                '新しいコース制作の参考',
                'サービスのデータベース（Supabase）',
              ],
              [
                '保存したコース（保存リスト）',
                '保存したコースのID',
                '保存リスト画面の表示',
                'ご利用の端末のブラウザ（localStorage）にのみ保存し、サーバーには送信しません',
              ],
              ['利用統計', '選択した言語、利用タイプ（居住／旅行）、選んだ作品、スキップした手順（氏名・連絡先は収集しません）', '利用者層の把握とサービス改善', 'Amplitude'],
            ],
          },
          {
            type: 'ul',
            items: [
              '報告・リクエストは匿名で受け付けており、これらから特定の個人を識別しようとはしません。',
              '報告・リクエストの入力欄には、お名前・電話番号・メールアドレスなどの個人情報を書かないでください。書かれていた場合は、ご要望に応じて削除します。',
              'サービスのデータベースに接続されていない環境（ローカルでのテストなど）では、報告・リクエストはサーバーに保存されません。',
              'フォトカード作成で選んだ写真は、ご利用の端末のブラウザ内でのみ処理され、サーバーへの送信や保存は行いません。',
              'マップタブで「現在地」を押すと、ブラウザが提供する現在地を距離の計算にのみ使い、サーバーへの送信や保存は行いません。位置情報の許可は、ブラウザの設定からいつでもオフにできます。',
            ],
          },
        ],
      },
      {
        id: 'third-party',
        heading: '2. 外部サービス',
        blocks: [
          {
            type: 'ul',
            items: [
              '地図を表示するため、Kakao から Kakao Maps SDK を読み込みます。この際、Kakao が IP アドレスや端末情報などを処理することがあります。詳細は Kakao のプライバシーポリシーをご確認ください。',
              '経路案内ボタンを押すと NAVER Map・KakaoMap・Googleマップへ移動し、以降の取り扱いは各サービスのポリシーに従います。',
              'ウェブサイトを提供しているホスティング事業者が、サーバー運営のためにアクセスログを処理することがあります。',
              '利用統計のためにAmplitudeを使用します。ブラウザにランダムな端末識別子を保存し、アクセス国程度の情報が収集される場合があります。広告には使用しません。ブラウザのDo Not Trackが有効な場合、統計は送信されません。',
            ],
          },
        ],
      },
      {
        id: 'retention',
        heading: '3. 保管と削除',
        blocks: [
          {
            type: 'ul',
            items: [
              '報告・リクエストのデータは、取り扱いの目的が達成され次第、遅滞なく削除します。',
              '保存リストのデータは、ブラウザのサイトデータを消去すると消えます。',
              '閲覧・削除をご希望の場合は、下記のお問い合わせ先までご連絡ください。',
            ],
          },
        ],
      },
    ],
  },
  'zh-tw': {
    lead: 'WalkHere 不需要註冊會員，也不會要求你提供姓名、聯絡方式等帳號資料。以下是目前服務實際處理的所有資訊。',
    sections: [
      {
        id: 'collected',
        heading: '1. 我們處理的資訊',
        blocks: [
          {
            type: 'table',
            head: ['類別', '項目', '目的', '儲存位置'],
            rows: [
              [
                '現場狀況回報（spot_reports）',
                '回報的景點、回報類型、輸入的內容（選填）',
                '確認並修正資訊錯誤',
                '服務資料庫（Supabase）',
              ],
              [
                '路線製作需求（walk_requests）',
                '作品名稱、地區（選填）、留言（選填）、使用語言',
                '作為製作新路線的參考',
                '服務資料庫（Supabase）',
              ],
              [
                '已儲存的路線（收藏）',
                '已儲存路線的 ID',
                '顯示收藏畫面',
                '只儲存在你裝置的瀏覽器（localStorage）中，不會傳送到伺服器',
              ],
              ['使用統計', '所選語言、使用類型（居住／旅行）、所選作品、略過的步驟（不收集姓名與聯絡方式）', '了解使用者組成並改善服務', 'Amplitude'],
            ],
          },
          {
            type: 'ul',
            items: [
              '回報與需求都是匿名收件，我們不會嘗試藉此識別特定個人。',
              '請不要在回報或需求的輸入欄中填寫姓名、電話號碼、電子郵件等個人資料。若已填寫，我們會依你的要求刪除。',
              '在未連接服務資料庫的環境（例如本機測試）中，回報與需求不會儲存到伺服器。',
              '你在製作照片卡時選擇的照片只會在你裝置的瀏覽器內處理，不會上傳或儲存到我們的伺服器。',
              '在地圖分頁點選「我的位置」時，瀏覽器提供的目前位置只用於計算距離，不會傳送到或儲存在我們的伺服器。你可以隨時在瀏覽器設定中關閉定位權限。',
            ],
          },
        ],
      },
      {
        id: 'third-party',
        heading: '2. 外部服務',
        blocks: [
          {
            type: 'ul',
            items: [
              '為了顯示地圖，我們會從 Kakao 載入 Kakao Maps SDK，Kakao 可能因此處理你的 IP 位址與裝置資訊等，詳情請參閱 Kakao 的隱私權政策。',
              '點選導航按鈕會前往 NAVER Map、KakaoMap 或 Google 地圖，之後的處理依各服務自己的政策。',
              '提供網站的主機代管業者，可能為了營運伺服器而處理存取紀錄（log）。',
              '我們使用 Amplitude 進行使用統計。它會在瀏覽器儲存隨機的裝置識別碼，並可能收集所在國家等概略資訊，不用於廣告。若瀏覽器啟用 Do Not Track，則不會傳送統計資料。',
            ],
          },
        ],
      },
      {
        id: 'retention',
        heading: '3. 保存與刪除',
        blocks: [
          {
            type: 'ul',
            items: [
              '回報與需求的資料在處理目的達成後，我們會立即刪除。',
              '收藏資料會在你清除瀏覽器的網站資料後消失。',
              '若想查閱或要求刪除，請透過下方的聯絡方式與我們聯繫。',
            ],
          },
        ],
      },
    ],
  },
};
