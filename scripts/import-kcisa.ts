/**
 * 한국문화정보원 "미디어 콘텐츠 영상 촬영지" CSV 를 읽어 작품별 촬영지 모음 코스로 만들고
 * data/initial-walks.json 에 병합합니다.
 *
 * 준비:   data/raw/kcisa-locations.csv 에 CSV 를 넣어 두세요 (공공데이터포털에서 받은 파일, UTF-8 또는 EUC-KR 자동 감지)
 * 실행:   npm run import:kcisa
 *         npm run import:kcisa -- --dry-run         # 저장하지 않고 결과만 미리 보기
 *
 * 하는 일
 *  1) 인코딩(UTF-8 / EUC-KR)과 구분자를 자동 감지해 CSV 를 읽습니다.
 *  2) 장르 컬럼으로 드라마·영화만 남깁니다 (예능·다큐·광고·뮤직비디오 등은 제외).
 *  3) 작품별로 묶어 다음 형태의 코스를 만듭니다.
 *        course_format = SPOT_COLLECTION (촬영지 모음: 지도에 핀만, 동선 없음)
 *        data_tier     = PUBLIC_DATA     (화면에 "공공데이터 기반 · 현장 미검수" 배지)
 *        is_published  = true
 *  4) data/initial-walks.json 에 병합합니다.
 *        - 이미 있는 CURATED(사람이 검수한) 코스는 절대 덮어쓰지 않습니다.
 *        - 같은 작품에 CURATED 코스가 이미 있으면 모음 코스를 만들지 않습니다 (--include-curated-works 로 해제)
 *        - 이전에 가져온 PUBLIC_DATA 코스는 같은 ID 로 갱신됩니다 (다시 실행해도 중복되지 않음)
 *
 * 원칙: CSV 에 없는 값은 만들지 않습니다. 장면·사진 팁은 TODO_VERIFY, 영업시간·입장료·확인일은 null,
 *       좌표는 CSV 값이 한국 범위 안일 때만 사용합니다 (비어 있으면 npm run enrich:geo 로 채울 수 있습니다).
 *
 * 옵션
 *   --input <경로>            CSV 경로 (기본 data/raw/kcisa-locations.csv)
 *   --data <경로>             병합 대상 JSON (기본 data/initial-walks.json)
 *   --dry-run                 저장하지 않고 요약만 출력
 *   --encoding utf-8|euc-kr   자동 감지가 틀렸을 때 강제 지정
 *   --media drama|movie       장르 컬럼이 없을 때 모든 행을 이 매체로 처리
 *   --map 항목=헤더,...        컬럼을 자동으로 못 찾을 때 직접 지정
 *                             항목: title place genre roadAddress lotAddress lat lng year titleEn placeEn
 *                             예) --map title=작품명,place=촬영지명,genre=콘텐츠유형
 *   --source-url <URL>        모든 스팟의 source_urls 에 넣을 출처 URL (데이터셋 페이지 주소 등)
 *   --min-spots <N>           스팟이 N곳 미만인 작품은 코스로 만들지 않음 (기본 1)
 *   --include-curated-works   CURATED 코스가 이미 있는 작품도 촬영지 모음을 추가로 만듭니다
 *   --no-backup               data/initial-walks.json.bak 백업을 만들지 않음
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodeCsvBuffer, detectDelimiter, parseCsv, type CsvEncoding } from './lib/csv';
import { isSameData, readValidatedData, validateMerged, writeLocalData } from './lib/data-file';
import {
  COLUMN_LABELS,
  buildImportData,
  extractRecords,
  parseColumnOverrides,
  resolveColumns,
  type ColumnKey,
  type MediaType,
} from './lib/kcisa-core';
import { describeReport, mergeData } from './lib/merge-data';
import type { LocalData } from '../src/lib/schema';

interface CliOptions {
  input: string;
  data: string;
  dryRun: boolean;
  encoding: CsvEncoding | undefined;
  media: MediaType | null;
  map: string;
  sourceUrl: string | null;
  minSpots: number;
  includeCuratedWorks: boolean;
  backup: boolean;
  help: boolean;
}

const VALUE_FLAGS = new Set(['--input', '--data', '--encoding', '--media', '--map', '--source-url', '--min-spots']);
const BOOLEAN_FLAGS = new Set(['--dry-run', '--include-curated-works', '--no-backup', '--help', '-h']);

function parseArgs(argv: string[]): { options: CliOptions; errors: string[] } {
  const errors: string[] = [];
  const options: CliOptions = {
    input: 'data/raw/kcisa-locations.csv',
    data: 'data/initial-walks.json',
    dryRun: false,
    encoding: undefined,
    media: null,
    map: '',
    sourceUrl: null,
    minSpots: 1,
    includeCuratedWorks: false,
    backup: true,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    let flag = argv[i];
    let value: string | undefined;
    const eq = flag.indexOf('=');
    if (flag.startsWith('--') && eq > 0) {
      value = flag.slice(eq + 1);
      flag = flag.slice(0, eq);
    }

    if (BOOLEAN_FLAGS.has(flag)) {
      if (flag === '--dry-run') options.dryRun = true;
      else if (flag === '--include-curated-works') options.includeCuratedWorks = true;
      else if (flag === '--no-backup') options.backup = false;
      else options.help = true;
      continue;
    }
    if (!VALUE_FLAGS.has(flag)) {
      errors.push(`알 수 없는 옵션: ${argv[i]}`);
      continue;
    }
    if (value === undefined) {
      value = argv[i + 1];
      i += 1;
    }
    if (value === undefined || value.startsWith('--')) {
      errors.push(`${flag} 뒤에 값이 필요합니다`);
      continue;
    }

    switch (flag) {
      case '--input':
        options.input = value;
        break;
      case '--data':
        options.data = value;
        break;
      case '--encoding': {
        const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normalized === 'utf8') options.encoding = 'utf-8';
        else if (normalized === 'euckr' || normalized === 'cp949') options.encoding = 'euc-kr';
        else errors.push(`--encoding 은 utf-8 또는 euc-kr 만 가능합니다 (받은 값: ${value})`);
        break;
      }
      case '--media':
        if (value === 'drama' || value === 'movie') options.media = value;
        else errors.push(`--media 는 drama 또는 movie 만 가능합니다 (받은 값: ${value})`);
        break;
      case '--map':
        options.map = value;
        break;
      case '--source-url':
        options.sourceUrl = value;
        break;
      case '--min-spots': {
        const n = Number(value);
        if (Number.isInteger(n) && n >= 1) options.minSpots = n;
        else errors.push(`--min-spots 는 1 이상의 정수여야 합니다 (받은 값: ${value})`);
        break;
      }
      default:
        break;
    }
  }
  return { options, errors };
}

function printUsage(): void {
  console.log(
    [
      '사용법: npm run import:kcisa -- [옵션]',
      '  --input <경로>            CSV 경로 (기본 data/raw/kcisa-locations.csv)',
      '  --data <경로>             병합 대상 JSON (기본 data/initial-walks.json)',
      '  --dry-run                 저장하지 않고 요약만 출력',
      '  --encoding utf-8|euc-kr   인코딩 강제 지정 (기본: 자동 감지)',
      '  --media drama|movie       장르 컬럼이 없을 때 모든 행을 이 매체로 처리',
      '  --map 항목=헤더,...        컬럼 직접 지정 (title place genre roadAddress lotAddress lat lng year titleEn placeEn)',
      '  --source-url <URL>        스팟 source_urls 에 넣을 출처 URL',
      '  --min-spots <N>           스팟이 N곳 미만인 작품은 제외 (기본 1)',
      '  --include-curated-works   CURATED 코스가 있는 작품에도 촬영지 모음을 추가',
      '  --no-backup               .bak 백업 안 만듦',
    ].join('\n'),
  );
}

function main(): void {
  const { options, errors } = parseArgs(process.argv.slice(2));
  if (options.help) {
    printUsage();
    return;
  }
  if (errors.length > 0) {
    errors.forEach((message) => console.error(`  - ${message}`));
    printUsage();
    process.exitCode = 1;
    return;
  }

  const inputPath = resolve(process.cwd(), options.input);
  const dataPath = resolve(process.cwd(), options.data);

  if (!existsSync(inputPath)) {
    console.error(`CSV 파일이 없습니다: ${inputPath}`);
    console.error('공공데이터포털(data.go.kr)에서 영상 촬영지 CSV 를 내려받아 위 경로에 저장한 뒤 다시 실행하세요.');
    console.error('(다른 경로를 쓰려면 --input <경로>)');
    process.exitCode = 1;
    return;
  }

  /* ---- 1) 읽기 ---- */
  const decoded = decodeCsvBuffer(readFileSync(inputPath), options.encoding);
  const delimiter = detectDelimiter(decoded.text);
  const rows = parseCsv(decoded.text, delimiter);
  const delimiterName = delimiter === '\t' ? '탭' : delimiter === ',' ? '쉼표' : delimiter;
  console.log(
    `[import-kcisa] ${inputPath}\n  인코딩 ${decoded.encoding}${decoded.detected ? ' (자동 감지)' : ' (지정)'} / 구분자 ${delimiterName} / 데이터 ${Math.max(0, rows.length - 1)}행`,
  );
  if (rows.length < 2) {
    console.error('데이터 행이 없습니다. CSV 파일 내용을 확인하세요.');
    process.exitCode = 1;
    return;
  }

  /* ---- 2) 컬럼 찾기 ---- */
  const headers = rows[0];
  const parsedMap = parseColumnOverrides(options.map);
  if (parsedMap.errors.length > 0) {
    parsedMap.errors.forEach((message) => console.error(`  - ${message}`));
    process.exitCode = 1;
    return;
  }
  const resolution = resolveColumns(headers, parsedMap.overrides, { forceMedia: options.media });
  if (resolution.problems.length > 0) {
    console.error('컬럼을 자동으로 찾지 못했습니다:');
    resolution.problems.forEach((message) => console.error(`  - ${message}`));
    console.error(`\nCSV 헤더: ${headers.map((header, index) => `[${index}] ${header}`).join('  ')}`);
    console.error('--map 으로 직접 지정하세요. 예) --map title=작품명,place=촬영지명,genre=콘텐츠유형');
    process.exitCode = 1;
    return;
  }
  console.log('  사용하는 컬럼:');
  for (const key of Object.keys(resolution.columns) as ColumnKey[]) {
    const index = resolution.columns[key];
    if (index !== null) console.log(`    ${COLUMN_LABELS[key]} <- "${headers[index]}"`);
  }

  /* ---- 3) 드라마·영화만 추려서 작품별로 묶기 ---- */
  const { records, stats } = extractRecords(rows, resolution.columns, { forceMedia: options.media });
  if (stats.genreCounts.size > 0) {
    const top = [...stats.genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
    console.log(`  장르 값 분포(상위 ${top.length}): ${top.map(([name, n]) => `${name} ${n}`).join(', ')}`);
  }
  console.log(
    `  전체 ${stats.totalRows}행 -> 드라마·영화 ${stats.keptRows}행 (장르 제외 ${stats.excludedByGenre}, 작품명/촬영지명 누락 ${stats.missingTitleOrPlace})`,
  );
  if (records.length === 0) {
    console.error('드라마·영화로 분류된 행이 없습니다. 위 "장르 값 분포"를 보고 --map genre=<컬럼> 을 확인하세요.');
    process.exitCode = 1;
    return;
  }

  const built = buildImportData(records, stats, { sourceUrl: options.sourceUrl, minSpots: options.minSpots });
  if (built.sourceUrlIgnored) console.warn(`  경고: --source-url 이 올바른 http(s) 주소가 아니어서 무시했습니다: ${options.sourceUrl}`);
  console.log(
    `  작품 ${built.data.works.length}개 / 촬영지 모음 코스 ${built.data.walks.length}개 / 스팟 ${stats.spotCount}곳 ` +
      `(같은 작품 안 중복 ${stats.duplicatePlaces}, 좌표 있음 ${stats.spotsWithCoords}, 좌표 값 이상으로 비움 ${stats.invalidCoords}, 스팟 부족으로 제외한 작품 ${stats.droppedSmallGroups})`,
  );
  if (built.data.walks.length === 0) {
    console.error('만들어진 코스가 없습니다. (--min-spots 값을 확인하세요)');
    process.exitCode = 1;
    return;
  }

  /* ---- 4) 병합 ---- */
  let baseData: LocalData;
  if (existsSync(dataPath)) {
    const read = readValidatedData(dataPath);
    if (!read.ok) {
      console.error(`${dataPath} 가 스키마 검증에 실패했습니다. 먼저 npm run validate:data 로 고치세요:`);
      read.errors.forEach((message) => console.error(`  - ${message}`));
      process.exitCode = 1;
      return;
    }
    baseData = read.data;
  } else {
    console.warn(`  ${dataPath} 가 없어 새로 만듭니다.`);
    baseData = { works: [], walks: [] };
  }

  const merged = mergeData(baseData, built.data, {
    replacePublicData: true,
    skipWorksWithCurated: !options.includeCuratedWorks,
  });
  console.log('\n[병합 결과]');
  describeReport(merged.report).forEach((line) => console.log(`  ${line}`));

  const invalid = validateMerged(merged.data);
  if (invalid.length > 0) {
    console.error('\n병합 결과가 스키마 검증에 실패해 저장하지 않았습니다:');
    invalid.forEach((message) => console.error(`  - ${message}`));
    process.exitCode = 1;
    return;
  }

  const changed = !isSameData(baseData, merged.data);
  if (options.dryRun) {
    console.log('\n--dry-run 이라 저장하지 않았습니다.');
    return;
  }
  if (!changed) {
    console.log('\n기존 데이터와 내용이 완전히 같아 저장하지 않았습니다.');
    return;
  }

  const { backupPath } = writeLocalData(dataPath, merged.data, options.backup);
  console.log(`\n저장 완료: ${dataPath}${backupPath ? `\n백업: ${backupPath}` : ''}`);
  console.log('다음 단계:');
  console.log('  1) npm run validate:data    데이터 검증');
  console.log('  2) npm run enrich:geo -- --include-public   좌표가 비어 있는 스팟을 카카오 주소 검색으로 채우기 (선택)');
  console.log('  3) npm run generate:seed    supabase/seed.sql 갱신 (스팟이 많으면 seed-spots/ 로 나뉩니다)');
}

main();
