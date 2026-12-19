// resumes: upload a pdf, keep one active
import { Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import db from "../../db/index.js";
import { files, resumes } from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { AuthRequest } from "../../middleware/auth.js";
import { saveFile } from "../../lib/storage.js";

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
      created_at: r.resumes.createdAt,
    })),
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
