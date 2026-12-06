/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 도입 전 체험에 올린 거래 파일(CSV·xlsx)을 브라우저 안에서만 표로 읽고, 머리말 줄과 열(주문번호·결제일·이용완료일·금액·취소)을 추측해 고른 열 맞추기대로 체험 거래 목록으로 바꿉니다.
 */

export const MAX_ROWS = 5000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** 체험 계산에 필요한 열. required는 꼭 골라야 하는 열입니다. */
export const FIELDS = [
  {
    key: "paidAt",
    label: "결제일",
    required: true,
    names: [
      "결제일",
      "결제일시",
      "승인일",
      "승인일시",
      "거래일",
      "거래일시",
      "주문일",
      "주문일시",
      "paidat",
      "paid_at",
      "approvedat",
      "orderdate",
    ],
  },
  {
    key: "amount",
    label: "금액",
    required: true,
    names: [
      "금액",
      "결제금액",
      "거래금액",
      "승인금액",
      "주문금액",
      "판매금액",
      "amount",
      "totalamount",
      "price",
    ],
  },
  {
    key: "completedAt",
    label: "이용완료일",
    hint: "비워 두면 모두 이용 전으로 봅니다",
    names: [
      "이용완료일",
      "이용완료일시",
      "이용일",
      "완료일",
      "탑승일",
      "배송완료일",
      "구매확정일",
      "completedat",
      "completed_at",
      "usedat",
      "used_at",
      "deliveredat",
    ],
  },
  {
    key: "canceled",
    label: "취소·상태",
    hint: "취소·환불이라고 적힌 건을 환불로 봅니다",
    names: ["취소", "취소여부", "거래상태", "결제상태", "상태", "canceled", "cancelled", "status"],
  },
  {
    key: "orderId",
    label: "주문번호",
    hint: "비워 두면 번호를 새로 붙입니다",
    names: [
      "주문번호",
      "거래번호",
      "주문id",
      "결제번호",
      "orderid",
      "order_id",
      "orderno",
      "order_no",
    ],
  },
];

const norm = (s) =>
  String(s ?? "")
    .replace(/[\s_\-()·]/g, "")
    .toLowerCase();

// ── CSV ──

