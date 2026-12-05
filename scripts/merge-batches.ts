/**
 * data/batches/*.json 에 쌓아 둔 배치 파일을 모두 읽어 data/initial-walks.json 에 중복 없이 병합합니다.
 *
 * 실행:   npm run merge:batches
 *         npm run merge:batches -- --dry-run          # 저장하지 않고 결과만 미리 보기
 *
 * 배치 파일 형식: data/initial-walks.json 과 같은 구조  { "works": [...], "walks": [ { ..., "spots": [...] } ] }
 *   - npm run extract 로 만든 초안을 옮겨 담거나, 사람이 여러 명이 나눠서 작성한 파일을 그대로 넣으면 됩니다.
 *   - data_tier 를 생략하면 CURATED(사람이 검수한 코스)로 취급합니다.
 *   - 파일 이름이 _ 로 시작하면 무시합니다 (템플릿/메모용).
 *
 * 병합 규칙 (scripts/lib/merge-data.ts)
 *   1) 이미 있는 CURATED 코스는 덮어쓰지 않습니다. (같은 id 또는 같은 slug 이면 새 항목을 버립니다)
 *   2) 같은 작품은 id -> slug -> 한글 제목+매체+연도 순으로 찾아 기존 작품을 재사용합니다.
 *   3) 이미 있는 PUBLIC_DATA 코스는, 배치의 같은 코스가 CURATED 이면 교체(승격)합니다.
 *      배치도 PUBLIC_DATA 이면 --replace-public 을 줄 때만 교체합니다.
 *   4) 파일은 이름순으로 처리하며, 여러 파일에 같은 코스가 있으면 먼저 처리한 파일이 우선합니다.
 *   5) 병합 결과 전체가 스키마를 통과해야 저장합니다. 배치 파일 하나라도 형식이 틀리면 아무것도 저장하지 않습니다
 *      (--skip-invalid 를 주면 틀린 파일만 건너뛰고 나머지를 병합).
 *
 * 병합한 뒤에도 배치 파일은 지우지 않습니다. 다시 실행해도 중복은 건너뛰므로 안전합니다.
 *
 * 옵션
 *   --dir <경로>        배치 폴더 (기본 data/batches)
 *   --data <경로>       병합 대상 JSON (기본 data/initial-walks.json)
 *   --dry-run           저장하지 않고 요약만 출력
 *   --replace-public    이미 있는 PUBLIC_DATA 코스를 배치의 PUBLIC_DATA 코스로 교체
 *   --skip-invalid      형식이 틀린 배치 파일은 건너뛰고 나머지만 병합
 *   --no-backup         data/initial-walks.json.bak 백업을 만들지 않음
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { isSameData, readValidatedData, validateMerged, writeLocalData } from './lib/data-file';
import { describeReport, mergeData, type MergeReport } from './lib/merge-data';
import type { LocalData } from '../src/lib/schema';

interface CliOptions {
  dir: string;
  data: string;
  dryRun: boolean;
  replacePublic: boolean;
  skipInvalid: boolean;
  backup: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): { options: CliOptions; errors: string[] } {
  const errors: string[] = [];
  const options: CliOptions = {
    dir: 'data/batches',
    data: 'data/initial-walks.json',
    dryRun: false,
    replacePublic: false,
    skipInvalid: false,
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

    switch (flag) {
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--replace-public':
        options.replacePublic = true;
        break;
      case '--skip-invalid':
        options.skipInvalid = true;
        break;
      case '--no-backup':
        options.backup = false;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      case '--dir':
      case '--data': {
        if (value === undefined) {
          value = argv[i + 1];
          i += 1;
        }
        if (value === undefined || value.startsWith('--')) {
          errors.push(`${flag} 뒤에 값이 필요합니다`);
        } else if (flag === '--dir') {
          options.dir = value;
        } else {
          options.data = value;
        }
        break;
      }
      default:
        errors.push(`알 수 없는 옵션: ${argv[i]}`);
    }
  }
  return { options, errors };
}

function printUsage(): void {
  console.log(
    [
      '사용법: npm run merge:batches -- [옵션]',
      '  --dir <경로>        배치 폴더 (기본 data/batches)',
      '  --data <경로>       병합 대상 JSON (기본 data/initial-walks.json)',
      '  --dry-run           저장하지 않고 요약만 출력',
      '  --replace-public    이미 있는 PUBLIC_DATA 코스를 배치의 PUBLIC_DATA 코스로 교체',
      '  --skip-invalid      형식이 틀린 배치 파일은 건너뛰고 나머지만 병합',
      '  --no-backup         .bak 백업 안 만듦',
    ].join('\n'),
  );
}

function sumReports(reports: MergeReport[]): MergeReport {
  const total: MergeReport = {
    addedWorks: 0,
    reusedWorks: 0,
    addedWalks: 0,
    upgradedWalks: 0,
    replacedWalks: 0,
    addedSpots: 0,
    protectedCurated: [],
    skippedExisting: [],
    skippedCuratedWork: [],
    droppedNoWork: [],
    droppedSpots: [],
    renumbered: [],
  };
  for (const report of reports) {
    total.addedWorks += report.addedWorks;
    total.reusedWorks += report.reusedWorks;
    total.addedWalks += report.addedWalks;
    total.upgradedWalks += report.upgradedWalks;
    total.replacedWalks += report.replacedWalks;
    total.addedSpots += report.addedSpots;
    total.protectedCurated.push(...report.protectedCurated);
    total.skippedExisting.push(...report.skippedExisting);
    total.skippedCuratedWork.push(...report.skippedCuratedWork);
    total.droppedNoWork.push(...report.droppedNoWork);
    total.droppedSpots.push(...report.droppedSpots);
    total.renumbered.push(...report.renumbered);
  }
  return total;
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

  const batchDir = resolve(process.cwd(), options.dir);
  const dataPath = resolve(process.cwd(), options.data);

  if (!existsSync(batchDir) || !statSync(batchDir).isDirectory()) {
    console.log(`배치 폴더가 없습니다: ${batchDir}\n폴더를 만들고 *.json 배치 파일을 넣은 뒤 다시 실행하세요.`);
    return;
  }

  const files = readdirSync(batchDir)
    .filter((name) => name.toLowerCase().endsWith('.json') && !name.startsWith('_') && !name.startsWith('.'))
    .sort((a, b) => a.localeCompare(b));
  if (files.length === 0) {
    console.log(`병합할 배치 파일이 없습니다 (${batchDir}/*.json).`);
    return;
  }

  /* ---- 대상 데이터 ---- */
  let current: LocalData;
  let original: LocalData;
  if (existsSync(dataPath)) {
    const read = readValidatedData(dataPath);
    if (!read.ok) {
      console.error(`${dataPath} 가 스키마 검증에 실패했습니다. 먼저 npm run validate:data 로 고치세요:`);
      read.errors.forEach((message) => console.error(`  - ${message}`));
      process.exitCode = 1;
      return;
    }
    current = read.data;
    original = read.data;
  } else {
    console.warn(`${dataPath} 가 없어 새로 만듭니다.`);
    current = { works: [], walks: [] };
    original = current;
  }

  /* ---- 배치 파일 읽기 + 검증 ---- */
  console.log(`[merge-batches] ${batchDir} 의 배치 파일 ${files.length}개`);
  const valid: Array<{ name: string; data: LocalData }> = [];
  const invalid: Array<{ name: string; errors: string[] }> = [];
  for (const name of files) {
    const read = readValidatedData(resolve(batchDir, name));
    if (read.ok) valid.push({ name, data: read.data });
    else invalid.push({ name, errors: read.errors });
  }

  if (invalid.length > 0) {
    console.error(`\n형식이 올바르지 않은 배치 파일 ${invalid.length}개:`);
    for (const item of invalid) {
      console.error(`  ${item.name}`);
      item.errors.forEach((message) => console.error(`    - ${message}`));
    }
    if (!options.skipInvalid) {
      console.error('\n아무것도 저장하지 않았습니다. 파일을 고치거나 --skip-invalid 로 틀린 파일만 건너뛰세요.');
      process.exitCode = 1;
      return;
    }
    console.warn('\n--skip-invalid: 위 파일은 건너뛰고 나머지를 병합합니다.');
  }
  if (valid.length === 0) {
    console.error('병합할 수 있는 배치 파일이 없습니다.');
    process.exitCode = 1;
    return;
  }

  /* ---- 병합 (파일 이름순) ---- */
  const reports: MergeReport[] = [];
  for (const batch of valid) {
    const result = mergeData(current, batch.data, {
      replacePublicData: options.replacePublic,
      skipWorksWithCurated: false,
    });
    current = result.data;
    reports.push(result.report);
    console.log(`\n- ${batch.name}  (작품 ${batch.data.works.length}, 코스 ${batch.data.walks.length})`);
    describeReport(result.report).forEach((line) => console.log(`    ${line}`));
  }

  const total = sumReports(reports);
  console.log('\n[전체 합계]');
  console.log(`  작품 +${total.addedWorks} / 코스 +${total.addedWalks} (교체 ${total.replacedWalks}, 승격 ${total.upgradedWalks}) / 스팟 ${total.addedSpots}`);
  console.log(
    `  건너뜀: CURATED 보호 ${total.protectedCurated.length}, 이미 있음 ${total.skippedExisting.length}, 작품 없음 ${total.droppedNoWork.length}, 스팟 ${total.droppedSpots.length}`,
  );

  const invalidMerged = validateMerged(current);
  if (invalidMerged.length > 0) {
    console.error('\n병합 결과가 스키마 검증에 실패해 저장하지 않았습니다:');
    invalidMerged.forEach((message) => console.error(`  - ${message}`));
    process.exitCode = 1;
    return;
  }

  const changed = !isSameData(original, current);
  if (options.dryRun) {
    console.log('\n--dry-run 이라 저장하지 않았습니다.');
    return;
  }
  if (!changed) {
    console.log('\n기존 데이터와 내용이 완전히 같아 저장하지 않았습니다.');
    return;
  }

  const { backupPath } = writeLocalData(dataPath, current, options.backup);
  console.log(`\n저장 완료: ${dataPath}${backupPath ? `\n백업: ${backupPath}` : ''}`);
  console.log('다음 단계:  npm run validate:data  ->  npm run generate:seed');
}

main();
