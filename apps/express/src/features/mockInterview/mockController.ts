// mock interview endpoints: start, answer, end, history
import { eq, and, desc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  mockInterviews,
  drives,
  driveSkills,
  companies,
  skills,
  prepResources,
} from "../../db/schema/index.js";
import { AppError } from "../../middleware/error.js";
import { getMockAgent } from "./agent.js";
import { getThreadMessages } from "../../lib/checkpointer.js";
import type { AuthRequest } from "../../middleware/auth.js";

const ROUND_TYPES = ["TECHNICAL", "HR", "MIXED"];

// system kickoff messages are not real answers
const SYNTHETIC = [
  "I am ready. Please start the interview.",
  "Please end the interview now and give me the feedback report based on my answers so far.",
];

function countAnswers(messages: any[]) {
  return messages.filter(
    (m: any) => m.role === "student" && !SYNTHETIC.includes(m.text),
  ).length;
}

async function getOwnedInterview(id: string, studentId: string) {

  const rows = await db
    .select()
    .from(mockInterviews)
    .where(
      and(eq(mockInterviews.id, id), eq(mockInterviews.studentId, studentId)),
    );

  if (rows.length === 0) {
    throw new AppError(404, "INTERVIEW_NOT_FOUND", "Interview not found");
  }

  return rows[0];
}

// role facts the interviewer needs, from the drive or general defaults
async function getRoleContext(driveId: string | null, collegeId: string) {

  let roleTitle = "Software Engineer (fresher)";
  let roleDescription =
    "General campus placement role for a fresher software engineer.";
  let companyName = "";
  let roleSkills: string[] = [];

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

    const collegeSkills = await db
      .select()
      .from(skills)
      .where(eq(skills.collegeId, collegeId));

    const nameById = new Map(collegeSkills.map((s) => [s.id, s.name]));

    const needed = await db
      .select()
      .from(driveSkills)
      .where(eq(driveSkills.driveId, drive.id));

    roleSkills = needed
      .map((n) => nameById.get(n.skillId) ?? "")
      .filter(Boolean);
  }

  return { roleTitle, roleDescription, companyName, roleSkills };
}

async function runTurn(
  interview: any,
  role: any,
  studentId: string,
  text: string,
) {

  const messages = await getThreadMessages(`mock-${interview.id}`);
  const answeredCount = countAnswers(messages);

  const agent = await getMockAgent();

  let result: any;

  try {

    result = await agent.invoke(
      { messages: [{ role: "user", content: text }] },
      {
        configurable: { thread_id: `mock-${interview.id}` },
        context: {
          interviewId: interview.id,
          studentId,
          roleTitle: role.roleTitle,
          companyName: role.companyName,
          roleDescription: role.roleDescription,
          roleSkills: role.roleSkills,
          roundType: interview.roundType,
          totalQuestions: interview.totalQuestions,
          answeredCount,
        },
      },
    );
  } catch {

    throw new AppError(
      503,
      "AI_BUSY",
      "The interviewer is busy right now (free-tier limit). Please try again in a minute.",
    );
  }

  const last = result?.messages?.[result.messages.length - 1];
  const lastText = typeof last?.content === "string" ? last.content : "";

  if (lastText.startsWith("Model call failed")) {
    throw new AppError(
      503,
      "AI_BUSY",
      "The interviewer is busy right now (free-tier limit). Please try again in a minute.",
    );
  }

  return getOwnedInterview(interview.id, studentId);
}

// weak areas get matching prepare resources attached
async function attachResources(report: any, collegeId: string) {

  if (!report?.weakAreas?.length) {
    return [];
  }

  const resources = await db
    .select()
    .from(prepResources)
    .where(
      and(
        eq(prepResources.collegeId, collegeId),
        eq(prepResources.isActive, true),
      ),
    );

  const collegeSkills = await db
    .select()
    .from(skills)
    .where(eq(skills.collegeId, collegeId));

  const skillNameById = new Map(collegeSkills.map((s) => [s.id, s.name]));

  const picked: any[] = [];

  for (const area of report.weakAreas) {

    const words = area.toLowerCase().split(/\s+/);

    const match = resources.find((r) => {

      const skillName = r.skillId
        ? (skillNameById.get(r.skillId) ?? "").toLowerCase()
        : "";

      const haystack = `${r.title} ${r.category} ${skillName}`.toLowerCase();

      return words.some((w: string) => w.length > 2 && haystack.includes(w));
    });

    if (match && !picked.some((p) => p.id === match.id)) {
      picked.push({
        id: match.id,
        title: match.title,
        url: match.url,
        category: match.category,
        forArea: area,
      });
    }
  }

  return picked.slice(0, 5);
}

