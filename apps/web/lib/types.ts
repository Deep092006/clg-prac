// api response shapes used by pages
export interface DriveSummary {
  id: string;
  company: { id: string; name: string };
  title: string;
  role_title: string;
  description: string | null;
  location: string | null;
  work_mode: string;
  package_min_lpa: number | null;
  package_max_lpa: number | null;
  openings: number | null;
  status: string;
  resume_required: boolean;
  deadline_ist: string;
  time_left: string;
  departments: { id: string; code: string; name: string }[];
  batches: { id: string; name: string }[];
  skills: { id: string; name: string }[];
  eligible: boolean;
  rounds?: { id: string; name: string; scheduled_at_ist: string | null }[];
  reasons: { rule: string; passed: boolean; message: string }[];
  match: { matched: number; total: number; text: string };
  can_apply: boolean;
}

export interface ApplicationSummary {
  id: string;
  status: string;
  drive: {
    id: string;
    title: string;
    role_title: string;
    company: string;
    deadline_ist: string;
    time_left: string;
  };
  applied_at: string;
  who_acts_next: string;
  next_round: {
    id: string;
    name: string;
    scheduled_at_ist: string | null;
    attendance_confirmed: boolean;
  } | null;
  timeline?: { type: string; note: string | null; at: string }[];
}

export interface Offer {
  id: string;
  application_id: string;
  drive: { id: string; title: string; role_title: string; company: string };
  package_lpa: number;
  status: string;
  expires_ist: string;
  paperwork_deadline_ist: string | null;
  paperwork_time_left: string | null;
  created_at: string;
}

export function packageText(min: number | null, max: number | null) {
  if (min === null && max === null) return "Package not disclosed";
  if (min !== null && max !== null) return `₹${min}–${max} LPA`;
  return `₹${min ?? max} LPA`;
}

export interface DeptDrive {
  id: string;
  company: { id: string; name: string };
  title: string;
  role_title: string;
  description: string | null;
  location: string | null;
  work_mode: string;
  package_min_lpa: number | null;
  package_max_lpa: number | null;
  openings: number | null;
  status: string;
  resume_required: boolean;
  apply_deadline: string;
  min_cgpa: number | null;
  max_backlogs: number | null;
  min_tenth_percent: number | null;
  min_twelfth_percent: number | null;
  max_gap_years: number | null;
  gender_criterion: string | null;
  departments: { id: string; code: string; name: string }[];
  batches: { id: string; name: string }[];
  skills: { id: string; name: string }[];
}

export interface Applicant {
  id: string;
  student: { id: string; name: string; email: string };
  status: string;
  flag: string | null;
  cgpa: number | null;
  department: string | null;
  batch: string | null;
  match: string;
  snapshot?: { skills: string[] };
  resume_file_id: string | null;
  applied_at: string;
}
