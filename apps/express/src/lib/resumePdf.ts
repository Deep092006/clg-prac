// resume pdf from draft json: pdfmake takes a json doc definition
// ats rules: single column, standard headings, selectable text, no tables or icons
import pdfMake from "pdfmake/build/pdfmake.js";
// @ts-ignore pdfmake ships no types for the font bundle
import pdfFonts from "pdfmake/build/vfs_fonts.js";

(pdfMake as any).vfs = (pdfFonts as any).pdfMake?.vfs ?? (pdfFonts as any).vfs;

export type ResumeTemplate = "classic" | "modern" | "compact";

interface HeaderInfo {
  fullName: string;
  email: string;
  phone: string;
  githubUrl: string;
  linkedinUrl: string;
  department: string;
  college: string;
}

interface SectionInfo {
  type: string;
  title: string;
  bullets: string[];
}

// section order ats parsers expect
const SECTION_ORDER = [
  "SUMMARY",
  "PROJECTS",
  "SKILLS",
  "EXPERIENCE",
  "ACHIEVEMENTS",
  "EDUCATION",
];

// plain text version, stored with the resume for search
export function resumePlainText(header: HeaderInfo, sections: SectionInfo[]) {

  const lines: string[] = [header.fullName];

  const contact = [header.email, header.phone, header.githubUrl, header.linkedinUrl]
    .filter(Boolean)
    .join(" | ");
  if (contact) lines.push(contact);

  for (const type of SECTION_ORDER) {

    const section = sections.find((s) => s.type === type);
    if (!section || section.bullets.length === 0) continue;

    lines.push("", section.title.toUpperCase());

    for (const b of section.bullets) {
      lines.push(`- ${b}`);
    }
  }

  return lines.join("\n");
}

// build the pdfmake json for one template
function buildDocDefinition(
  header: HeaderInfo,
  sections: SectionInfo[],
  template: ResumeTemplate,
) {

  const styles: Record<ResumeTemplate, any> = {
    classic: {
      nameSize: 20,
      headingSize: 12,
      bodySize: 10,
      accent: "#111111",
      headingRule: true,
      margins: [48, 42, 48, 42],
    },
    modern: {
      nameSize: 22,
      headingSize: 12,
      bodySize: 10,
      accent: "#1d4ed8",
      headingRule: false,
      margins: [48, 42, 48, 42],
    },
    compact: {
      nameSize: 17,
      headingSize: 11,
      bodySize: 9.5,
      accent: "#111111",
      headingRule: true,
      margins: [40, 32, 40, 32],
    },
  };

  const t = styles[template];
  const content: any[] = [];

  content.push({
    text: header.fullName,
    fontSize: t.nameSize,
    bold: true,
    color: t.accent,
    margin: [0, 0, 0, 2],
  });

  const contact = [header.email, header.phone, header.githubUrl, header.linkedinUrl]
    .filter(Boolean)
    .join(" | ");

  if (contact) {

    content.push({
      text: contact,
      fontSize: t.bodySize - 1,
      color: "#444444",
      margin: [0, 0, 0, 10],
    });
  }

  for (const type of SECTION_ORDER) {

    const section = sections.find((s) => s.type === type);
    if (!section || section.bullets.length === 0) continue;

    content.push({
      text: section.title.toUpperCase(),
      fontSize: t.headingSize,
      bold: true,
      color: t.accent,
      margin: [0, 8, 0, 2],
    });

    if (t.headingRule) {

      content.push({
        canvas: [
          { type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.7, lineColor: "#999999" },
        ],
        margin: [0, 0, 0, 4],
      });
    }

    if (type === "SUMMARY" || type === "SKILLS") {

      // summary and skills read better as plain lines for parsers
      for (const b of section.bullets) {

        content.push({
          text: b,
          fontSize: t.bodySize,
          margin: [0, 0, 0, 2],
        });
      }
    } else {

      // copy the list: pdfmake rewrites ul items in place into objects,
      // which would poison the plain text built from the same bullets
      content.push({
        ul: [...section.bullets],
        fontSize: t.bodySize,
        margin: [8, 0, 0, 2],
      });
    }
  }

  return {
    content,
    pageSize: "A4",
    pageMargins: t.margins,
    defaultStyle: { font: "Roboto", lineHeight: 1.25 },
    info: { title: `${header.fullName} Resume`, author: header.fullName },
  };
}

// json in, pdf buffer out
export async function generateResumePdf(
  header: HeaderInfo,
  sections: SectionInfo[],
  template: ResumeTemplate,
): Promise<Buffer> {

  const docDefinition = buildDocDefinition(header, sections, template);

  return new Promise<Buffer>((resolve) => {
    (pdfMake as any).createPdf(docDefinition).getBuffer((buf: Buffer) => {
      resolve(buf);
    });
  });
}
