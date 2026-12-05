# VERIFY_COORDS — 좌표 눈 검증 시트 (자동 생성)

`enrich:geo` 가 채운 좌표는 **미검증 값**입니다. 링크로 핀이 실제 장소인지 확인한 뒤 `data/initial-walks.json` 의 해당 스팟에 `last_verified_at`(YYYY-MM-DD)을 입력하세요. 틀리면 `lat`/`lng` 를 고치거나 둘 다 `null`. `null` 인 스팟은 네이버 지도에서 좌표를 찾아 **둘 다** 입력합니다. 사유지·주거지는 주소 공개 여부를 먼저 판단하세요.

## 《스물다섯 스물하나》 전주 도보 코스 (`twenty-five-twenty-one-jeonju`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 한벽터널 (한벽당 일대) | 35.81192, 127.16081 | 전북특별자치도 전주시 완산구 교동 산7-3 (한벽당 기준, 도로명 미확인) | [핀](https://map.kakao.com/link/map/%ED%95%9C%EB%B2%BD%ED%84%B0%EB%84%90%20(%ED%95%9C%EB%B2%BD%EB%8B%B9%20%EC%9D%BC%EB%8C%80),35.8119187860716,127.160814882305) | [검색](https://map.naver.com/p/search/%ED%95%9C%EB%B2%BD%ED%84%B0%EB%84%90%20(%ED%95%9C%EB%B2%BD%EB%8B%B9%20%EC%9D%BC%EB%8C%80)) | 2건 | [ ] | - |
| 2 | 서학동 예술마을 | 35.80948, 127.15223 | 전북특별자치도 전주시 완산구 서학로 26 (동서학동) / 다른 출처: 서학3길 85-3 (주소 불일치, 확인 필요) | [핀](https://map.kakao.com/link/map/%EC%84%9C%ED%95%99%EB%8F%99%20%EC%98%88%EC%88%A0%EB%A7%88%EC%9D%84,35.8094805118472,127.152233195129) | [검색](https://map.naver.com/p/search/%EC%84%9C%ED%95%99%EB%8F%99%20%EC%98%88%EC%88%A0%EB%A7%88%EC%9D%84) | 3건 | [ ] | - |
| 3 | 소리방앗간 | 35.80832, 127.15178 | 전주교대 기숙사 뒤편 (기사 설명, 정확한 주소 미확인) | [핀](https://map.kakao.com/link/map/%EC%86%8C%EB%A6%AC%EB%B0%A9%EC%95%97%EA%B0%84,35.8083226947231,127.151779012346) | [검색](https://map.naver.com/p/search/%EC%86%8C%EB%A6%AC%EB%B0%A9%EC%95%97%EA%B0%84) | 1건 | [ ] | - |
| 4 | 오목대 | 35.81440, 127.15457 | 전북특별자치도 전주시 완산구 기린대로 55 | [핀](https://map.kakao.com/link/map/%EC%98%A4%EB%AA%A9%EB%8C%80,35.8144023799218,127.154570677765) | [검색](https://map.naver.com/p/search/%EC%98%A4%EB%AA%A9%EB%8C%80) | 1건 | [ ] | - |
| 5 | 나희도 집 | **null** | 미확인 | - | [검색](https://map.naver.com/p/search/%EB%82%98%ED%9D%AC%EB%8F%84%20%EC%A7%91) | 1건 | [ ] | - |

## 《왕과 사는 남자》 영월 당일치기 코스 (`the-king-and-the-man-yeongwol`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 청령포 | 37.17376, 128.44314 | 강원 영월군 남면 광천리 산67-1 | [핀](https://map.kakao.com/link/map/%EC%B2%AD%EB%A0%B9%ED%8F%AC,37.1737636306607,128.443144567954) | [검색](https://map.naver.com/p/search/%EC%B2%AD%EB%A0%B9%ED%8F%AC) | 3건 | [ ] | - |
| 2 | 관풍헌 | 37.18362, 128.47049 | 강원특별자치도 영월군 영월읍 중앙로 61 | [핀](https://map.kakao.com/link/map/%EA%B4%80%ED%92%8D%ED%97%8C,37.1836206298287,128.47049050884) | [검색](https://map.naver.com/p/search/%EA%B4%80%ED%92%8D%ED%97%8C) | 1건 | [ ] | - |
| 3 | 장릉 | 37.19747, 128.45280 | 강원특별자치도 영월군 영월읍 단종로 190 (영흥리) | [핀](https://map.kakao.com/link/map/%EC%9E%A5%EB%A6%89,37.19747,128.452801) | [검색](https://map.naver.com/p/search/%EC%9E%A5%EB%A6%89) | 2건 | [ ] | - |
| 4 | 선돌 | 37.20649, 128.43459 | 강원도 영월군 영월읍 방절리 산122 (한국학중앙연구원 표기, 다른 출처와 주소 불일치) | [핀](https://map.kakao.com/link/map/%EC%84%A0%EB%8F%8C,37.206486,128.434593) | [검색](https://map.naver.com/p/search/%EC%84%A0%EB%8F%8C) | 2건 | [ ] | - |

## 《그 해 우리는》 수원 행궁동 도보 코스 (`our-beloved-summer-suwon`) — 비공개 초안

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 화성행궁 | 37.28188, 127.01439 | 수원시 팔달구 정조로 825 | [핀](https://map.kakao.com/link/map/%ED%99%94%EC%84%B1%ED%96%89%EA%B6%81,37.2818820191942,127.014394463798) | [검색](https://map.naver.com/p/search/%ED%99%94%EC%84%B1%ED%96%89%EA%B6%81) | 1건 | [ ] | - |
| 2 | 행리단길 | 37.28544, 127.01413 | 경기 수원시 팔달구 신풍동 27-2 | [핀](https://map.kakao.com/link/map/%ED%96%89%EB%A6%AC%EB%8B%A8%EA%B8%B8,37.2854357494953,127.014130249234) | [검색](https://map.naver.com/p/search/%ED%96%89%EB%A6%AC%EB%8B%A8%EA%B8%B8) | 1건 | [ ] | - |
| 3 | 지동벽화마을 | 37.28378, 127.02403 | 수원시 팔달구 창룡문로 75-2 (다른 출처: 34, 주소 불일치) | [핀](https://map.kakao.com/link/map/%EC%A7%80%EB%8F%99%EB%B2%BD%ED%99%94%EB%A7%88%EC%9D%84,37.2837817382696,127.024030279922) | [검색](https://map.naver.com/p/search/%EC%A7%80%EB%8F%99%EB%B2%BD%ED%99%94%EB%A7%88%EC%9D%84) | 1건 | [ ] | - |
| 4 | 최웅 집 | 37.28594, 127.01090 | 수원시 팔달구 화서문로 31번길 22 | [핀](https://map.kakao.com/link/map/%EC%B5%9C%EC%9B%85%20%EC%A7%91,37.2859412131502,127.010902796606) | [검색](https://map.naver.com/p/search/%EC%B5%9C%EC%9B%85%20%EC%A7%91) | 1건 | [ ] | - |

## 《도깨비》 서울 도심 미니 코스 (`goblin-seoul`) — 비공개 초안

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 경복궁 | 37.57590, 126.97684 | 서울특별시 종로구 사직로 161 (세종로) | [핀](https://map.kakao.com/link/map/%EA%B2%BD%EB%B3%B5%EA%B6%81,37.5759040910202,126.976842133821) | [검색](https://map.naver.com/p/search/%EA%B2%BD%EB%B3%B5%EA%B6%81) | 1건 | [ ] | - |
| 2 | 운현궁 | 37.57570, 126.98698 | 서울 종로구 삼일대로 464 | [핀](https://map.kakao.com/link/map/%EC%9A%B4%ED%98%84%EA%B6%81,37.5756967940777,126.986981427118) | [검색](https://map.naver.com/p/search/%EC%9A%B4%ED%98%84%EA%B6%81) | 1건 | [ ] | - |
| 3 | 덕수궁 돌담길 | 37.56609, 126.97373 | 서울특별시 중구 세종대로 99 (정동, 덕수궁 주소) | [핀](https://map.kakao.com/link/map/%EB%8D%95%EC%88%98%EA%B6%81%20%EB%8F%8C%EB%8B%B4%EA%B8%B8,37.5660868250941,126.973725785222) | [검색](https://map.naver.com/p/search/%EB%8D%95%EC%88%98%EA%B6%81%20%EB%8F%8C%EB%8B%B4%EA%B8%B8) | 1건 | [ ] | - |
| 4 | 중앙고등학교 | 37.58379, 126.98747 | 서울특별시 종로구 창덕궁길 164 | [핀](https://map.kakao.com/link/map/%EC%A4%91%EC%95%99%EA%B3%A0%EB%93%B1%ED%95%99%EA%B5%90,37.5837882231459,126.987472622092) | [검색](https://map.naver.com/p/search/%EC%A4%91%EC%95%99%EA%B3%A0%EB%93%B1%ED%95%99%EA%B5%90) | 1건 | [ ] | - |
| 5 | 감고당길·윤보선길 골목 | **null** | 미확인 | - | [검색](https://map.naver.com/p/search/%EA%B0%90%EA%B3%A0%EB%8B%B9%EA%B8%B8%C2%B7%EC%9C%A4%EB%B3%B4%EC%84%A0%EA%B8%B8%20%EA%B3%A8%EB%AA%A9) | **없음** | [ ] | - |

## 《범죄도시》 구로·대림 배경지 메모 (`the-outlaws-guro-daerim`) — 비공개 초안

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 대림중앙시장 | 37.49153, 126.89967 | 서울특별시 영등포구 디지털로37나길 21 (대림동) | [핀](https://map.kakao.com/link/map/%EB%8C%80%EB%A6%BC%EC%A4%91%EC%95%99%EC%8B%9C%EC%9E%A5,37.4915329515076,126.89966759883) | [검색](https://map.naver.com/p/search/%EB%8C%80%EB%A6%BC%EC%A4%91%EC%95%99%EC%8B%9C%EC%9E%A5) | 2건 | [ ] | - |
| 2 | 구로고가차도 (가리봉동) | **null** | 미확인 | - | [검색](https://map.naver.com/p/search/%EA%B5%AC%EB%A1%9C%EA%B3%A0%EA%B0%80%EC%B0%A8%EB%8F%84%20(%EA%B0%80%EB%A6%AC%EB%B4%89%EB%8F%99)) | 1건 | [ ] | - |

## 《폭싹 속았수다》 촬영지 모음 (`when-life-gives-you-tangerines-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 김녕해변 | **null** | 제주 제주시 구좌읍 김녕해변 | - | [검색](https://map.naver.com/p/search/%EA%B9%80%EB%85%95%ED%95%B4%EB%B3%80) | 2건 | [ ] | - |
| 2 | 제주목 관아 | **null** | 제주 제주시 관덕로 25 | - | [검색](https://map.naver.com/p/search/%EC%A0%9C%EC%A3%BC%EB%AA%A9%20%EA%B4%80%EC%95%84) | 2건 | [ ] | - |
| 3 | 고창 학원농장 청보리밭 | **null** | 전북 고창군 학원농장 | - | [검색](https://map.naver.com/p/search/%EA%B3%A0%EC%B0%BD%20%ED%95%99%EC%9B%90%EB%86%8D%EC%9E%A5%20%EC%B2%AD%EB%B3%B4%EB%A6%AC%EB%B0%AD) | 1건 | [ ] | - |
| 4 | 광주극장 | **null** | 광주 동구 (상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EA%B4%91%EC%A3%BC%EA%B7%B9%EC%9E%A5) | 1건 | [ ] | - |
| 5 | 송악산 둘레길 | **null** | 제주 서귀포시 대정읍 송악산 둘레길 | - | [검색](https://map.naver.com/p/search/%EC%86%A1%EC%95%85%EC%82%B0%20%EB%91%98%EB%A0%88%EA%B8%B8) | 1건 | [ ] | - |
| 6 | 오라동 청보리밭 | **null** | 제주 제주시 오라동 | - | [검색](https://map.naver.com/p/search/%EC%98%A4%EB%9D%BC%EB%8F%99%20%EC%B2%AD%EB%B3%B4%EB%A6%AC%EB%B0%AD) | 1건 | [ ] | - |

## 《선재 업고 튀어》 수원 행궁동 도보 코스 (`lovely-runner-suwon`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 카페 몽테드 (임솔의 집) | 37.28477, 127.01362 | 경기 수원시 팔달구 행궁동 (상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EC%B9%B4%ED%8E%98%20%EB%AA%BD%ED%85%8C%EB%93%9C%20(%EC%9E%84%EC%86%94%EC%9D%98%20%EC%A7%91),37.2847708429672,127.013616585135) | [검색](https://map.naver.com/p/search/%EC%B9%B4%ED%8E%98%20%EB%AA%BD%ED%85%8C%EB%93%9C%20(%EC%9E%84%EC%86%94%EC%9D%98%20%EC%A7%91)) | 3건 | [ ] | - |
| 2 | 화홍마트 | 37.28727, 127.01642 | 경기 수원시 팔달구 행궁동 (상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%ED%99%94%ED%99%8D%EB%A7%88%ED%8A%B8,37.28727357269435,127.0164227657475) | [검색](https://map.naver.com/p/search/%ED%99%94%ED%99%8D%EB%A7%88%ED%8A%B8) | 2건 | [ ] | - |
| 3 | 화홍문 | 37.28755, 127.01763 | 경기 수원시 팔달구 (화성 성곽길, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%ED%99%94%ED%99%8D%EB%AC%B8,37.28754551327953,127.01762609024438) | [검색](https://map.naver.com/p/search/%ED%99%94%ED%99%8D%EB%AC%B8) | 1건 | [ ] | - |
| 4 | 방화수류정·용연 | **null** | 경기 수원시 팔달구 수원천로392번길 44-6 | - | [검색](https://map.naver.com/p/search/%EB%B0%A9%ED%99%94%EC%88%98%EB%A5%98%EC%A0%95%C2%B7%EC%9A%A9%EC%97%B0) | 3건 | [ ] | - |

## 《눈물의 여왕》 촬영지 모음 (`queen-of-tears-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 문경 용연리 (용두리 마을) | **null** | 경북 문경시 문경읍 용연리 | - | [검색](https://map.naver.com/p/search/%EB%AC%B8%EA%B2%BD%20%EC%9A%A9%EC%97%B0%EB%A6%AC%20(%EC%9A%A9%EB%91%90%EB%A6%AC%20%EB%A7%88%EC%9D%84)) | 2건 | [ ] | - |
| 2 | 문경에코월드 (용두리슈퍼 포토존) | **null** | 경북 문경시 (문경에코월드, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%AC%B8%EA%B2%BD%EC%97%90%EC%BD%94%EC%9B%94%EB%93%9C%20(%EC%9A%A9%EB%91%90%EB%A6%AC%EC%8A%88%ED%8D%BC%20%ED%8F%AC%ED%86%A0%EC%A1%B4)) | 2건 | [ ] | - |
| 3 | 구랑리역 철로자전거 | **null** | 경북 문경시 (구랑리역, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EA%B5%AC%EB%9E%91%EB%A6%AC%EC%97%AD%20%EC%B2%A0%EB%A1%9C%EC%9E%90%EC%A0%84%EA%B1%B0) | 1건 | [ ] | - |
| 4 | 수원 일월수목원 | 37.28778, 126.97648 | 경기도 수원시 장안구 일월로 61 | [핀](https://map.kakao.com/link/map/%EC%88%98%EC%9B%90%20%EC%9D%BC%EC%9B%94%EC%88%98%EB%AA%A9%EC%9B%90,37.2877810107055,126.976476031701) | [검색](https://map.naver.com/p/search/%EC%88%98%EC%9B%90%20%EC%9D%BC%EC%9B%94%EC%88%98%EB%AA%A9%EC%9B%90) | 1건 | [ ] | - |
| 5 | 그랜드 워커힐 서울 | **null** | 서울 광진구 워커힐로 177 | - | [검색](https://map.naver.com/p/search/%EA%B7%B8%EB%9E%9C%EB%93%9C%20%EC%9B%8C%EC%BB%A4%ED%9E%90%20%EC%84%9C%EC%9A%B8) | 1건 | [ ] | - |

## 《21세기 대군부인》 촬영지 모음 (`perfect-crown-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 경주 오릉 | **null** | 경북 경주시 (오릉, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EA%B2%BD%EC%A3%BC%20%EC%98%A4%EB%A6%89) | 1건 | [ ] | - |
| 2 | 아원고택 (완주 소양 오성한옥마을) | 35.90352, 127.24462 | 전북 완주군 소양면 오성한옥마을 | [핀](https://map.kakao.com/link/map/%EC%95%84%EC%9B%90%EA%B3%A0%ED%83%9D%20(%EC%99%84%EC%A3%BC%20%EC%86%8C%EC%96%91%20%EC%98%A4%EC%84%B1%ED%95%9C%EC%98%A5%EB%A7%88%EC%9D%84),35.9035176790886,127.244621143181) | [검색](https://map.naver.com/p/search/%EC%95%84%EC%9B%90%EA%B3%A0%ED%83%9D%20(%EC%99%84%EC%A3%BC%20%EC%86%8C%EC%96%91%20%EC%98%A4%EC%84%B1%ED%95%9C%EC%98%A5%EB%A7%88%EC%9D%84)) | 2건 | [ ] | - |
| 3 | 덕성여대 종로캠퍼스 양관 | 37.59671, 126.99970 | 서울 종로구 (덕성여대 종로캠퍼스, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EB%8D%95%EC%84%B1%EC%97%AC%EB%8C%80%20%EC%A2%85%EB%A1%9C%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%EC%96%91%EA%B4%80,37.59671028867,126.999697660348) | [검색](https://map.naver.com/p/search/%EB%8D%95%EC%84%B1%EC%97%AC%EB%8C%80%20%EC%A2%85%EB%A1%9C%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%EC%96%91%EA%B4%80) | 1건 | [ ] | - |
| 4 | 경북도청 회랑 | **null** | 경북 안동시 풍천면 (경북도청) | - | [검색](https://map.naver.com/p/search/%EA%B2%BD%EB%B6%81%EB%8F%84%EC%B2%AD%20%ED%9A%8C%EB%9E%91) | 1건 | [ ] | - |

## 《파묘》 촬영지 모음 (`exhuma-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 국립아시아문화전당 (ACC) | **null** | 광주 동구 (국립아시아문화전당, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EA%B5%AD%EB%A6%BD%EC%95%84%EC%8B%9C%EC%95%84%EB%AC%B8%ED%99%94%EC%A0%84%EB%8B%B9%20(ACC)) | 1건 | [ ] | - |
| 2 | 더 플라자 호텔 | 37.56469, 126.97811 | 서울 중구 (더 플라자 호텔, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EB%8D%94%20%ED%94%8C%EB%9D%BC%EC%9E%90%20%ED%98%B8%ED%85%94,37.56469234685201,126.97811069981492) | [검색](https://map.naver.com/p/search/%EB%8D%94%20%ED%94%8C%EB%9D%BC%EC%9E%90%20%ED%98%B8%ED%85%94) | 1건 | [ ] | - |
| 3 | 담양 경상리 느티나무 | 35.15870, 127.04439 | 전남 담양군 가사문학면 경상리 | [핀](https://map.kakao.com/link/map/%EB%8B%B4%EC%96%91%20%EA%B2%BD%EC%83%81%EB%A6%AC%20%EB%8A%90%ED%8B%B0%EB%82%98%EB%AC%B4,35.15869743610564,127.0443851412743) | [검색](https://map.naver.com/p/search/%EB%8B%B4%EC%96%91%20%EA%B2%BD%EC%83%81%EB%A6%AC%20%EB%8A%90%ED%8B%B0%EB%82%98%EB%AC%B4) | 1건 | [ ] | - |
| 4 | 기장 명례리 일대 국도 | **null** | 부산 기장군 장안읍 명례리 일대 | - | [검색](https://map.naver.com/p/search/%EA%B8%B0%EC%9E%A5%20%EB%AA%85%EB%A1%80%EB%A6%AC%20%EC%9D%BC%EB%8C%80%20%EA%B5%AD%EB%8F%84) | 1건 | [ ] | - |
| 5 | 기장 도예관광 힐링촌 부지 (문중산 오픈세트) | **null** | 부산 기장군 (도예관광 힐링촌 부지, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EA%B8%B0%EC%9E%A5%20%EB%8F%84%EC%98%88%EA%B4%80%EA%B4%91%20%ED%9E%90%EB%A7%81%EC%B4%8C%20%EB%B6%80%EC%A7%80%20(%EB%AC%B8%EC%A4%91%EC%82%B0%20%EC%98%A4%ED%94%88%EC%84%B8%ED%8A%B8)) | 1건 | [ ] | - |

## 《정년이》 촬영지 모음 (`jeongnyeon-the-star-is-born-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 논산 션샤인랜드 | **null** | 충남 논산시 연무읍 | - | [검색](https://map.naver.com/p/search/%EB%85%BC%EC%82%B0%20%EC%85%98%EC%83%A4%EC%9D%B8%EB%9E%9C%EB%93%9C) | 1건 | [ ] | - |
| 2 | 합천영상테마파크 | 35.54875, 128.07185 | 경남 합천군 (합천영상테마파크, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%ED%95%A9%EC%B2%9C%EC%98%81%EC%83%81%ED%85%8C%EB%A7%88%ED%8C%8C%ED%81%AC,35.54875124468043,128.0718460684288) | [검색](https://map.naver.com/p/search/%ED%95%A9%EC%B2%9C%EC%98%81%EC%83%81%ED%85%8C%EB%A7%88%ED%8C%8C%ED%81%AC) | 1건 | [ ] | - |
| 3 | 순천드라마촬영장 | **null** | 전남 순천시 (순천드라마촬영장, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%88%9C%EC%B2%9C%EB%93%9C%EB%9D%BC%EB%A7%88%EC%B4%AC%EC%98%81%EC%9E%A5) | 1건 | [ ] | - |

## 《미지의 서울》 서울 촬영지 모음 (`our-unwritten-seoul-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 동대문디자인플라자 (DDP) | 37.56804, 127.01089 | 서울 중구 을지로 281 | [핀](https://map.kakao.com/link/map/%EB%8F%99%EB%8C%80%EB%AC%B8%EB%94%94%EC%9E%90%EC%9D%B8%ED%94%8C%EB%9D%BC%EC%9E%90%20(DDP),37.5680445876689,127.010890355484) | [검색](https://map.naver.com/p/search/%EB%8F%99%EB%8C%80%EB%AC%B8%EB%94%94%EC%9E%90%EC%9D%B8%ED%94%8C%EB%9D%BC%EC%9E%90%20(DDP)) | 1건 | [ ] | - |
| 2 | 광통교 | 37.56883, 126.98118 | 서울 중구 다동 17 | [핀](https://map.kakao.com/link/map/%EA%B4%91%ED%86%B5%EA%B5%90,37.5688291673978,126.981176243504) | [검색](https://map.naver.com/p/search/%EA%B4%91%ED%86%B5%EA%B5%90) | 1건 | [ ] | - |
| 3 | 한빛광장 | 37.56806, 126.98539 | 서울 중구 남대문로10길 51 (삼각동) | [핀](https://map.kakao.com/link/map/%ED%95%9C%EB%B9%9B%EA%B4%91%EC%9E%A5,37.568064097541,126.985386628986) | [검색](https://map.naver.com/p/search/%ED%95%9C%EB%B9%9B%EA%B4%91%EC%9E%A5) | 1건 | [ ] | - |
| 4 | 여의도 LG트윈타워 | 37.52793, 126.92924 | 서울 영등포구 여의대로 128 | [핀](https://map.kakao.com/link/map/%EC%97%AC%EC%9D%98%EB%8F%84%20LG%ED%8A%B8%EC%9C%88%ED%83%80%EC%9B%8C,37.5279271045092,126.929241174348) | [검색](https://map.naver.com/p/search/%EC%97%AC%EC%9D%98%EB%8F%84%20LG%ED%8A%B8%EC%9C%88%ED%83%80%EC%9B%8C) | 1건 | [ ] | - |
| 5 | 익선동한옥거리 | 37.57344, 126.98978 | 서울 종로구 익선동 | [핀](https://map.kakao.com/link/map/%EC%9D%B5%EC%84%A0%EB%8F%99%ED%95%9C%EC%98%A5%EA%B1%B0%EB%A6%AC,37.5734371942191,126.989775723896) | [검색](https://map.naver.com/p/search/%EC%9D%B5%EC%84%A0%EB%8F%99%ED%95%9C%EC%98%A5%EA%B1%B0%EB%A6%AC) | 1건 | [ ] | - |
| 6 | 동작대교 북단 | 37.51555, 126.98324 | 서울 용산구 이촌동 | [핀](https://map.kakao.com/link/map/%EB%8F%99%EC%9E%91%EB%8C%80%EA%B5%90%20%EB%B6%81%EB%8B%A8,37.5155526477108,126.983241165234) | [검색](https://map.naver.com/p/search/%EB%8F%99%EC%9E%91%EB%8C%80%EA%B5%90%20%EB%B6%81%EB%8B%A8) | 1건 | [ ] | - |

## 《오징어 게임》 시즌 2 서울 촬영지 모음 (`squid-game-season-2-seoul`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 탑골공원 | 37.57061, 126.98806 | 서울 종로구 종로 99 | [핀](https://map.kakao.com/link/map/%ED%83%91%EA%B3%A8%EA%B3%B5%EC%9B%90,37.5706125034675,126.988058695758) | [검색](https://map.naver.com/p/search/%ED%83%91%EA%B3%A8%EA%B3%B5%EC%9B%90) | 2건 | [ ] | - |
| 2 | 서강대교 | 37.53731, 126.92521 | 서울 영등포구 여의도동 | [핀](https://map.kakao.com/link/map/%EC%84%9C%EA%B0%95%EB%8C%80%EA%B5%90,37.53731097617321,126.92520714233952) | [검색](https://map.naver.com/p/search/%EC%84%9C%EA%B0%95%EB%8C%80%EA%B5%90) | 1건 | [ ] | - |
| 3 | 을지로 대림상가 앞 | 37.56649, 126.99875 | 서울 중구 을지로4가 | [핀](https://map.kakao.com/link/map/%EC%9D%84%EC%A7%80%EB%A1%9C%20%EB%8C%80%EB%A6%BC%EC%83%81%EA%B0%80%20%EC%95%9E,37.5664927576671,126.998754909258) | [검색](https://map.naver.com/p/search/%EC%9D%84%EC%A7%80%EB%A1%9C%20%EB%8C%80%EB%A6%BC%EC%83%81%EA%B0%80%20%EC%95%9E) | 1건 | [ ] | - |
| 4 | 필운대로 (누하동) | **null** | 서울 종로구 누하동 필운대로 | - | [검색](https://map.naver.com/p/search/%ED%95%84%EC%9A%B4%EB%8C%80%EB%A1%9C%20(%EB%88%84%ED%95%98%EB%8F%99)) | 1건 | [ ] | - |

## 《중증외상센터》 촬영지 모음 (`trauma-code-heroes-on-call-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 이대서울병원 | **null** | 서울 (이대서울병원, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%9D%B4%EB%8C%80%EC%84%9C%EC%9A%B8%EB%B3%91%EC%9B%90) | 2건 | [ ] | - |
| 2 | 베스티안 오송병원 (청주) | **null** | 충북 청주시 (베스티안 오송병원, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%B2%A0%EC%8A%A4%ED%8B%B0%EC%95%88%20%EC%98%A4%EC%86%A1%EB%B3%91%EC%9B%90%20(%EC%B2%AD%EC%A3%BC)) | 1건 | [ ] | - |
| 3 | 서울부민병원 | **null** | 서울 강서구 (서울부민병원, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%84%9C%EC%9A%B8%EB%B6%80%EB%AF%BC%EB%B3%91%EC%9B%90) | 3건 | [ ] | - |
| 4 | 인천 아인병원 | **null** | 인천 (아인병원, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%9D%B8%EC%B2%9C%20%EC%95%84%EC%9D%B8%EB%B3%91%EC%9B%90) | 1건 | [ ] | - |

## 《엄마친구아들》 촬영지 모음 (`love-next-door-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 왕짱구식당 | 37.87696, 127.73577 | 서울 종로구 계동길 83 | [핀](https://map.kakao.com/link/map/%EC%99%95%EC%A7%B1%EA%B5%AC%EC%8B%9D%EB%8B%B9,37.876957034328,127.735765922592) | [검색](https://map.naver.com/p/search/%EC%99%95%EC%A7%B1%EA%B5%AC%EC%8B%9D%EB%8B%B9) | 1건 | [ ] | - |
| 2 | 청운공원 | **null** | 서울 종로구 (청운공원, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%B2%AD%EC%9A%B4%EA%B3%B5%EC%9B%90) | 1건 | [ ] | - |
| 3 | 남산타워 (N서울타워) | **null** | 서울 용산구 (남산, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%82%A8%EC%82%B0%ED%83%80%EC%9B%8C%20(N%EC%84%9C%EC%9A%B8%ED%83%80%EC%9B%8C)) | 1건 | [ ] | - |
| 4 | 송지호해수욕장 | 38.33068, 128.52792 | 미확인 | [핀](https://map.kakao.com/link/map/%EC%86%A1%EC%A7%80%ED%98%B8%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5,38.330684523846,128.52791763044) | [검색](https://map.naver.com/p/search/%EC%86%A1%EC%A7%80%ED%98%B8%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5) | 1건 | [ ] | - |
| 5 | 태백 구와우마을 | 37.20692, 128.98970 | 강원 태백시 (구와우마을, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%ED%83%9C%EB%B0%B1%20%EA%B5%AC%EC%99%80%EC%9A%B0%EB%A7%88%EC%9D%84,37.20692116624646,128.98970026288575) | [검색](https://map.naver.com/p/search/%ED%83%9C%EB%B0%B1%20%EA%B5%AC%EC%99%80%EC%9A%B0%EB%A7%88%EC%9D%84) | 1건 | [ ] | - |

## 《동백꽃 필 무렵》 구룡포 일본인 가옥거리 산책 (`when-the-camellia-blooms-guryongpo`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 구룡포 근대문화역사거리 (옹산 게장골목) | 35.99062, 129.56046 | 경북 포항시 남구 구룡포읍 호미로 277 | [핀](https://map.kakao.com/link/map/%EA%B5%AC%EB%A3%A1%ED%8F%AC%20%EA%B7%BC%EB%8C%80%EB%AC%B8%ED%99%94%EC%97%AD%EC%82%AC%EA%B1%B0%EB%A6%AC%20(%EC%98%B9%EC%82%B0%20%EA%B2%8C%EC%9E%A5%EA%B3%A8%EB%AA%A9),35.9906209643392,129.560455027191) | [검색](https://map.naver.com/p/search/%EA%B5%AC%EB%A3%A1%ED%8F%AC%20%EA%B7%BC%EB%8C%80%EB%AC%B8%ED%99%94%EC%97%AD%EC%82%AC%EA%B1%B0%EB%A6%AC%20(%EC%98%B9%EC%82%B0%20%EA%B2%8C%EC%9E%A5%EA%B3%A8%EB%AA%A9)) | 4건 | [ ] | - |
| 2 | 까멜리아 (구룡포 문화마실) | 35.99146, 129.55981 | 경북 포항시 남구 구룡포읍 (구룡포 일본인 가옥거리 내, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EA%B9%8C%EB%A9%9C%EB%A6%AC%EC%95%84%20(%EA%B5%AC%EB%A3%A1%ED%8F%AC%20%EB%AC%B8%ED%99%94%EB%A7%88%EC%8B%A4),35.9914568496681,129.55981044937) | [검색](https://map.naver.com/p/search/%EA%B9%8C%EB%A9%9C%EB%A6%AC%EC%95%84%20(%EA%B5%AC%EB%A3%A1%ED%8F%AC%20%EB%AC%B8%ED%99%94%EB%A7%88%EC%8B%A4)) | 2건 | [ ] | - |
| 3 | 백두할매게장집 (호호면옥) | **null** | 경북 포항시 남구 구룡포읍 (구룡포 일본인 가옥거리 내, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%B0%B1%EB%91%90%ED%95%A0%EB%A7%A4%EA%B2%8C%EC%9E%A5%EC%A7%91%20(%ED%98%B8%ED%98%B8%EB%A9%B4%EC%98%A5)) | 1건 | [ ] | - |
| 4 | 구룡포공원 계단 (포스터 촬영지) | 35.99054, 129.56160 | 경북 포항시 남구 구룡포읍 구룡포길 153-1 (구룡포 일본인 가옥거리) | [핀](https://map.kakao.com/link/map/%EA%B5%AC%EB%A3%A1%ED%8F%AC%EA%B3%B5%EC%9B%90%20%EA%B3%84%EB%8B%A8%20(%ED%8F%AC%EC%8A%A4%ED%84%B0%20%EC%B4%AC%EC%98%81%EC%A7%80),35.9905388592413,129.561599346426) | [검색](https://map.naver.com/p/search/%EA%B5%AC%EB%A3%A1%ED%8F%AC%EA%B3%B5%EC%9B%90%20%EA%B3%84%EB%8B%A8%20(%ED%8F%AC%EC%8A%A4%ED%84%B0%20%EC%B4%AC%EC%98%81%EC%A7%80)) | 4건 | [ ] | - |

## 《갯마을 차차차》 촬영지 모음 (`hometown-cha-cha-cha-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 청하시장 (공진시장) | **null** | 경북 포항시 북구 청하면 청하시장 | - | [검색](https://map.naver.com/p/search/%EC%B2%AD%ED%95%98%EC%8B%9C%EC%9E%A5%20(%EA%B3%B5%EC%A7%84%EC%8B%9C%EC%9E%A5)) | 3건 | [ ] | - |
| 2 | 사방기념공원 | 36.16482, 129.39586 | 경북 포항시 북구 (사방기념공원, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EC%82%AC%EB%B0%A9%EA%B8%B0%EB%85%90%EA%B3%B5%EC%9B%90,36.16482201943029,129.3958587723502) | [검색](https://map.naver.com/p/search/%EC%82%AC%EB%B0%A9%EA%B8%B0%EB%85%90%EA%B3%B5%EC%9B%90) | 1건 | [ ] | - |
| 3 | 월포해수욕장 | 36.20165, 129.37125 | 경북 포항시 북구 (월포해수욕장, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EC%9B%94%ED%8F%AC%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5,36.2016482179639,129.371254482265) | [검색](https://map.naver.com/p/search/%EC%9B%94%ED%8F%AC%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5) | 2건 | [ ] | - |
| 4 | 청진항 (윤치과 촬영지) | **null** | 경북 포항시 북구 (청진항·청진3리 어민복지회관 일대, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%B2%AD%EC%A7%84%ED%95%AD%20(%EC%9C%A4%EC%B9%98%EA%B3%BC%20%EC%B4%AC%EC%98%81%EC%A7%80)) | 2건 | [ ] | - |
| 5 | 곤륜산 | 36.13470, 129.39158 | 경북 포항시 북구 흥해읍 곤륜산 | [핀](https://map.kakao.com/link/map/%EA%B3%A4%EB%A5%9C%EC%82%B0,36.13469617188841,129.3915845347639) | [검색](https://map.naver.com/p/search/%EA%B3%A4%EB%A5%9C%EC%82%B0) | 1건 | [ ] | - |
| 6 | 석병리 빨간등대 | **null** | 경북 포항시 남구 구룡포읍 석병리 | - | [검색](https://map.naver.com/p/search/%EC%84%9D%EB%B3%91%EB%A6%AC%20%EB%B9%A8%EA%B0%84%EB%93%B1%EB%8C%80) | 1건 | [ ] | - |

## 《우리들의 블루스》 촬영지 모음 (`our-blues-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 고성오일시장 | **null** | 제주 서귀포시 성산읍 (고성오일시장, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EA%B3%A0%EC%84%B1%EC%98%A4%EC%9D%BC%EC%8B%9C%EC%9E%A5) | 1건 | [ ] | - |
| 2 | 가파도 | **null** | 제주 서귀포시 대정읍 가파리 | - | [검색](https://map.naver.com/p/search/%EA%B0%80%ED%8C%8C%EB%8F%84) | 2건 | [ ] | - |
| 3 | 목포 근대역사관 2관 거리 | **null** | 전남 목포시 (근대역사관 2관 일대, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%AA%A9%ED%8F%AC%20%EA%B7%BC%EB%8C%80%EC%97%AD%EC%82%AC%EA%B4%80%202%EA%B4%80%20%EA%B1%B0%EB%A6%AC) | 1건 | [ ] | - |
| 4 | 목포해상케이블카 | **null** | 전남 목포시 (목포해상케이블카, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%AA%A9%ED%8F%AC%ED%95%B4%EC%83%81%EC%BC%80%EC%9D%B4%EB%B8%94%EC%B9%B4) | 1건 | [ ] | - |
| 5 | 목포 건해산물상가 거리 | **null** | 전남 목포시 (건해산물상가 거리, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%AA%A9%ED%8F%AC%20%EA%B1%B4%ED%95%B4%EC%82%B0%EB%AC%BC%EC%83%81%EA%B0%80%20%EA%B1%B0%EB%A6%AC) | 1건 | [ ] | - |

## 《더 글로리》 촬영지 모음 (`the-glory-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 청주 중앙공원 압각수 | **null** | 충북 청주시 상당구 중앙공원 | - | [검색](https://map.naver.com/p/search/%EC%B2%AD%EC%A3%BC%20%EC%A4%91%EC%95%99%EA%B3%B5%EC%9B%90%20%EC%95%95%EA%B0%81%EC%88%98) | 4건 | [ ] | - |
| 2 | 청주 용화사 | **null** | 충북 청주시 (무심천변, 용화사, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%B2%AD%EC%A3%BC%20%EC%9A%A9%ED%99%94%EC%82%AC) | 2건 | [ ] | - |
| 3 | 인천 청라호수공원 바둑 광장 | **null** | 인천 서구 청라호수공원 | - | [검색](https://map.naver.com/p/search/%EC%9D%B8%EC%B2%9C%20%EC%B2%AD%EB%9D%BC%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90%20%EB%B0%94%EB%91%91%20%EA%B4%91%EC%9E%A5) | 2건 | [ ] | - |
| 4 | 강화도 카페 멍때림 | 37.60708, 126.41032 | 인천 강화군 (카페 멍때림, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EA%B0%95%ED%99%94%EB%8F%84%20%EC%B9%B4%ED%8E%98%20%EB%A9%8D%EB%95%8C%EB%A6%BC,37.60707790206626,126.41032456770388) | [검색](https://map.naver.com/p/search/%EA%B0%95%ED%99%94%EB%8F%84%20%EC%B9%B4%ED%8E%98%20%EB%A9%8D%EB%95%8C%EB%A6%BC) | 1건 | [ ] | - |
| 5 | 주문진 소돌 방파제 | **null** | 강원 강릉시 주문진읍 (소돌 방파제, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%A3%BC%EB%AC%B8%EC%A7%84%20%EC%86%8C%EB%8F%8C%20%EB%B0%A9%ED%8C%8C%EC%A0%9C) | 1건 | [ ] | - |

## 《이상한 변호사 우영우》 촬영지 모음 (`extraordinary-attorney-woo-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 카자구루마 (우영우 김밥집) | **null** | 경기 수원시 팔달구 신풍로23번길 61 | - | [검색](https://map.naver.com/p/search/%EC%B9%B4%EC%9E%90%EA%B5%AC%EB%A3%A8%EB%A7%88%20(%EC%9A%B0%EC%98%81%EC%9A%B0%20%EA%B9%80%EB%B0%A5%EC%A7%91)) | 3건 | [ ] | - |
| 2 | 센터필드 WEST동 입구 (법무법인 한바다) | **null** | 서울 강남구 (역삼역 인근 센터필드, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%84%BC%ED%84%B0%ED%95%84%EB%93%9C%20WEST%EB%8F%99%20%EC%9E%85%EA%B5%AC%20(%EB%B2%95%EB%AC%B4%EB%B2%95%EC%9D%B8%20%ED%95%9C%EB%B0%94%EB%8B%A4)) | 1건 | [ ] | - |
| 3 | 소소주점 (일산) | 37.67560, 126.75196 | 경기 고양시 일산 (소소주점, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EC%86%8C%EC%86%8C%EC%A3%BC%EC%A0%90%20(%EC%9D%BC%EC%82%B0),37.67560281777302,126.7519554478468) | [검색](https://map.naver.com/p/search/%EC%86%8C%EC%86%8C%EC%A3%BC%EC%A0%90%20(%EC%9D%BC%EC%82%B0)) | 1건 | [ ] | - |
| 4 | 창원 소덕동 팽나무 (북부리 팽나무) | **null** | 경남 창원시 (소덕동 팽나무, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%B0%BD%EC%9B%90%20%EC%86%8C%EB%8D%95%EB%8F%99%20%ED%8C%BD%EB%82%98%EB%AC%B4%20(%EB%B6%81%EB%B6%80%EB%A6%AC%20%ED%8C%BD%EB%82%98%EB%AC%B4)) | 1건 | [ ] | - |

## 《나의 아저씨》 촬영지 모음 (`my-mister-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 용산 백빈건널목 | **null** | 서울 용산구 (백빈건널목, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%9A%A9%EC%82%B0%20%EB%B0%B1%EB%B9%88%EA%B1%B4%EB%84%90%EB%AA%A9) | 2건 | [ ] | - |
| 2 | 서강껍데기집 (백빈건널목 인근) | **null** | 서울 용산구 백빈건널목 인근 (상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%84%9C%EA%B0%95%EA%BB%8D%EB%8D%B0%EA%B8%B0%EC%A7%91%20(%EB%B0%B1%EB%B9%88%EA%B1%B4%EB%84%90%EB%AA%A9%20%EC%9D%B8%EA%B7%BC)) | 1건 | [ ] | - |
| 3 | 낙산공원 제2전망장 | **null** | 서울 낙산공원 제2전망장 (배드민턴장 앞, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%82%99%EC%82%B0%EA%B3%B5%EC%9B%90%20%EC%A0%9C2%EC%A0%84%EB%A7%9D%EC%9E%A5) | 1건 | [ ] | - |
| 4 | 강화 정수사 | 37.60778, 126.44560 | 인천 강화군 화도 (정수사, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EA%B0%95%ED%99%94%20%EC%A0%95%EC%88%98%EC%82%AC,37.607782286995,126.44560353562) | [검색](https://map.naver.com/p/search/%EA%B0%95%ED%99%94%20%EC%A0%95%EC%88%98%EC%82%AC) | 1건 | [ ] | - |

## 《미스터 션샤인》 촬영지 모음 (`mr-sunshine-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 안동 만휴정 | **null** | 경북 안동시 길안면 묵계리 (만휴정) | - | [검색](https://map.naver.com/p/search/%EC%95%88%EB%8F%99%20%EB%A7%8C%ED%9C%B4%EC%A0%95) | 4건 | [ ] | - |
| 2 | 안동 고산정 | **null** | 경북 안동시 도산면 가송리 (고산정) | - | [검색](https://map.naver.com/p/search/%EC%95%88%EB%8F%99%20%EA%B3%A0%EC%82%B0%EC%A0%95) | 4건 | [ ] | - |
| 3 | 논산 선샤인 스튜디오 | **null** | 충남 논산시 연무읍 봉황로 90 | - | [검색](https://map.naver.com/p/search/%EB%85%BC%EC%82%B0%20%EC%84%A0%EC%83%A4%EC%9D%B8%20%EC%8A%A4%ED%8A%9C%EB%94%94%EC%98%A4) | 3건 | [ ] | - |

## 《기생충》 촬영지 모음 (`parasite-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 돼지쌀슈퍼 (영화 속 우리슈퍼) | 37.55681, 126.96156 | 서울 마포구 손기정로 32 | [핀](https://map.kakao.com/link/map/%EB%8F%BC%EC%A7%80%EC%8C%80%EC%8A%88%ED%8D%BC%20(%EC%98%81%ED%99%94%20%EC%86%8D%20%EC%9A%B0%EB%A6%AC%EC%8A%88%ED%8D%BC),37.5568078213776,126.961563818515) | [검색](https://map.naver.com/p/search/%EB%8F%BC%EC%A7%80%EC%8C%80%EC%8A%88%ED%8D%BC%20(%EC%98%81%ED%99%94%20%EC%86%8D%20%EC%9A%B0%EB%A6%AC%EC%8A%88%ED%8D%BC)) | 4건 | [ ] | - |
| 2 | 기택 동네 계단 (손기정로6길) | 37.55671, 126.96130 | 서울 마포구 손기정로6길 | [핀](https://map.kakao.com/link/map/%EA%B8%B0%ED%83%9D%20%EB%8F%99%EB%84%A4%20%EA%B3%84%EB%8B%A8%20(%EC%86%90%EA%B8%B0%EC%A0%95%EB%A1%9C6%EA%B8%B8),37.5567141213675,126.961299376041) | [검색](https://map.naver.com/p/search/%EA%B8%B0%ED%83%9D%20%EB%8F%99%EB%84%A4%20%EA%B3%84%EB%8B%A8%20(%EC%86%90%EA%B8%B0%EC%A0%95%EB%A1%9C6%EA%B8%B8)) | 2건 | [ ] | - |
| 3 | 자하문터널 계단 | 37.59382, 126.96348 | 서울 종로구 자하문로 219 | [핀](https://map.kakao.com/link/map/%EC%9E%90%ED%95%98%EB%AC%B8%ED%84%B0%EB%84%90%20%EA%B3%84%EB%8B%A8,37.5938208366944,126.963483651851) | [검색](https://map.naver.com/p/search/%EC%9E%90%ED%95%98%EB%AC%B8%ED%84%B0%EB%84%90%20%EA%B3%84%EB%8B%A8) | 2건 | [ ] | - |
| 4 | 스카이피자 (영화 속 피자시대) | 37.50961, 126.93705 | 서울 동작구 노량진로6길 86 | [핀](https://map.kakao.com/link/map/%EC%8A%A4%EC%B9%B4%EC%9D%B4%ED%94%BC%EC%9E%90%20(%EC%98%81%ED%99%94%20%EC%86%8D%20%ED%94%BC%EC%9E%90%EC%8B%9C%EB%8C%80),37.5096063845557,126.937053040459) | [검색](https://map.naver.com/p/search/%EC%8A%A4%EC%B9%B4%EC%9D%B4%ED%94%BC%EC%9E%90%20(%EC%98%81%ED%99%94%20%EC%86%8D%20%ED%94%BC%EC%9E%90%EC%8B%9C%EB%8C%80)) | 3건 | [ ] | - |
| 5 | 건국대학교 실내체육관 | 37.54446, 127.07982 | 서울 광진구 건국대학교 (실내체육관, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EA%B1%B4%EA%B5%AD%EB%8C%80%ED%95%99%EA%B5%90%20%EC%8B%A4%EB%82%B4%EC%B2%B4%EC%9C%A1%EA%B4%80,37.5444634269904,127.079816240262) | [검색](https://map.naver.com/p/search/%EA%B1%B4%EA%B5%AD%EB%8C%80%ED%95%99%EA%B5%90%20%EC%8B%A4%EB%82%B4%EC%B2%B4%EC%9C%A1%EA%B4%80) | 1건 | [ ] | - |

## 《웰컴투 삼달리》 제주 촬영지 모음 (`welcome-to-samdal-ri-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 오조포구 | 33.45735, 126.91497 | 제주 서귀포시 성산읍 오조로 33 | [핀](https://map.kakao.com/link/map/%EC%98%A4%EC%A1%B0%ED%8F%AC%EA%B5%AC,33.4573527366436,126.914971369653) | [검색](https://map.naver.com/p/search/%EC%98%A4%EC%A1%B0%ED%8F%AC%EA%B5%AC) | 3건 | [ ] | - |
| 2 | 럭키편의점 촬영지 (오조리 마을 골목) | **null** | 제주 서귀포시 성산읍 오조리 (마을 골목, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%9F%AD%ED%82%A4%ED%8E%B8%EC%9D%98%EC%A0%90%20%EC%B4%AC%EC%98%81%EC%A7%80%20(%EC%98%A4%EC%A1%B0%EB%A6%AC%20%EB%A7%88%EC%9D%84%20%EA%B3%A8%EB%AA%A9)) | 2건 | [ ] | - |
| 3 | 뿔소라공원 전망대 | 33.27365, 126.17201 | 제주 서귀포시 대정읍 신도리 3125-5 | [핀](https://map.kakao.com/link/map/%EB%BF%94%EC%86%8C%EB%9D%BC%EA%B3%B5%EC%9B%90%20%EC%A0%84%EB%A7%9D%EB%8C%80,33.2736465238825,126.17201320091) | [검색](https://map.naver.com/p/search/%EB%BF%94%EC%86%8C%EB%9D%BC%EA%B3%B5%EC%9B%90%20%EC%A0%84%EB%A7%9D%EB%8C%80) | 1건 | [ ] | - |
| 4 | 도두봉 | 33.50791, 126.46837 | 제주 제주시 도두동 (도두봉, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%EB%8F%84%EB%91%90%EB%B4%89,33.507907109462536,126.46837214335847) | [검색](https://map.naver.com/p/search/%EB%8F%84%EB%91%90%EB%B4%89) | 2건 | [ ] | - |
| 5 | 종달 논길 | 33.49284, 126.90004 | 제주 제주시 구좌읍 종달논길 48 | [핀](https://map.kakao.com/link/map/%EC%A2%85%EB%8B%AC%20%EB%85%BC%EA%B8%B8,33.4928395964629,126.90003799846) | [검색](https://map.naver.com/p/search/%EC%A2%85%EB%8B%AC%20%EB%85%BC%EA%B8%B8) | 1건 | [ ] | - |

## 《만약에 우리》 촬영지 모음 (`manyage-uri-spots`) — 공개

| # | 스팟 | 현재 좌표 | 주소 | 카카오맵 | 네이버 검색 | 출처 | 핀 맞음 | 확인일 |
|---|---|---|---|---|---|---|---|---|
| 1 | 남해 지족마을 | **null** | 경남 남해군 (지족마을, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%82%A8%ED%95%B4%20%EC%A7%80%EC%A1%B1%EB%A7%88%EC%9D%84) | 1건 | [ ] | - |
| 2 | 지족반점 (영화 속 은호식당) | **null** | 경남 남해군 지족마을 (상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%A7%80%EC%A1%B1%EB%B0%98%EC%A0%90%20(%EC%98%81%ED%99%94%20%EC%86%8D%20%EC%9D%80%ED%98%B8%EC%8B%9D%EB%8B%B9)) | 1건 | [ ] | - |
| 3 | 남해 죽방렴 | **null** | 경남 남해군 (죽방렴, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EB%82%A8%ED%95%B4%20%EC%A3%BD%EB%B0%A9%EB%A0%B4) | 1건 | [ ] | - |
| 4 | 태안 파도리해수욕장 | 36.73898, 126.13358 | 충남 태안군 (파도리해수욕장, 상세 주소 확인 필요) | [핀](https://map.kakao.com/link/map/%ED%83%9C%EC%95%88%20%ED%8C%8C%EB%8F%84%EB%A6%AC%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5,36.73898076010471,126.13358173561522) | [검색](https://map.naver.com/p/search/%ED%83%9C%EC%95%88%20%ED%8C%8C%EB%8F%84%EB%A6%AC%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5) | 1건 | [ ] | - |
| 5 | 신당동 다산성곽길 | **null** | 서울 중구 신당동 (다산성곽길, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%8B%A0%EB%8B%B9%EB%8F%99%20%EB%8B%A4%EC%82%B0%EC%84%B1%EA%B3%BD%EA%B8%B8) | 1건 | [ ] | - |
| 6 | 카페 더엠 이천본점 | **null** | 경기 이천시 (카페 더엠 이천본점, 상세 주소 확인 필요) | - | [검색](https://map.naver.com/p/search/%EC%B9%B4%ED%8E%98%20%EB%8D%94%EC%97%A0%20%EC%9D%B4%EC%B2%9C%EB%B3%B8%EC%A0%90) | 1건 | [ ] | - |

