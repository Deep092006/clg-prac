// resumes: upload a pdf, keep one active
import { Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import db from "../../db/index.js";
import {
  batches,
  colleges,
  departments,
  files,
  resumes,
  skills,
  studentProfiles,
  studentSkills,
  users,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { saveFile } from "../../lib/storage.js";
import { generateResumePdf, resumePlainText } from "../../lib/resumePdf.js";

// the auto resume keeps this name, so we always find and refresh the same one
export const AUTO_RESUME_NAME = "Auto from profile.pdf";

// upload a resume pdf
export async function uploadResume(req: AuthRequest, res: Response) {

  const file = req.file;

  if (!file) {
    throw new AppError(400, "VALIDATION_ERROR", "Resume file is required");
  }

  // pdf files start with %PDF, check the real bytes not just the name
  const head = file.buffer.subarray(0, 4).toString("utf8");
  if (head !== "%PDF") {
    throw new AppError(400, "INVALID_FILE", "Only PDF resumes are allowed");
  }

  const storedName = await saveFile(file.buffer, file.originalname);

  const fileRows = await db
    .insert(files)
    .values({
      collegeId: req.user!.college_id!,
      ownerId: req.user!.sub,
      purpose: "RESUME",
      originalName: file.originalname,
      storedName,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    })
    .returning();

  // pull text out of the pdf, empty text is fine if parsing fails
  let parsedText = "";
  try {
    const pdf = await getDocumentProxy(new Uint8Array(file.buffer));
    const result = await extractText(pdf, { mergePages: true });
    parsedText = result.text;
  } catch {
    parsedText = "";
  }

  // old resumes stop being active
  await db
    .update(resumes)
    .set({ isActive: false })
    .where(eq(resumes.studentId, req.user!.sub));

  const resumeRows = await db
    .insert(resumes)
    .values({
      studentId: req.user!.sub,
      fileId: fileRows[0].id,
      isActive: true,
      parsedText,
    })
    .returning();

  res.status(201).json({
    data: {
      id: resumeRows[0].id,
      file_id: fileRows[0].id,
      original_name: file.originalname,
      is_active: true,
      text_chars: parsedText.length,
    },
  });
}

// my resumes
export async function listResumes(req: AuthRequest, res: Response) {

  const rows = await db
    .select()
    .from(resumes)
    .innerJoin(files, eq(resumes.fileId, files.id))
    .where(eq(resumes.studentId, req.user!.sub))
    .orderBy(desc(resumes.createdAt));

  res.json({
    data: rows.map((r) => ({
      id: r.resumes.id,
      file_id: r.files.id,
      original_name: r.files.originalName,
      size_bytes: r.files.sizeBytes,
      is_active: r.resumes.isActive,
      is_auto: r.files.originalName === AUTO_RESUME_NAME,
      preview_text:
        r.files.originalName === AUTO_RESUME_NAME ? r.resumes.parsedText : null,
      created_at: r.resumes.createdAt,
    })),
  });
}

// make a resume from the profile itself, no ai, no extra form
// manual uploads are never touched: the auto one lives beside them
export async function generateAutoResume(req: AuthRequest, res: Response) {

  const studentId = req.user!.sub;

  const userRows = await db.select().from(users).where(eq(users.id, studentId));
  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId));
  const p = profileRows[0];

  const skillRows = await db
    .select({ name: skills.name })
    .from(studentSkills)
    .innerJoin(skills, eq(studentSkills.skillId, skills.id))
    .where(eq(studentSkills.studentId, studentId));
  const skillNames = skillRows.map((r) => r.name);

  // enough profile means basic + academics + skills are in
  const missing: string[] = [];
  if (!p?.phone) missing.push("phone");
  if (!p?.departmentId) missing.push("department");
  if (!p?.batchId) missing.push("batch");
  if (!p || p.cgpa === null) missing.push("cgpa");
  if (skillNames.length === 0) missing.push("skills");

  if (missing.length > 0) {
    throw new AppError(
      400,
      "PROFILE_INCOMPLETE",
      `Add ${missing.join(", ")} first, then your resume builds itself`,
    );
  }

  const deptRows = await db
    .select()
    .from(departments)
    .where(eq(departments.id, p.departmentId!));
  const batchRows = await db
    .select()
    .from(batches)
    .where(eq(batches.id, p.batchId!));
  const collegeRows = await db
    .select()
    .from(colleges)
    .where(eq(colleges.id, p.collegeId));

  const department = deptRows[0]
    ? `${deptRows[0].name} (${deptRows[0].code})`
    : "";
  const batch = batchRows[0]?.name ?? "";
  const college = collegeRows[0]?.name ?? "";

  const header = {
    fullName: userRows[0]?.fullName ?? "Student",
    email: userRows[0]?.email ?? "",
    phone: p.phone ?? "",
    githubUrl: p.githubUrl ?? "",
    linkedinUrl: p.linkedinUrl ?? "",
    department,
    college,
  };

  // only real profile facts, nothing invented
  const summaryBits = [
    department,
    batch ? `Batch ${batch}` : "",
    college,
    p.currentSemester ? `Semester ${p.currentSemester}` : "",
  ].filter(Boolean);

  const education: string[] = [];
  if (college) {
    education.push(
      [college, department, batch ? `Batch ${batch}` : ""]
        .filter(Boolean)
        .join(" — "),
    );
  }
  education.push(`CGPA ${Number(p.cgpa).toFixed(2)} / 10`);
  if (p.tenthPercent !== null) education.push(`10th: ${Number(p.tenthPercent)}%`);
  if (p.twelfthPercent !== null) education.push(`12th: ${Number(p.twelfthPercent)}%`);
  if (p.diplomaPercent !== null) education.push(`Diploma: ${Number(p.diplomaPercent)}%`);

  const sections = [
    { type: "SUMMARY", title: "Summary", bullets: [summaryBits.join(" · ")] },
    { type: "SKILLS", title: "Skills", bullets: [skillNames.join(", ")] },
    { type: "EDUCATION", title: "Education", bullets: education },
  ];

  const pdf = await generateResumePdf(header, sections, "classic");
  const storedName = await saveFile(pdf, AUTO_RESUME_NAME);

  const fileRows = await db
    .insert(files)
    .values({
      collegeId: req.user!.college_id!,
      ownerId: studentId,
      purpose: "RESUME",
      originalName: AUTO_RESUME_NAME,
      storedName,
      mimeType: "application/pdf",
      sizeBytes: pdf.length,
    })
    .returning();

  // find the old auto resume and the current active one
  const mine = await db
    .select()
    .from(resumes)
    .innerJoin(files, eq(resumes.fileId, files.id))
    .where(eq(resumes.studentId, studentId));
  const oldAuto = mine.find((r) => r.files.originalName === AUTO_RESUME_NAME);
  const active = mine.find((r) => r.resumes.isActive);

  // auto becomes active only when nothing else is active
  const makeActive = !active || active.resumes.id === oldAuto?.resumes.id;
  const previewText = resumePlainText(header, sections);

  let resumeId: string;
  if (oldAuto) {

    // refresh the same auto resume in place, manual ones stay untouched
    const updated = await db
      .update(resumes)
      .set({ fileId: fileRows[0].id, parsedText: previewText, isActive: makeActive })
      .where(eq(resumes.id, oldAuto.resumes.id))
      .returning();
    resumeId = updated[0].id;
    await db.delete(files).where(eq(files.id, oldAuto.files.id));
  } else {

    const inserted = await db
      .insert(resumes)
      .values({
        studentId,
        fileId: fileRows[0].id,
        isActive: makeActive,
        parsedText: previewText,
      })
      .returning();
    resumeId = inserted[0].id;
  }

  res.status(201).json({
    data: {
      id: resumeId,
      file_id: fileRows[0].id,
      original_name: AUTO_RESUME_NAME,
      is_active: makeActive,
      is_auto: true,
      size_bytes: pdf.length,
      download_path: `/files/${fileRows[0].id}/download`,
      preview_text: previewText,
    },
  });
}

// the active resume of a student, or null
export async function activeResume(studentId: string) {

  const rows = await db
    .select()
    .from(resumes)
    .where(
      and(eq(resumes.studentId, studentId), eq(resumes.isActive, true)),
    );

  return rows[0] ?? null;
}
