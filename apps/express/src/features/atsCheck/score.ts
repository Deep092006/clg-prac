// deterministic ats score: every point is explained, nothing is made up

export interface ScoreInput {
  resumeText: string;
  // skills the target role asks for
  targetSkills: string[];
}

export interface ScoreResult {
  score: number;
  band: "STRONG" | "OKAY" | "NEEDS_WORK";
  components: {
    skills: { points: number; max: number; matched: string[]; missing: string[]; note: string };
    sections: { points: number; max: number; found: string[]; missing: string[] };
    quantified: { points: number; max: number; withNumbers: number; totalBullets: number };
    contact: { points: number; max: number; checks: { label: string; ok: boolean }[] };
    length: { points: number; max: number; words: number; note: string };
  };
}

const SECTION_WORDS: [string, string[]][] = [
  ["Summary", ["summary", "objective", "profile"]],
  ["Projects", ["projects", "project"]],
  ["Skills", ["skills", "technical skills"]],
  ["Experience", ["experience", "internship", "achievements", "achievement"]],
  ["Education", ["education", "cgpa", "b.tech", "bachelor"]],
];

// common ways students write the same skill
const SKILL_ALIASES: Record<string, string[]> = {
  "node.js": ["node", "nodejs"],
  "react.js": ["react"],
  "next.js": ["nextjs"],
  "express.js": ["express"],
  postgresql: ["postgres"],
  mongodb: ["mongo"],
  "data structures": ["dsa"],
};

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// skill must appear as its own word: java does not match javascript,
// and c does not match college
function skillFound(lower: string, skill: string) {

  const base = skill.toLowerCase().trim();

  const variants = new Set<string>([
    base,
    base.replace(/\.js$/, ""),
    base.replace(/\./g, ""),
    ...(SKILL_ALIASES[base] ?? []),
  ]);

  for (const v of variants) {

    if (!v) continue;

    const re = new RegExp(`(?<![a-z0-9+#])${escapeRegex(v)}(?![a-z0-9+#])`);
    if (re.test(lower)) return true;
  }

  return false;
}

// a section counts only when a short heading line names it,
// not when the word appears inside a sentence
function headingSections(lines: string[]) {

  const found: string[] = [];
  const missing: string[] = [];

  for (const [name, words] of SECTION_WORDS) {

    const hit = lines.some(
      (l) => l.length <= 45 && words.some((w) => l.toLowerCase().includes(w)),
    );

    if (hit) {
      found.push(name);
    } else {
      missing.push(name);
    }
  }

  return { found, missing };
}

function sectionOfLine(line: string) {

  if (line.length > 45) return null;

  const lower = line.toLowerCase();

  for (const [name, words] of SECTION_WORDS) {
    if (words.some((w) => lower.includes(w))) return name;
  }

  return null;
}

// bullets live under Projects / Experience headings;
// education and summary lines are not bullets
function findBullets(lines: string[]) {

  const bullets: string[] = [];
  let current: string | null = null;

  for (const raw of lines) {

    const line = raw.replace(/^[-•*]\s*/, "");
    const section = sectionOfLine(line);

    if (section) {
      current = section;
      continue;
    }

    const looksLikeBullet =
      line.length >= 25 && line.split(" ").length >= 4;

    if (!looksLikeBullet) continue;

    if (current === "Projects" || current === "Experience") {
      bullets.push(line);
    }
  }

  if (bullets.length > 0) return bullets;

  // no headings found: fall back to any long line
  return lines
    .map((l) => l.replace(/^[-•*]\s*/, ""))
    .filter((l) => l.length >= 25 && l.split(" ").length >= 4);
}

// a phone needs at least 10 digits; dates and roll numbers do not count
function hasPhone(text: string) {

  const candidates = text.match(/\+?\d[\d\s-]{8,}\d/g) ?? [];

  return candidates.some((c) => c.replace(/\D/g, "").length >= 10);
}

export function scoreResume(input: ScoreInput): ScoreResult {

  const text = input.resumeText;
  const lower = text.toLowerCase();
  const lines = text.split("\n").map((l) => l.trim());

  // skills: matched target skills found in the resume text
  const matched: string[] = [];
  const missing: string[] = [];

  for (const skill of input.targetSkills) {

    if (skillFound(lower, skill)) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }

  // no target skills means nothing to match against: no free points
  const skillPoints =
    input.targetSkills.length === 0
      ? 0
      : Math.round((matched.length / input.targetSkills.length) * 40);

  const skillsNote =
    input.targetSkills.length === 0
      ? "No target skills to compare. Pick a drive, or add skills in your profile first."
      : "";

  // sections: standard headings an ats looks for
  const { found, missing: missingSections } = headingSections(lines);

  const sectionPoints = found.length * 4;

  // quantified bullets: numbers make bullets believable
  const bullets = findBullets(lines);
  const withNumbers = bullets.filter((b) => /\d/.test(b)).length;

  // one lucky bullet should not earn full marks: need at least 4 bullets
  const quantifiedPoints =
    bullets.length === 0
      ? 0
      : Math.round(
          (withNumbers / bullets.length) * 20 * Math.min(1, bullets.length / 4),
        );

  // contact: email, phone, a profile link
  const checks = [
    { label: "Email on resume", ok: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text) },
    { label: "Phone number on resume", ok: hasPhone(text) },
    { label: "GitHub or LinkedIn link", ok: /github\.com|linkedin\.com/i.test(text) },
  ];

  const contactPoints =
    (checks[0].ok ? 4 : 0) + (checks[1].ok ? 3 : 0) + (checks[2].ok ? 3 : 0);

  // length: too short looks empty, too long gets skipped
  const words = text.split(/\s+/).filter(Boolean).length;

  let lengthPoints = 0;
  let note = "";

  if (words >= 250 && words <= 900) {
    lengthPoints = 10;
    note = "Good length for a one-page resume.";
  } else if (words > 900) {
    lengthPoints = 6;
    note = "A bit long. Trim older or weaker points.";
  } else if (words >= 120) {
    lengthPoints = 6;
    note = "Short. Add project detail and results.";
  } else {
    lengthPoints = 2;
    note = "Very short. The resume looks empty to a parser.";
  }

  const score =
    skillPoints + sectionPoints + quantifiedPoints + contactPoints + lengthPoints;

  const band = score >= 75 ? "STRONG" : score >= 50 ? "OKAY" : "NEEDS_WORK";

  return {
    score,
    band,
    components: {
      skills: { points: skillPoints, max: 40, matched, missing, note: skillsNote },
      sections: { points: sectionPoints, max: 20, found, missing: missingSections },
      quantified: {
        points: quantifiedPoints,
        max: 20,
        withNumbers,
        totalBullets: bullets.length,
      },
      contact: { points: contactPoints, max: 10, checks },
      length: { points: lengthPoints, max: 10, words, note },
    },
  };
}
