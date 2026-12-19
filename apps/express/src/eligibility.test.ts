// eligibility engine unit tests, no db needed
import { describe, it, expect } from "vitest";
import {
  checkEligibility,
  ProfileForEligibility,
  DriveForEligibility,
} from "./lib/eligibility.js";

const profile: ProfileForEligibility = {
  departmentId: "dept-cse",
  batchId: "batch-2027",
  cgpa: 8.4,
  activeBacklogs: 0,
  tenthPercent: 91,
  twelfthPercent: 88,
  diplomaPercent: null,
  gapYears: 0,
  gender: "MALE",
  skillIds: ["react", "node", "sql"],
};

const drive: DriveForEligibility = {
  minCgpa: 7.5,
  maxBacklogs: 1,
  minTenthPercent: 60,
  minTwelfthPercent: 60,
  maxGapYears: 1,
  genderCriterion: null,
  departmentIds: ["dept-cse", "dept-ece"],
  batchIds: ["batch-2027"],
  skillIds: ["react", "node", "python", "java"],
};

describe("eligibility engine", () => {
  it("full pass gives eligible with reasons", () => {
    const result = checkEligibility(profile, drive);
    expect(result.eligible).toBe(true);
    expect(result.reasons.every((r) => r.passed)).toBe(true);
    expect(result.match.text).toBe("2 of 4 listed skills");
  });

  it("low cgpa fails with words", () => {
    const result = checkEligibility({ ...profile, cgpa: 6.9 }, drive);
    expect(result.eligible).toBe(false);
    const cgpa = result.reasons.find((r) => r.rule === "CGPA");
    expect(cgpa?.passed).toBe(false);
    expect(cgpa?.message).toContain("below");
  });

  it("missing cgpa fails as not filled", () => {
    const result = checkEligibility({ ...profile, cgpa: null }, drive);
    const cgpa = result.reasons.find((r) => r.rule === "CGPA");
    expect(cgpa?.message).toContain("not filled");
  });

  it("wrong department fails", () => {
    const result = checkEligibility(
      { ...profile, departmentId: "dept-me" },
      drive,
    );
    expect(result.eligible).toBe(false);
    expect(result.reasons.find((r) => r.rule === "DEPARTMENT")?.passed).toBe(false);
  });

  it("too many backlogs fails", () => {
    const result = checkEligibility({ ...profile, activeBacklogs: 3 }, drive);
    expect(result.reasons.find((r) => r.rule === "BACKLOGS")?.passed).toBe(false);
  });

  it("diploma counts when 12th is missing", () => {
    const result = checkEligibility(
      { ...profile, twelfthPercent: null, diplomaPercent: 75 },
      drive,
    );
    const twelfth = result.reasons.find((r) => r.rule === "TWELFTH");
    expect(twelfth?.passed).toBe(true);
    expect(twelfth?.message).toContain("Diploma");
  });

  it("blank gap years counts as zero", () => {
    const result = checkEligibility({ ...profile, gapYears: null }, drive);
    expect(result.reasons.find((r) => r.rule === "GAP")?.passed).toBe(true);
  });

  it("gender rule only when drive sets it", () => {
    const noRule = checkEligibility(profile, drive);
    expect(noRule.reasons.find((r) => r.rule === "GENDER")).toBeUndefined();

    const withRule = checkEligibility(profile, {
      ...drive,
      genderCriterion: "FEMALE",
    });
    expect(withRule.reasons.find((r) => r.rule === "GENDER")?.passed).toBe(false);
    expect(withRule.eligible).toBe(false);
  });

  it("no cgpa rule on drive means no cgpa reason", () => {
    const result = checkEligibility(
      { ...profile, cgpa: null },
      { ...drive, minCgpa: null },
    );
    expect(result.reasons.find((r) => r.rule === "CGPA")).toBeUndefined();
  });

  it("match with no listed skills", () => {
    const result = checkEligibility(profile, { ...drive, skillIds: [] });
    expect(result.match.total).toBe(0);
    expect(result.match.text).toContain("No skills listed");
  });

  it("match never rejects by itself", () => {
    const result = checkEligibility(
      { ...profile, skillIds: [] },
      drive,
    );
    expect(result.match.matched).toBe(0);
    expect(result.eligible).toBe(true);
  });
});
