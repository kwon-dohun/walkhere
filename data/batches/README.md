# data/batches

`data/initial-walks.json` 과 같은 형식(`{ "works": [...], "walks": [...] }`)의 JSON 파일을 여러 개 넣어 두는 곳입니다.

- 실행: `npm run merge:batches -- --dry-run` → `npm run merge:batches`
- 파일 이름 순서대로 병합합니다. `_` 나 `.` 으로 시작하는 파일은 무시합니다.
- 검수된 코스는 `data_tier: "CURATED"`, 자동 생성 코스는 `"PUBLIC_DATA"` 로 적습니다. (생략하면 CURATED)
