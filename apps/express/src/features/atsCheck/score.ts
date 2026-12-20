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
    skills: { points: number; max: number; matched: string[]; missing: string[] };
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

// lines that look like resume bullets: long enough, not headings
function findBullets(text: string) {

  return text
    .split("\n")
    .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
    .filter((l) => l.length >= 25 && l.split(" ").length >= 4);
}

export function scoreResume(input: ScoreInput): ScoreResult {

  const text = input.resumeText;
  const lower = text.toLowerCase();

  // skills: matched target skills found in the resume text
  const matched: string[] = [];
  const missing: string[] = [];

  for (const skill of input.targetSkills) {

    if (lower.includes(skill.toLowerCase())) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }

  const skillPoints =
    input.targetSkills.length === 0
      ? 40
      : Math.round((matched.length / input.targetSkills.length) * 40);

  // sections: standard headings an ats looks for
  const found: string[] = [];
  const missingSections: string[] = [];

  for (const [name, words] of SECTION_WORDS) {

    if (words.some((w) => lower.includes(w))) {
      found.push(name);
    } else {
      missingSections.push(name);
    }
  }

  const sectionPoints = found.length * 4;

  // quantified bullets: numbers make bullets believable
  const bullets = findBullets(text);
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
    { label: "Phone number on resume", ok: /(\+?\d[\d\s-]{8,}\d)/.test(text) },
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
      skills: { points: skillPoints, max: 40, matched, missing },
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
