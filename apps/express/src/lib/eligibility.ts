// eligibility engine: checks a student profile against a drive's rules
// every rule answers in words, match is "N of M listed skills", never %

export interface ProfileForEligibility {
  departmentId: string | null;
  batchId: string | null;
  cgpa: number | null;
  activeBacklogs: number | null;
  tenthPercent: number | null;
  twelfthPercent: number | null;
  diplomaPercent: number | null;
  gapYears: number | null;
  gender: string | null;
  skillIds: string[];
}

export interface DriveForEligibility {
  minCgpa: number | null;
  maxBacklogs: number | null;
  minTenthPercent: number | null;
  minTwelfthPercent: number | null;
  maxGapYears: number | null;
  genderCriterion: string | null;
  departmentIds: string[];
  batchIds: string[];
  skillIds: string[];
}

export interface RuleResult {
  rule: string;
  passed: boolean;
  message: string;
}

export function checkEligibility(
  profile: ProfileForEligibility,
  drive: DriveForEligibility,
) {

  const reasons: RuleResult[] = [];

  // department must be in the allowed list
  if (!profile.departmentId) {
    reasons.push({
      rule: "DEPARTMENT",
      passed: false,
      message: "Department not filled in profile",
    });
  } else if (drive.departmentIds.includes(profile.departmentId)) {
    reasons.push({
      rule: "DEPARTMENT",
      passed: true,
      message: "Your department is allowed",
    });
  } else {
    reasons.push({
      rule: "DEPARTMENT",
      passed: false,
      message: "Your department is not in the allowed list",
    });
  }

  // batch must be in the allowed list
  if (!profile.batchId) {
    reasons.push({
      rule: "BATCH",
      passed: false,
      message: "Batch not filled in profile",
    });
  } else if (drive.batchIds.includes(profile.batchId)) {
    reasons.push({
      rule: "BATCH",
      passed: true,
      message: "Your batch is allowed",
    });
  } else {
    reasons.push({
      rule: "BATCH",
      passed: false,
      message: "Your batch is not in the allowed list",
    });
  }

  // cgpa rule, only when the drive sets one
  if (drive.minCgpa !== null) {
    if (profile.cgpa === null) {
      reasons.push({
        rule: "CGPA",
        passed: false,
        message: "CGPA not filled in profile",
      });
    } else if (profile.cgpa >= drive.minCgpa) {
      reasons.push({
        rule: "CGPA",
        passed: true,
        message: `CGPA ${profile.cgpa} meets ${drive.minCgpa}+`,
      });
    } else {
      reasons.push({
        rule: "CGPA",
        passed: false,
        message: `CGPA ${profile.cgpa} is below ${drive.minCgpa}`,
      });
    }
  }

  // backlogs rule
  if (drive.maxBacklogs !== null) {
    if (profile.activeBacklogs === null) {
      reasons.push({
        rule: "BACKLOGS",
        passed: false,
        message: "Backlogs not filled in profile",
      });
    } else if (profile.activeBacklogs <= drive.maxBacklogs) {
      reasons.push({
        rule: "BACKLOGS",
        passed: true,
        message: `${profile.activeBacklogs} backlogs (max ${drive.maxBacklogs} allowed)`,
      });
    } else {
      reasons.push({
        rule: "BACKLOGS",
        passed: false,
        message: `${profile.activeBacklogs} backlogs (max ${drive.maxBacklogs} allowed)`,
      });
    }
  }

  // 10th percent rule
  if (drive.minTenthPercent !== null) {
    if (profile.tenthPercent === null) {
      reasons.push({
        rule: "TENTH",
        passed: false,
        message: "10th percent not filled in profile",
      });
    } else if (profile.tenthPercent >= drive.minTenthPercent) {
      reasons.push({
        rule: "TENTH",
        passed: true,
        message: `10th ${profile.tenthPercent}% meets ${drive.minTenthPercent}%+`,
      });
    } else {
      reasons.push({
        rule: "TENTH",
        passed: false,
        message: `10th ${profile.tenthPercent}% is below ${drive.minTenthPercent}%`,
      });
    }
  }

  // 12th rule, diploma counts for lateral entry students
  if (drive.minTwelfthPercent !== null) {
    const value = profile.twelfthPercent ?? profile.diplomaPercent;
    const label = profile.twelfthPercent !== null ? "12th" : "Diploma";

    if (value === null) {
      reasons.push({
        rule: "TWELFTH",
        passed: false,
        message: "12th/diploma percent not filled in profile",
      });
    } else if (value >= drive.minTwelfthPercent) {
      reasons.push({
        rule: "TWELFTH",
        passed: true,
        message: `${label} ${value}% meets ${drive.minTwelfthPercent}%+`,
      });
    } else {
      reasons.push({
        rule: "TWELFTH",
        passed: false,
        message: `${label} ${value}% is below ${drive.minTwelfthPercent}%`,
      });
    }
  }

  // gap years rule, blank means no gap
  if (drive.maxGapYears !== null) {
    const gap = profile.gapYears ?? 0;

    if (gap <= drive.maxGapYears) {
      reasons.push({
        rule: "GAP",
        passed: true,
        message: `Gap ${gap} years (max ${drive.maxGapYears} allowed)`,
      });
    } else {
      reasons.push({
        rule: "GAP",
        passed: false,
        message: `Gap ${gap} years (max ${drive.maxGapYears} allowed)`,
      });
    }
  }

  // gender rule, only when the drive sets one
  if (drive.genderCriterion !== null) {
    if (!profile.gender) {
      reasons.push({
        rule: "GENDER",
        passed: false,
        message: "Gender not filled in profile",
      });
    } else if (profile.gender === drive.genderCriterion) {
      reasons.push({
        rule: "GENDER",
        passed: true,
        message: "Gender criterion met",
      });
    } else {
      reasons.push({
        rule: "GENDER",
        passed: false,
        message: "Gender criterion not met",
      });
    }
  }

  const eligible = reasons.every((r) => r.passed);

  // skill match: how many listed skills the student has
  let matched = 0;
  for (const skillId of drive.skillIds) {
    if (profile.skillIds.includes(skillId)) {
      matched++;
    }
  }

  const total = drive.skillIds.length;
  const text =
    total === 0
      ? "No skills listed for this drive"
      : `${matched} of ${total} listed skills`;

  return {
    eligible,
    reasons,
    match: { matched, total, text },
  };
}
