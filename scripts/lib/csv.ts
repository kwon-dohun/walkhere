/**
 * CSV 읽기 도구 (의존성 없음).
 *  - decodeCsvBuffer : UTF-8 / EUC-KR(CP949) 자동 감지 후 문자열로 변환
 *  - parseCsv        : 따옴표·줄바꿈·구분자(쉼표/탭/세미콜론/파이프)를 처리하는 RFC 4180 호환 파서
 */

export type CsvEncoding = 'utf-8' | 'euc-kr';

export interface DecodedCsv {
  text: string;
  encoding: CsvEncoding;
  /** 자동 감지했는지, 사용자가 --encoding 으로 지정했는지 */
  detected: boolean;
}

function decodeAs(buffer: Uint8Array, encoding: CsvEncoding, fatal: boolean): string {
  return new TextDecoder(encoding, { fatal }).decode(buffer);
}

/**
 * 바이트를 문자열로 바꿉니다.
 *  1) 엄격한(fatal) UTF-8 로 먼저 읽어 보고, 잘못된 바이트가 하나라도 있으면
 *  2) EUC-KR(실제로는 CP949 를 포함하는 WHATWG euc-kr)로 읽습니다.
 * 공공데이터 CSV 는 엑셀로 저장된 EUC-KR 인 경우가 많습니다. ASCII 만 있는 파일은 UTF-8 로 처리됩니다.
 */
export function decodeCsvBuffer(buffer: Uint8Array, forced?: CsvEncoding): DecodedCsv {
  if (forced) {
    return { text: stripBom(decodeAs(buffer, forced, false)), encoding: forced, detected: false };
  }

  try {
    return { text: stripBom(decodeAs(buffer, 'utf-8', true)), encoding: 'utf-8', detected: true };
  } catch {
    // UTF-8 이 아님 -> EUC-KR 시도
  }

  try {
    return { text: stripBom(decodeAs(buffer, 'euc-kr', false)), encoding: 'euc-kr', detected: true };
  } catch {
    throw new Error(
      '이 Node.js 에서는 EUC-KR 디코더를 쓸 수 없습니다(ICU 가 빠진 빌드). ' +
        'CSV 를 UTF-8 로 다시 저장하거나(엑셀: 다른 이름으로 저장 > CSV UTF-8), 공식 Node.js 18+ 를 사용하세요.',
    );
  }
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

const DELIMITER_CANDIDATES = [',', '\t', ';', '|'] as const;

/** 첫 줄(헤더)에서 따옴표 밖의 구분자 후보를 세어 가장 많은 것을 고릅니다. 기본은 쉼표 */
export function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r\n|\n|\r/, 1)[0] ?? '';
  let best = ',';
  let bestCount = 0;
  for (const candidate of DELIMITER_CANDIDATES) {
    let count = 0;
    let inQuotes = false;
    for (const ch of firstLine) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === candidate && !inQuotes) count += 1;
    }
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}

/**
 * 문자열 전체를 행/열 배열로 바꿉니다.
 *  - "..." 로 감싼 칸 안의 쉼표·줄바꿈·"" (이스케이프된 따옴표)를 처리합니다.
 *  - 완전히 빈 줄은 건너뜁니다. 칸 앞뒤 공백은 trim 합니다.
 */
export function parseCsv(text: string, delimiter: string = detectDelimiter(text)): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"' && cell.trim() === '') {
      cell = '';
      inQuotes = true;
    } else if (ch === delimiter) {
      endCell();
    } else if (ch === '\n') {
      endRow();
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      endRow();
    } else {
      cell += ch;
    }
  }
  // 마지막 줄에 줄바꿈이 없는 경우
  if (cell !== '' || row.length > 0) endRow();

  return rows;
}