async function interviewView(interview: any, collegeId: string) {

  const messages = await getThreadMessages(`mock-${interview.id}`);
  const answeredCount = countAnswers(messages);

  const suggestedResources =
    interview.status === "COMPLETED"
      ? await attachResources(interview.report, collegeId)
      : [];

  return {
    id: interview.id,
    driveId: interview.driveId,
    roundType: interview.roundType,
    totalQuestions: interview.totalQuestions,
    status: interview.status,
    answeredCount,
    messages,
    report: interview.report,
    suggestedResources,
    createdAt: interview.createdAt,
  };
}

// start a new interview: the agent greets and asks question one
export async function startInterview(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const driveId = req.body?.driveId ?? null;
  const roundType = req.body?.roundType ?? "MIXED";
  const totalQuestions = req.body?.totalQuestions ?? 5;

  if (!ROUND_TYPES.includes(roundType)) {
    throw new AppError(400, "BAD_ROUND", "Round must be TECHNICAL, HR or MIXED");
  }

  if (![5, 8].includes(totalQuestions)) {
    throw new AppError(400, "BAD_COUNT", "Questions must be 5 or 8");
  }

  const role = await getRoleContext(driveId, collegeId);

  const rows = await db
    .insert(mockInterviews)
    .values({ studentId, driveId, roundType, totalQuestions })
    .returning();

  // if the interviewer cannot start (ai busy), do not leave a junk row behind
  let interview;

  try {

    interview = await runTurn(
      rows[0],
      role,
      studentId,
      "I am ready. Please start the interview.",
    );
  } catch (err) {

    await db
      .delete(mockInterviews)
      .where(eq(mockInterviews.id, rows[0].id));

    throw err;
  }

  res.status(201).json({ data: await interviewView(interview, collegeId) });
}

// student answers, interviewer reacts and asks the next question
export async function answerInterview(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;
  const text = (req.body?.text ?? "").trim();

  if (!text) {
    throw new AppError(400, "EMPTY_ANSWER", "Write your answer first");
  }

  const existing = await getOwnedInterview(req.params.id as string, studentId);

  if (existing.status === "COMPLETED") {
    throw new AppError(400, "INTERVIEW_DONE", "This interview is already finished");
  }

  const role = await getRoleContext(existing.driveId, collegeId);
  const interview = await runTurn(existing, role, studentId, text);

  res.json({ data: await interviewView(interview, collegeId) });
}

// end early: report from answers so far
export async function endInterview(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;

  const existing = await getOwnedInterview(req.params.id as string, studentId);

  if (existing.status === "COMPLETED") {
    res.json({ data: await interviewView(existing, collegeId) });
    return;
  }

  const role = await getRoleContext(existing.driveId, collegeId);

  const interview = await runTurn(
    existing,
    role,
    studentId,
    "Please end the interview now and give me the feedback report based on my answers so far.",
  );

  res.json({ data: await interviewView(interview, collegeId) });
}

export async function getInterview(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;
  const collegeId = req.user!.college_id!;

  const interview = await getOwnedInterview(req.params.id as string, studentId);

  res.json({ data: await interviewView(interview, collegeId) });
}

export async function listInterviews(req: AuthRequest, res: any) {

  const studentId = req.user!.sub;

  const rows = await db
    .select()
    .from(mockInterviews)
    .where(eq(mockInterviews.studentId, studentId))
    .orderBy(desc(mockInterviews.createdAt));

  res.json({
    data: rows.map((r) => ({
      id: r.id,
      driveId: r.driveId,
      roundType: r.roundType,
      totalQuestions: r.totalQuestions,
      status: r.status,
      band: (r.report as any)?.overallBand ?? null,
      createdAt: r.createdAt,
    })),
  });
}