function splitCsvLine(line, sep) {
  const cells = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === sep && !quoted) {
      cells.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

/** CSV 글을 칸 배열로 바꿉니다. 쉼표 대신 탭·세미콜론으로 나뉜 파일도 첫 줄을 보고 고릅니다. */
export function csvToGrid(text) {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  const first = lines.find((l) => l.trim()) ?? "";
  const sep = ["\t", ";", ","].reduce((best, s) =>
    first.split(s).length > first.split(best).length ? s : best,
  );
  return lines.map((l) => (l.trim() ? splitCsvLine(l, sep) : []));
}

// ── xlsx (압축된 XML 묶음) ──

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** zip 목차를 읽어 이름 → 압축 해제 함수를 돌려줍니다. */
function zipEntries(buffer) {
  const view = new DataView(buffer);
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("엑셀 파일을 읽지 못했습니다. xlsx 형식인지 확인해 주세요.");
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const entries = {};
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = decoder.decode(new Uint8Array(buffer, p + 46, nameLen));
    entries[name] = async () => {
      const start =
        local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const raw = new Uint8Array(buffer, start, size);
      const bytes = method === 0 ? raw : method === 8 ? await inflate(raw) : null;
      if (!bytes) throw new Error("지원하지 않는 엑셀 압축 방식입니다.");
      return decoder.decode(bytes);
    };
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

const xml = (text) => new DOMParser().parseFromString(text, "application/xml");
const tags = (node, name) => [...node.getElementsByTagNameNS("*", name)];
const textOf = (node) =>
  tags(node, "t")
    .map((t) => t.textContent)
    .join("");

function colIndex(ref) {
  let n = 0;
  for (const ch of ref.replace(/\d+$/, "")) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: xlsx 파일의 첫 번째 시트를 칸 배열로 읽습니다. 공유 문자열·직접 입력 문자열·숫자를 구분하고, 숫자는 날짜 일련번호일 수 있어 숫자 그대로 둡니다.
 */
export async function xlsxToGrid(buffer) {
  const files = zipEntries(buffer);
  let sheetPath = "xl/worksheets/sheet1.xml";
  if (files["xl/workbook.xml"] && files["xl/_rels/workbook.xml.rels"]) {
    const book = xml(await files["xl/workbook.xml"]());
    const first = tags(book, "sheet")[0];
    const rid =
      first?.getAttributeNS(
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        "id",
      ) ?? first?.getAttribute("r:id");
    const rel = tags(xml(await files["xl/_rels/workbook.xml.rels"]()), "Relationship").find(
      (r) => r.getAttribute("Id") === rid,
    );
    const target = rel?.getAttribute("Target");
    if (target)
      sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
  }
  if (!files[sheetPath]) throw new Error("엑셀 파일에서 시트를 찾지 못했습니다.");
  const shared = files["xl/sharedStrings.xml"]
    ? tags(xml(await files["xl/sharedStrings.xml"]()), "si").map(textOf)
    : [];
  const sheet = xml(await files[sheetPath]());
  const grid = [];
  for (const row of tags(sheet, "row")) {
    const r = Number(row.getAttribute("r")) - 1;
    const cells = [];
    tags(row, "c").forEach((c, i) => {
      const ref = c.getAttribute("r");
      const idx = ref ? colIndex(ref) : i;
      const type = c.getAttribute("t");
      const v = tags(c, "v")[0]?.textContent ?? "";
      let value;
      if (type === "s") value = shared[Number(v)] ?? "";
      else if (type === "inlineStr") value = textOf(c);
      else if (type === "str" || type === "e") value = v;
      else if (type === "b") value = v === "1" ? "TRUE" : "FALSE";
      else value = v === "" ? "" : Number(v);
      cells[idx] = value;
    });
    grid[Number.isFinite(r) && r >= 0 ? r : grid.length] = Array.from(cells, (x) => x ?? "");
    if (grid.length > MAX_ROWS + 50) break;
  }
  return Array.from(grid, (x) => x ?? []);
}

// ── 머리말·열 추측 ──

function guessField(header) {
  const h = norm(header);
  if (!h) return null;
  for (const f of FIELDS) if (f.names.some((n) => norm(n) === h)) return f.key;
  for (const f of FIELDS)
    if (f.names.some((n) => n.length >= 3 && h.includes(norm(n)))) return f.key;
  return null;
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 위쪽 제목 줄을 건너뛰고 머리말 줄을 찾은 뒤(아는 열 이름이 가장 많은 줄), 열마다 어떤 항목인지 추측한 열 맞추기를 돌려줍니다.
 */
export function toTable(grid, fileName) {
  const filled = (row) => row.filter((c) => String(c).trim() !== "").length;
  let headerAt = -1;
  let bestScore = 0;
  for (let i = 0; i < Math.min(grid.length, 15); i++) {
    const score = grid[i].filter((c) => guessField(c)).length;
    if (score > bestScore) {
      bestScore = score;
      headerAt = i;
    }
  }
  if (headerAt < 0) headerAt = grid.findIndex((r) => filled(r) >= 2);
  if (headerAt < 0) throw new Error("파일에서 표를 찾지 못했습니다.");
  const headers = grid[headerAt].map((h, i) => String(h).trim() || `${i + 1}번째 열`);
  const rows = grid.slice(headerAt + 1).filter((r) => filled(r) > 0);
  if (!rows.length) throw new Error("머리말 아래에 거래가 없습니다.");
  if (rows.length > MAX_ROWS)
    throw new Error(
      `거래는 최대 ${MAX_ROWS.toLocaleString("ko-KR")}건까지 올릴 수 있습니다. (${rows.length.toLocaleString("ko-KR")}건)`,
    );
  const mapping = {};
  headers.forEach((h, i) => {
    const key = guessField(h);
    if (key && mapping[key] == null) mapping[key] = i;
  });
  return { fileName, headers, rows, mapping };
}

export async function readTradeFile(file) {
  if (file.size > MAX_FILE_BYTES) throw new Error("파일은 5MB 이하로 올려 주세요.");
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) return toTable(await xlsxToGrid(await file.arrayBuffer()), file.name);
  if (name.endsWith(".xls"))
    throw new Error("예전 엑셀 형식(.xls)은 읽지 못합니다. 엑셀에서 xlsx로 다시 저장해 주세요.");
  if (name.endsWith(".pdf"))
    throw new Error(
      "PDF는 숫자를 정확히 읽기 어려워 받지 않습니다. 엑셀(xlsx)이나 CSV로 올려 주세요.",
    );
  return toTable(csvToGrid(await file.text()), file.name);
}

// ── 값 바꾸기 ──

const pad = (n) => String(n).padStart(2, "0");

/** 엑셀 날짜 일련번호·여러 날짜 글자 모양을 "yyyy-MM-dd HH:mm"으로 맞춥니다. 못 읽으면 null. */
export function toDateTime(value) {
  if (value === "" || value == null) return "";
  if (typeof value === "number") {
    if (value < 20000 || value > 80000) return null;
    const d = new Date(Math.round((value - 25569) * 86400000));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }
  const s = String(value).trim();
  if (!s) return "";
  let m = s.match(/^(\d{4})[-./년\s]*(\d{1,2})[-./월\s]*(\d{1,2})일?(?:[\sT]+(\d{1,2}):(\d{2}))?/);
  if (!m) m = s.match(/^(\d{4})(\d{2})(\d{2})(?:\s*(\d{2}):?(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  if (Number(mo) < 1 || Number(mo) > 12 || Number(d) < 1 || Number(d) > 31) return null;
  return `${y}-${pad(mo)}-${pad(d)}${h != null ? ` ${pad(h)}:${mi}` : ""}`;
}

export function toAmount(value) {
  if (typeof value === "number") return Math.round(value);
  const s = String(value ?? "").replace(/[,원₩\s]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s));
}

const CANCELED = /^(y|yes|true|1|o|취소|환불)$|취소|환불|cancel|refund/i;

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 고른 열 맞추기대로 표를 체험 거래로 바꿉니다. 결제일·금액을 읽지 못한 줄(합계 줄 등)은 빼고 뺀 줄 수와 예시 줄 번호를 함께 돌려줍니다.
 */
export function toTrades(table, mapping) {
  const get = (row, key) =>
    mapping[key] == null || mapping[key] === "" ? "" : (row[mapping[key]] ?? "");
  const trades = [];
  const skipped = [];
  table.rows.forEach((row, i) => {
    const paidAt = toDateTime(get(row, "paidAt"));
    const amount = toAmount(get(row, "amount"));
    const completedAt = toDateTime(get(row, "completedAt"));
    if (!paidAt || amount == null || amount < 1 || completedAt === null) {
      skipped.push(i + 1);
      return;
    }
    // 이용 완료일이 결제일보다 앞이면 잘못된 줄로 빼고, 같은 날인데 시각만 앞서면 결제 시각으로 맞춥니다.
    let completed = completedAt || null;
    if (completed && completed.slice(0, 10) < paidAt.slice(0, 10)) {
      skipped.push(i + 1);
      return;
    }
    const paidFull = paidAt.length > 10 ? paidAt : `${paidAt} 12:00`;
    if (completed && completed.slice(0, 10) === paidAt.slice(0, 10)) {
      const completedFull = completed.length > 10 ? completed : `${completed} 12:00`;
      completed = completedFull < paidFull ? paidFull : completedFull;
    }
    const id = String(get(row, "orderId")).trim();
    trades.push({
      orderId: id || null,
      paidAt,
      completedAt: completed,
      amount,
      canceled: CANCELED.test(String(get(row, "canceled")).trim()),
    });
  });
  return { trades, skipped };
}
