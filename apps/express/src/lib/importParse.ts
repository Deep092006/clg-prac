// read an uploaded csv or xlsx file into simple rows
// headers are matched through an alias map, so "Roll No" and "roll_number" both work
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
  tenth_percent: ["tenthpercent", "tenth", "10th", "10thpercent", "ssc", "sscpercent"],
  twelfth_percent: ["twelfthpercent", "twelfth", "12th", "12thpercent", "hsc", "hscpercent"],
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

export interface ParsedFile {
  missingColumns: string[];
  rows: Record<string, string>[];
}

// parse the file buffer into rows keyed by our field names
export async function parseStudentFile(
  buffer: Buffer,
  fileName: string,
): Promise<ParsedFile> {

  const workbook = new ExcelJS.Workbook();

  if (fileName.toLowerCase().endsWith(".csv")) {
    await workbook.csv.read(Readable.from(buffer));
  } else {
    await workbook.xlsx.load(buffer as never);
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { missingColumns: requiredStudentColumns, rows: [] };
  }

  // first row is the header row
  const headerRow = sheet.getRow(1);
  const columnField: Record<number, string> = {};

  headerRow.eachCell((cell, colNumber) => {
    const cleaned = cleanHeader(cellText(cell.value));
    for (const field of Object.keys(headerAliases)) {
      if (headerAliases[field].includes(cleaned)) {
        columnField[colNumber] = field;
      }
    }
  });

  const foundFields = new Set(Object.values(columnField));
  const missingColumns = requiredStudentColumns.filter(
    (f) => !foundFields.has(f),
  );

  const rows: Record<string, string>[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const record: Record<string, string> = {};
    let hasValue = false;

    row.eachCell((cell, colNumber) => {
      const field = columnField[colNumber];
      if (!field) return;
      const text = cellText(cell.value);
      record[field] = text;
      if (text) hasValue = true;
    });

    // skip fully empty lines
    if (hasValue) rows.push(record);
  });

  return { missingColumns, rows };
}
