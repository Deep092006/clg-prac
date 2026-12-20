// read an uploaded csv or xlsx file into simple rows
// headers are matched through an alias map, so "Roll No" and "roll_number" both work
// when a header does not match, the dept maps columns by hand (mapping option)
import ExcelJS from "exceljs";
import { Readable } from "stream";

// header spellings we accept for each field (compared after cleaning)
const headerAliases: Record<string, string[]> = {
  full_name: ["fullname", "name", "studentname"],
  email: ["email", "emailid", "mail", "emailaddress"],
  roll_number: ["rollnumber", "rollno", "roll", "rollnum", "enrollmentno"],
  department: ["department", "dept", "branch", "departmentcode", "branchcode"],
  batch: ["batch", "batchyear", "year", "passingyear"],
  cgpa: ["cgpa"],
  backlogs: ["backlogs", "activebacklogs", "backlog"],
  gap_years: ["gapyears", "gapyear", "gap"],
  phone: ["phone", "mobile", "mobilenumber", "contact", "phonenumber"],
  skills: ["skills", "skill"],
};

export const requiredStudentColumns = [
  "full_name",
  "email",
  "roll_number",
  "department",
  "batch",
];

// every field the import understands, in display order
export const studentImportFields = [
  "full_name",
  "email",
  "roll_number",
  "department",
  "batch",
  "cgpa",
  "backlogs",
  "gap_years",
  "phone",
  "skills",
];

// "Roll No." -> "rollno"
function cleanHeader(header: string) {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// cell value -> plain text
function cellText(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    const obj = value as { text?: string; result?: unknown };
    if (obj.text) return String(obj.text).trim();
    if (obj.result !== undefined) return String(obj.result).trim();
    return "";
  }
  return String(value).trim();
}

export interface RawFile {
  headers: string[];
  rows: string[][];
}

// read the file as-is: header row + data rows of plain text
export async function parseFileRaw(
  buffer: Buffer,
  fileName: string,
): Promise<RawFile> {

  const workbook = new ExcelJS.Workbook();

  if (fileName.toLowerCase().endsWith(".csv")) {
    await workbook.csv.read(Readable.from(buffer));
  } else {
    await workbook.xlsx.load(buffer as never);
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { headers: [], rows: [] };
  }

  const headers: string[] = [];
  sheet.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber - 1] = cellText(cell.value);
  });

  const rows: string[][] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const values: string[] = [];
    let hasValue = false;

    row.eachCell((cell, colNumber) => {
      const text = cellText(cell.value);
      values[colNumber - 1] = text;
      if (text) hasValue = true;
    });

    // skip fully empty lines
    if (hasValue) rows.push(values);
  });

  return { headers, rows };
}

// guess field -> header matches from an alias list
function guessMapping(
  headers: string[],
  aliases: Record<string, string[]>,
) {

  const mapping: Record<string, string> = {};

  headers.forEach((header) => {
    const cleaned = cleanHeader(header);
    for (const field of Object.keys(aliases)) {
      if (aliases[field].includes(cleaned) && !mapping[field]) {
        mapping[field] = header;
      }
    }
  });

  return mapping;
}

// students file mapping guess
export function suggestMapping(headers: string[]) {

  const mapping = guessMapping(headers, headerAliases);
  const missing = requiredStudentColumns.filter((f) => !mapping[f]);

  return { mapping, missing };
}

// round results headers we accept
const roundHeaderAliases: Record<string, string[]> = {
  roll_number: headerAliases.roll_number,
  email: headerAliases.email,
  result: ["result", "status", "outcome"],
  score: ["score", "marks", "mark"],
  note: ["note", "remark", "remarks", "comment"],
};

// every field a round results import understands
export const roundImportFields = [
  "roll_number",
  "email",
  "result",
  "score",
  "note",
];

// round results mapping guess: result plus roll or email are required
export function suggestRoundMapping(headers: string[]) {

  const mapping = guessMapping(headers, roundHeaderAliases);

  const missing: string[] = [];
  if (!mapping.result) missing.push("result");
  if (!mapping.roll_number && !mapping.email) missing.push("roll_number");

  return { mapping, missing };
}

// turn raw rows into records using a field -> header mapping
export function applyMapping(
  raw: RawFile,
  mapping: Record<string, string>,
): Record<string, string>[] {

  const columnField: Record<number, string> = {};

  raw.headers.forEach((header, index) => {
    for (const field of Object.keys(mapping)) {
      if (mapping[field] === header && columnField[index] === undefined) {
        columnField[index] = field;
      }
    }
  });

  return raw.rows.map((values) => {
    const record: Record<string, string> = {};
    values.forEach((text, index) => {
      const field = columnField[index];
      if (field) record[field] = text ?? "";
    });
    return record;
  });
}
