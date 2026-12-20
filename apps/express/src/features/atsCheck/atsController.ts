// ats checker endpoints: run a check, read history
import { eq, and, desc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  atsReports,
  resumes,
  drives,
  driveSkills,
  companies,
  skills,
  studentSkills,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { scoreResume } from "./score.js";
import { getAtsAgent } from "./agent.js";
import type { AuthRequest } from "../../middleware/auth.js";

async function getActiveResume(studentId: string) {

  const rows = await db
    .select()
    .from(resumes)
    .where(
      and(eq(resumes.studentId, studentId), eq(resumes.isActive, true)),
    );

  if (rows.length === 0) {
    throw new AppError(
      400,
      "NO_RESUME",
      "Upload a resume or build one with the Resume Builder first",
    );
  }

  // a scanned or image-only pdf has no readable text
  if (!rows[0].parsedText || rows[0].parsedText.trim().length < 50) {
    throw new AppError(
      400,
      "RESUME_UNREADABLE",
      "Your resume text could not be read (scanned or image PDF?). Upload a text-based PDF or build one with the Resume Builder.",
    );
  }

  return rows[0];
}

function reportView(row: any) {

  return {
    id: row.id,
    driveId: row.driveId,
    score: row.score,
    band: row.band,
    report: row.report,
    createdAt: row.createdAt,
  };
}

// run the full check: instant score plus ai role analysis
export async function runAtsCheck(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const driveId = req.body?.driveId ?? null;

  const resume = await getActiveResume(studentId);
  const resumeText = resume.parsedText as string;

  let roleTitle = "Software Engineer (fresher)";
  let roleDescription = "General campus placement role for a fresher software engineer.";
  let companyName = "";
  let targetSkills: string[] = [];

  const collegeSkills = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, collegeId));

  const skillNameById = new Map(collegeSkills.map((s) => [s.id, s.name]));

  if (driveId) {

    const driveRows = await db
      .select()
      .from(drives)
      .where(and(eq(drives.id, driveId), eq(drives.collegeId, collegeId)));

    if (driveRows.length === 0) {
      throw new AppError(404, "DRIVE_NOT_FOUND", "Drive not found");
    }

    const drive = driveRows[0];
    roleTitle = drive.roleTitle;
    roleDescription = drive.description ?? roleDescription;

    const companyRows = await db
      .select()
      .from(companies)
      .where(eq(companies.id, drive.companyId));

    companyName = companyRows[0]?.name ?? "";

    const needed = await db
      .select()
      .from(driveSkills)
      .where(eq(driveSkills.driveId, drive.id));

    targetSkills = needed
      .map((n) => skillNameById.get(n.skillId) ?? "")
      .filter(Boolean);
  } else {

    // general check: the student's own profile skills are the target
    const mine = await db
      .select()
      .from(studentSkills)
      .where(eq(studentSkills.studentId, studentId));

    targetSkills = mine
      .map((s) => skillNameById.get(s.skillId) ?? "")
      .filter(Boolean);
  }

  const scored = scoreResume({ resumeText, targetSkills });

  // ai deep analysis against the role
  const agent = getAtsAgent();

  const prompt = [
    `Target role: ${roleTitle}${companyName ? ` at ${companyName}` : ""}.`,
    `Role description: ${roleDescription}`,
    `Skills this role asks for: ${targetSkills.join(", ") || "not listed"}.`,
    `Instant checks already done: score ${scored.score}/100, matched skills [${scored.components.skills.matched.join(", ")}], missing skills [${scored.components.skills.missing.join(", ")}], sections found [${scored.components.sections.found.join(", ")}], bullets with numbers ${scored.components.quantified.withNumbers} of ${scored.components.quantified.totalBullets}.`,
    "",
    "Resume text:",
    resumeText.slice(0, 6000),
    "",
    "Analyse this resume against the role and call save_report with the full analysis.",
  ].join("\n");

  let analysis: any = null;

  try {

    const result: any = await agent.invoke({
      messages: [{ role: "user", content: prompt }],
    });

    // the analysis rides on the save_report tool call itself
    for (const m of result?.messages ?? []) {

      const call = (m.tool_calls ?? []).find(
        (c: any) => c.name === "save_report",
      );

      if (call) {
        analysis = call.args;
      }
    }

    const last = result?.messages?.[result.messages.length - 1];
    const lastText = typeof last?.content === "string" ? last.content : "";

    if (lastText.startsWith("Model call failed")) {
      analysis = null;
    }
  } catch {

    analysis = null;
  }

  // ai busy must not waste the instant report: save it, mark ai pending,
  // and let the student retry the ai part with one more run
  const aiStatus = analysis ? "DONE" : "BUSY";

  const targetLabel = driveId
    ? `${companyName} — ${roleTitle}`
    : "General check — your profile skills";

  const report = {
    roleTitle,
    companyName,
    targetLabel,
    components: scored.components,
    analysis,
    aiStatus,
  };

  const rows = await db
    .insert(atsReports)
    .values({
      studentId,
      driveId,
      resumeId: resume.id,
      score: scored.score,
      band: scored.band,
      report,
    })
    .returning();

  res.status(201).json({ data: reportView(rows[0]) });
}

// past checks, newest first
export async function listAtsReports(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;

  const rows = await db
    .select()
    .from(atsReports)
    .where(eq(atsReports.studentId, studentId))
    .orderBy(desc(atsReports.createdAt));

  res.json({ data: rows.map(reportView) });
}

export async function getAtsReport(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;

  const rows = await db
    .select()
    .from(atsReports)
    .where(
      and(
        eq(atsReports.id, req.params.id as string),
        eq(atsReports.studentId, studentId),
      ),
    );

  if (rows.length === 0) {
    throw new AppError(404, "REPORT_NOT_FOUND", "Report not found");
  }

  res.json({ data: reportView(rows[0]) });
}
