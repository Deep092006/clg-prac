"use client";

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { api, get, patch, post, put, apiError } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { ClaySelect } from "@/components/clay-select";
import { Check, ChevronRight, Send, Sparkles, Target, Trophy } from "lucide-react";
import { ClayInput } from "@/components/clay-input";

interface Profile {
  full_name: string;
  email: string;
  roll_number: string | null;
  phone: string | null;
  department: { id: string; code: string; name: string } | null;
  batch: { id: string; name: string } | null;
  section: string | null;
  gender: string | null;
  current_semester: number | null;
  cgpa: number | null;
  active_backlogs: number | null;
  tenth_percent: number | null;
  twelfth_percent: number | null;
  diploma_percent: number | null;
  gap_years: number | null;
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  skills: { id: string; name: string }[];
  missing_fields: string[];
}

interface Master {
  id: string;
  name: string;
  code?: string;
}

interface ResumeRow {
  id: string;
  file_id: string;
  original_name: string;
  is_active: boolean;
  is_auto: boolean;
  preview_text: string | null;
}

// number input value: empty string means not filled
function num(value: string) {
  return value === "" ? undefined : Number(value);
}

// clay palette, same as home and drives
const C = {
  ink: "#2B2145",
  muted: "#655691",
  violet: "#6A45E8",
  violetDeep: "#5F3FE0",
  peach: "#FFB59E",
  mint: "#9BE8C8",
  mintTint: "#E4FAF0",
  butter: "#FFE29A",
  butterTint: "#FFF6DE",
  skyTint: "#EAF5FF",
  lavender: "#EAE4FF",
  lavenderPale: "#F1EDFF",
  white: "#FFFFFF",
};

const fredoka = "var(--font-fredoka), sans-serif";
const SPRING = "cubic-bezier(0.34,1.56,0.64,1)";

// the clay recipe: inner highlight top-left, inner shade bottom-right, soft outer drop
function clay(bg: string, radius = 32, deep = false): CSSProperties {
  return {
    background: bg,
    borderRadius: radius,
    boxShadow: deep
      ? "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)"
      : "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)",
  };
}

// smaller clay recipe for chips and skill pills
function claySmall(bg: string): CSSProperties {
  return {
    background: bg,
    borderRadius: 999,
    boxShadow:
      "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)",
  };
}

// puffy pill button: squashes when pressed, like real clay
function PuffyButton({
  children,
  href,
  onClick,
  tone = "violet",
  isDisabled = false,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: "violet" | "soft";
  isDisabled?: boolean;
}) {
  const style: CSSProperties = {
    ...(tone === "violet" ? clay(C.violet, 999, true) : clay(C.white, 999)),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    padding: "12px 26px",
    fontFamily: fredoka,
    fontWeight: 600,
    fontSize: 16,
    color: tone === "violet" ? "#FFFFFF" : C.ink,
    cursor: isDisabled ? "default" : "pointer",
    opacity: isDisabled ? 0.65 : 1,
    border: "none",
    textDecoration: "none",
    whiteSpace: "nowrap",
  };
  if (href) {
    return (
      <NextLink href={href} className="clay-btn" style={style}>
        {children}
      </NextLink>
    );
  }
  return (
    <button type="button" className="clay-btn" style={style} onClick={onClick} disabled={isDisabled}>
      {children}
    </button>
  );
}

// section heading with a little clay blob, so the form feels like one family
function SectionTitle({ blob, children, hint }: { blob: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          style={{
            width: 20,
            height: 20,
            borderRadius: "50% 46% 52% 48% / 48% 52% 46% 54%",
            background: blob,
            boxShadow:
              "inset 3px 3px 5px rgba(255,255,255,0.7), inset -3px -3px 5px rgba(43,33,69,0.1), 3px 4px 7px rgba(90,70,180,0.16)",
          }}
        />
        <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 22 }}>{children}</h2>
      </div>
      {hint && (
        <p style={{ fontSize: 13.5, color: C.muted, marginTop: 6, lineHeight: 1.5 }}>{hint}</p>
      )}
    </div>
  );
}

const DRAFT_KEY = "profile-draft";

interface ProfileDraft {
  form: Record<string, string>;
  selectedSkills: string[];
}

export default function ProfilePage() {
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Master[]>([]);
  const [batches, setBatches] = useState<Master[]>([]);
  const [allSkills, setAllSkills] = useState<Master[]>([]);
  const [form, setForm] = useState<Record<string, string>>({});
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [restored, setRestored] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [ats, setAts] = useState<{ score: number; band: string } | null>(null);
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [autoBusy, setAutoBusy] = useState(false);
  const [autoError, setAutoError] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const autoTried = useRef(false);

  // mobile design extras: season counts + latest ATS, quiet on failure
  useEffect(() => {
    get<{ application_counts: Record<string, number> }>("/student/home")
      .then((h) => setCounts(h.application_counts))
      .catch(() => {});
    get<{ score: number; band: string }[]>("/student/ats-check")
      .then((reports) => {
        if (reports[0]) setAts({ score: reports[0].score, band: reports[0].band.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()) });
      })
      .catch(() => {});
  }, []);

  // open one edit section on mobile and bring it into view
  function openEdit(id: string) {
    const next = openSection === id ? null : id;
    setOpenSection(next);
    if (next) {
      setTimeout(() => {
        document.getElementById(`profile-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  }

  // enough profile for a resume: basic + academics + skills
  function profileEnough(p: Profile) {
    return Boolean(p.phone && p.department && p.batch && p.cgpa !== null && p.skills.length > 0);
  }

  // build or refresh the auto resume, student does nothing
  async function generateAuto() {
    if (autoBusy) return;
    setAutoBusy(true);
    setAutoError("");
    try {
      const made = await post<ResumeRow>("/student/resumes/auto-generate");
      setResumes((prev) => {
        const rest = prev.map((r) =>
          made.is_active ? { ...r, is_active: false } : r,
        ).filter((r) => !r.is_auto);
        return [made, ...rest];
      });
      toast("Resume ready — made from your profile");
    } catch (err) {
      setAutoError(apiError(err));
    } finally {
      setAutoBusy(false);
    }
  }

  async function downloadAuto(resume: ResumeRow) {
    try {
      const res = await api.get(`/files/${resume.file_id}/download`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = resume.original_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  // jump straight to the next missing thing, no hunting
  function goNext() {
    const steps = [
      { done: Boolean(form.phone), section: "personal", field: "profile-phone" },
      { done: Boolean(form.department_id && form.batch_id), section: "personal", field: "" },
      { done: form.cgpa !== "" && form.cgpa !== undefined, section: "academics", field: "profile-cgpa" },
      { done: selectedSkills.length > 0, section: "skills", field: "" },
    ];
    const next = steps.find((s) => !s.done);
    if (!next) return;
    setOpenSection(next.section);
    setTimeout(() => {
      document.getElementById(`profile-${next.section}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (next.field) document.getElementById(next.field)?.focus({ preventScroll: true });
    }, 80);
  }

  async function load() {
    setLoadError(null);

    try {
      const [p, deps, bats, skills] = await Promise.all([
        get<Profile>("/student/profile"),
        get<Master[]>("/masters/departments"),
        get<Master[]>("/masters/batches"),
        get<Master[]>("/masters/skills"),
      ]);
      setProfile(p);
      setDepartments(deps);
      setBatches(bats);
      setAllSkills(skills);

      // resume builds itself once the profile is enough, no button needed
      get<ResumeRow[]>("/student/resumes")
        .then((rows) => {
          setResumes(rows);
          if (!autoTried.current && profileEnough(p) && !rows.some((r) => r.is_auto)) {
            autoTried.current = true;
            generateAuto();
          }
        })
        .catch(() => {});

      const fetchedForm = {
        roll_number: p.roll_number ?? "",
        phone: p.phone ?? "",
        department_id: p.department?.id ?? "",
        batch_id: p.batch?.id ?? "",
        section: p.section ?? "",
        gender: p.gender ?? "",
        current_semester: p.current_semester?.toString() ?? "",
        cgpa: p.cgpa?.toString() ?? "",
        active_backlogs: p.active_backlogs?.toString() ?? "",
        tenth_percent: p.tenth_percent?.toString() ?? "",
        twelfth_percent: p.twelfth_percent?.toString() ?? "",
        diploma_percent: p.diploma_percent?.toString() ?? "",
        gap_years: p.gap_years?.toString() ?? "",
        github_url: p.github_url ?? "",
        linkedin_url: p.linkedin_url ?? "",
        portfolio_url: p.portfolio_url ?? "",
      };
      const fetchedSkills = p.skills.map((s) => s.id);

      // unsaved edits win over the fetched profile, and we say so
      const draft = loadDraft<ProfileDraft>(DRAFT_KEY);

      if (draft) {
        setForm({ ...fetchedForm, ...draft.form });
        setSelectedSkills(draft.selectedSkills ?? fetchedSkills);
        setRestored(true);
      } else {
        setForm(fetchedForm);
        setSelectedSkills(fetchedSkills);
      }
    } catch (err) { setLoadError(apiError(err)); }
  }

  useEffect(() => {
    load();
  }, []);

  // every edit lands in the draft, so a session redirect loses nothing
  function set(key: string, value: string) {
    const next = { ...form, [key]: value };
    setForm(next);
    saveDraft(DRAFT_KEY, { form: next, selectedSkills });
  }

  // dynamic skill: type any skill, add it, no fixed limit
  async function addSkill() {
    const name = newSkill.trim();
    if (!name) return;
    try {
      const created = await post<Master>("/student/skills/custom", { name });
      setAllSkills((prev) => prev.some((x) => x.id === created.id) ? prev : [...prev, created]);
      if (!selectedSkills.includes(created.id)) toggleSkill(created.id);
      setNewSkill("");
      toast(`Skill added: ${created.name}`);
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  function toggleSkill(id: string) {
    const next = selectedSkills.includes(id)
      ? selectedSkills.filter((s) => s !== id)
      : [...selectedSkills, id];
    setSelectedSkills(next);
    saveDraft(DRAFT_KEY, { form, selectedSkills: next });
  }

  async function save() {
    setBusy(true);
    setSaveError("");
    try {
      const body: Record<string, unknown> = {};
      if (form.roll_number) body.roll_number = form.roll_number;
      if (form.phone) body.phone = form.phone;
      if (form.department_id) body.department_id = form.department_id;
      if (form.batch_id) body.batch_id = form.batch_id;
      if (form.section) body.section = form.section;
      if (form.gender) body.gender = form.gender;
      body.current_semester = num(form.current_semester);
      body.cgpa = num(form.cgpa);
      body.active_backlogs = num(form.active_backlogs);
      body.tenth_percent = num(form.tenth_percent);
      body.twelfth_percent = num(form.twelfth_percent);
      body.diploma_percent = num(form.diploma_percent);
      body.gap_years = num(form.gap_years);
      if (form.github_url) body.github_url = form.github_url;
      if (form.linkedin_url) body.linkedin_url = form.linkedin_url;
      if (form.portfolio_url) body.portfolio_url = form.portfolio_url;

      // drop undefined so empty fields stay untouched
      for (const key of Object.keys(body)) {
        if (body[key] === undefined) delete body[key];
      }

      await patch("/student/profile", body);
      await put("/student/skills", { skill_ids: selectedSkills });

      // saved: the draft has done its job
      clearDraft(DRAFT_KEY);
      setRestored(false);

      const fresh = await get<Profile>("/student/profile");
      setProfile(fresh);
      toast("Profile saved");

      // profile changed, so the auto resume refreshes itself right here
      if (profileEnough(fresh)) {
        autoTried.current = true;
        generateAuto();
      }
    } catch (err) {
      // toast announces it; the banner keeps it on screen until the next save
      setSaveError(apiError(err));
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load your profile"
        message="This is on us, not you — your profile is safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!profile) return <Loading />;

  const autoResume = resumes.find((r) => r.is_auto) ?? null;
  const manualActive = resumes.some((r) => r.is_active && !r.is_auto);
  const steps = [
    { label: "Basic details", done: Boolean(form.phone && form.department_id && form.batch_id) },
    { label: "Academics", done: Boolean(form.cgpa) },
    { label: "Skills", done: selectedSkills.length > 0 },
    { label: "Resume", done: Boolean(autoResume) },
  ];
  const stepsDone = steps.filter((s) => s.done).length;

  // one card, same on mobile and desktop: finish profile, resume appears
  function autoResumeCard() {
    return (
      <section className="clay-pop" style={{ ...clay(C.mintTint, 32), padding: "22px 24px", marginTop: 16, marginBottom: 20 }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
              {autoResume ? "✓ Resume ready" : "Your resume builds itself"}
            </p>
            <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>
              {autoBusy
                ? "Building your resume from your profile…"
                : autoResume
                  ? manualActive
                    ? "Auto version is ready beside your uploaded resume — that one stays active."
                    : "Made from your profile. Companies will get this one."
                  : "Fill basic details, academics and skills — no separate resume form, no leaving this page."}
            </p>
          </div>
          <span style={{ ...claySmall(C.white), padding: "8px 14px", fontSize: 13.5, fontWeight: 700, color: "#14532D", whiteSpace: "nowrap" }}>
            {stepsDone}/4 steps
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {steps.map((s) => (
            <span
              key={s.label}
              style={{
                ...claySmall(s.done ? C.mint : C.white),
                padding: "8px 14px",
                fontSize: 13,
                fontWeight: 700,
                color: s.done ? "#14532D" : C.muted,
              }}
            >
              {s.done ? "✓ " : ""}{s.label}
            </span>
          ))}
        </div>

        {autoError && (
          <p role="alert" style={{ fontSize: 13.5, color: "#7A2E14", marginTop: 12 }}>{autoError}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {!autoResume && stepsDone < 3 && (
            <PuffyButton onClick={goNext}>Next: finish your profile</PuffyButton>
          )}
          {!autoResume && stepsDone >= 3 && (
            <PuffyButton isDisabled={autoBusy} onClick={generateAuto}>
              {autoBusy ? "Building…" : "Build my resume"}
            </PuffyButton>
          )}
          {autoResume && (
            <>
              <PuffyButton onClick={() => downloadAuto(autoResume)}>Download resume</PuffyButton>
              <PuffyButton tone="soft" onClick={() => setShowPreview(!showPreview)}>
                {showPreview ? "Hide preview" : "Preview"}
              </PuffyButton>
              <button
                type="button"
                onClick={generateAuto}
                disabled={autoBusy}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, color: C.violetDeep, padding: "8px 4px" }}
              >
                {autoBusy ? "Refreshing…" : "Refresh from profile"}
              </button>
            </>
          )}
        </div>

        {autoResume && showPreview && autoResume.preview_text && (
          <pre
            style={{
              ...clay(C.white, 24),
              padding: "18px 20px",
              marginTop: 16,
              fontSize: 13.5,
              lineHeight: 1.6,
              whiteSpace: "pre-wrap",
              fontFamily: "inherit",
              color: C.ink,
            }}
          >
            {autoResume.preview_text}
          </pre>
        )}
      </section>
    );
  }

  return (
    <div className="profile-scope" style={{ color: C.ink }}>
      <style>{`
        .clay-pop { animation: clayPop .6s ${SPRING} both; }
        .clay-pop-1 { animation-delay: .06s; }
        .clay-pop-2 { animation-delay: .12s; }
        .clay-pop-3 { animation-delay: .18s; }
        @keyframes clayPop {
          from { opacity: 0; transform: scale(.96) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .clay-btn { transition: transform .18s ${SPRING}, box-shadow .18s ease; }
        .clay-btn:hover { transform: translateY(-2px) scale(1.02); }
        .clay-btn:active {
          transform: scale(.96);
          box-shadow: inset 8px 8px 14px rgba(255,255,255,.35), inset -8px -8px 14px rgba(0,0,0,.2), 4px 6px 10px rgba(90,70,180,.2) !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .clay-pop { animation: none !important; }
          .clay-btn { transition: none !important; }
        }
        /* mobile: form sections open one at a time from the edit rows */
        @media (max-width: 1023px) {
          .profile-section { display: none; padding: 20px !important; scroll-margin-top: 84px; }
          .profile-section.open { display: block; }
          .profile-scope .clay-btn { min-height: 44px; }
        }
      `}</style>


      {/* mobile summary first, like the figma frame: ready card, counts, edit rows */}
      <div className="lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 28, lineHeight: 1.15 }}>Profile</h1>
          <span style={{ ...claySmall(C.mint), padding: "8px 14px", fontSize: 13.5, fontWeight: 700, color: "#14532D", whiteSpace: "nowrap" }}>
            ✓ {10 - profile.missing_fields.length}/10 ready
          </span>
        </div>
        <p style={{ fontSize: 15, color: C.muted, marginTop: 4 }}>What companies see when you apply.</p>

        <section className="clay-pop" style={{ ...clay(C.white, 32), padding: 20, marginTop: 18 }}>
          <div className="flex items-center gap-4">
            <span
              aria-hidden
              className="flex shrink-0 flex-col items-center justify-center"
              style={{
                width: 96,
                height: 96,
                borderRadius: "50%",
                background: "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 60%, #2FA97C)",
                boxShadow: "inset 6px 6px 12px rgba(255,255,255,0.45), inset -6px -6px 12px rgba(0,0,0,0.15), 0 0 0 10px #EAE4FF, 10px 14px 20px rgba(90,70,180,0.25)",
                color: "#14532D",
              }}
            >
              <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 28, lineHeight: 1 }}>{10 - profile.missing_fields.length}/10</span>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, marginTop: 3 }}>READY</span>
            </span>
            <div className="min-w-0">
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 20 }}>
                {profile.missing_fields.length === 0 ? "Ready to apply" : "Almost ready"}
              </p>
              <p style={{ fontSize: 13.5, color: C.muted, marginTop: 3 }}>
                {profile.missing_fields.length === 0
                  ? "Profile complete · 10 of 10 done (resume included)"
                  : `${10 - profile.missing_fields.length} of 10 done · missing ${profile.missing_fields.join(", ").replaceAll("_", " ")}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.cgpa !== null && (
                  <span style={{ ...claySmall(C.lavenderPale), padding: "7px 13px", fontSize: 13, fontWeight: 700, color: C.violetDeep }}>
                    CGPA {profile.cgpa}
                  </span>
                )}
                {ats && (
                  <span style={{ ...claySmall(C.mintTint), padding: "7px 13px", fontSize: 13, fontWeight: 700, color: "#14532D" }}>
                    ATS {ats.score}/100 {ats.band}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="clay-btn"
            onClick={() => openEdit(openSection ?? "personal")}
            style={{ ...clay(C.violet, 999, true), width: "100%", minHeight: 52, marginTop: 18, border: "none", cursor: "pointer", fontFamily: fredoka, fontWeight: 600, fontSize: 16, color: "#FFFFFF" }}
          >
            Edit profile
          </button>
        </section>

        {autoResumeCard()}

        {counts && (
          <section className="clay-pop clay-pop-1" style={{ ...clay(C.white, 32), padding: "18px 8px", marginTop: 16 }}>
            <div className="grid grid-cols-3 text-center">
              {[
                { icon: <Send size={18} color={C.violet} />, value: Object.values(counts).reduce((a, b) => a + b, 0), label: "Applied", color: "#1D4E79" },
                { icon: <Target size={18} color={C.violet} />, value: (counts.IN_ROUNDS ?? 0) + (counts.SHORTLISTED ?? 0), label: "In rounds", color: "#6B4E00" },
                { icon: <Trophy size={18} color={C.violet} />, value: (counts.OFFERED ?? 0) + (counts.ACCEPTED ?? 0), label: "Offers", color: "#14532D" },
              ].map((s, i) => (
                <div key={s.label} style={i > 0 ? { borderLeft: `2px solid ${C.lavender}` } : undefined}>
                  <p className="flex items-center justify-center gap-1.5" style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 24 }}>
                    {s.icon} {s.value}
                  </p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: s.color, marginTop: 2 }}>{s.label}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        {counts && (
          <p style={{ fontSize: 13.5, color: C.muted, textAlign: "center", marginTop: 10 }}>
            {Object.values(counts).reduce((a, b) => a + b, 0)} applied · {(counts.IN_ROUNDS ?? 0) + (counts.SHORTLISTED ?? 0)} in rounds · {(counts.OFFERED ?? 0) + (counts.ACCEPTED ?? 0)} offers
          </p>
        )}

        <div className="flex items-baseline justify-between" style={{ marginTop: 22, marginBottom: 12 }}>
          <h2 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19 }}>Edit your profile</h2>
          <span style={{ fontSize: 13, color: C.muted }}>Tap a row to edit</span>
        </div>
        <div className="space-y-3">
          {[
            {
              id: "personal",
              icon: <Send size={20} color={C.violet} />,
              tint: C.lavenderPale,
              title: "Personal details",
              sub: [profile.full_name, profile.department?.code, profile.batch?.name].filter(Boolean).join(" · "),
            },
            {
              id: "academics",
              icon: <Check size={20} color="#14532D" />,
              tint: C.mintTint,
              title: "Academics",
              sub: profile.cgpa !== null ? `CGPA ${profile.cgpa} · ${profile.active_backlogs ? `${profile.active_backlogs} backlogs` : "No backlogs"}` : "Add your CGPA and marks",
            },
            {
              id: "skills",
              icon: <Sparkles size={20} color="#6B4E00" />,
              tint: C.butterTint,
              title: "Skills",
              sub: profile.skills.length
                ? `${profile.skills.slice(0, 3).map((s) => s.name).join(", ")}${profile.skills.length > 3 ? ` +${profile.skills.length - 3} more` : ""}`
                : "Pick the skills you have",
            },
            {
              id: "links",
              icon: <Target size={20} color={C.violet} />,
              tint: C.lavenderPale,
              title: "Resume & links",
              sub: ats ? `ATS ${ats.score}/100 ${ats.band} · tap to update` : "GitHub, LinkedIn, portfolio",
            },
          ].map((row) => (
            <button
              key={row.id}
              type="button"
              aria-expanded={openSection === row.id}
              onClick={() => openEdit(row.id)}
              className="flex w-full items-center gap-3 text-left"
              style={{ ...clay(C.white, 30), minHeight: 76, padding: "14px 18px", border: "none", cursor: "pointer", color: C.ink }}
            >
              <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: row.tint }}>
                {row.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>{row.title}</span>
                <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.sub}</span>
              </span>
              <ChevronRight size={20} color={C.muted} style={{ transform: openSection === row.id ? "rotate(90deg)" : "none", transition: "transform .2s ease", flexShrink: 0 }} />
            </button>
          ))}

          <NextLink
            href="/student/resumes"
            className="flex w-full items-center gap-3"
            style={{ ...clay(C.white, 30), minHeight: 76, padding: "14px 18px", color: C.ink, textDecoration: "none" }}
          >
            <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: C.peach }}>
              <Send size={20} color="#7A2E14" />
            </span>
            <span className="min-w-0 flex-1">
              <span style={{ display: "block", fontFamily: fredoka, fontWeight: 600, fontSize: 16 }}>Snapshot & preview</span>
              <span style={{ display: "block", fontSize: 13, color: C.muted, marginTop: 2 }}>Preview what companies see</span>
            </span>
            <ChevronRight size={20} color={C.muted} style={{ flexShrink: 0 }} />
          </NextLink>
        </div>

        <p style={{ fontSize: 13.5, color: C.muted, textAlign: "center", lineHeight: 1.55, marginTop: 18 }}>
          Edits apply to future applications. Sent snapshots stay frozen.
        </p>
      </div>

      {/* page header in clay type, save stays one puffy tap away */}
      <header className="clay-pop hidden flex-wrap items-start justify-between gap-4 lg:flex" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 34, lineHeight: 1.15 }}>
            My Profile
          </h1>
          <p style={{ fontSize: 15, color: C.muted, marginTop: 6, lineHeight: 1.55 }}>
            This is what companies see when you apply. Complete it once, and every drive checks itself against you.
          </p>
        </div>
        <PuffyButton isDisabled={busy} onClick={save}>
          {busy ? "Saving…" : "Save profile"}
        </PuffyButton>
      </header>

      <div className="clay-pop clay-pop-1 hidden lg:block" style={{ marginBottom: 8 }}>
        <PuffyButton href="/student/resumes" tone="soft">
          My resumes →
        </PuffyButton>
      </div>

      <div className="hidden lg:block">{autoResumeCard()}</div>

      {restored && (
        <section
          role="status"
          className="clay-pop clay-pop-1"
          style={{ ...clay(C.skyTint, 32), padding: "18px 24px", marginBottom: 20 }}
        >
          <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55 }}>
            Restored your unsaved edits — they were kept safe while you logged back in. Save when you are ready.
          </p>
        </section>
      )}

      {saveError && (
        <section
          role="alert"
          className="clay-pop clay-pop-1"
          style={{ ...clay(C.butterTint, 32), padding: "18px 24px", marginBottom: 20 }}
        >
          <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55 }}>
            Your profile did not save: {saveError} Your edits are still here — fix the issue and save again.
          </p>
        </section>
      )}

      {profile.missing_fields.length > 0 && (
        <section
          className="clay-pop clay-pop-1"
          style={{ ...clay(C.butterTint, 32), padding: "22px 26px", marginBottom: 20 }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span
              style={{
                ...claySmall(C.butter),
                padding: "6px 13px",
                fontSize: 12.5,
                fontWeight: 700,
                color: "#6B4E00",
                whiteSpace: "nowrap",
              }}
            >
              Still missing
            </span>
            <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.55 }}>
              {profile.missing_fields.join(", ").replaceAll("_", " ")} — drives
              check these for eligibility
            </p>
          </div>
        </section>
      )}

      {/* basic details on a white clay panel */}
      <section id="profile-personal" className={`profile-section clay-pop clay-pop-1 ${openSection === "personal" ? "open" : ""}`} style={{ ...clay(C.white, 32), padding: "26px 28px", marginBottom: 20, position: "relative", zIndex: 40 }}>
        <SectionTitle blob={C.lavender}>Basic details</SectionTitle>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <ClayInput label="Full name" value={profile.full_name} isDisabled />
          <ClayInput label="Email" value={profile.email} isDisabled />
          <ClayInput
            label="Roll number"
            value={form.roll_number}
            onChange={(v) => set("roll_number", v)}
            placeholder="e.g. 21CSE045"
          />
          <ClayInput
            id="profile-phone"
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={(v) => set("phone", v)}
            placeholder="9876543210"
          />
          <ClaySelect
            label="Department"
            placeholder="Select department"
            value={form.department_id || undefined}
            onChange={(v) => set("department_id", v)}
            options={departments.map((d) => ({
              value: d.id,
              label: `${d.code} — ${d.name}`,
            }))}
          />
          <ClaySelect
            label="Batch"
            placeholder="Select batch"
            value={form.batch_id || undefined}
            onChange={(v) => set("batch_id", v)}
            options={batches.map((b) => ({ value: b.id, label: b.name }))}
          />
          <ClayInput
            label="Section"
            value={form.section}
            onChange={(v) => set("section", v)}
            placeholder="A"
          />
          <ClaySelect
            label="Gender"
            placeholder="Select"
            value={form.gender || undefined}
            onChange={(v) => set("gender", v)}
            options={[
              { value: "MALE", label: "Male" },
              { value: "FEMALE", label: "Female" },
              { value: "OTHER", label: "Other" },
            ]}
          />
          <ClayInput
            label="Current semester"
            inputMode="numeric"
            value={form.current_semester}
            onChange={(v) => set("current_semester", v)}
          />
        </div>
      </section>

      {/* academics on a mint-tinted clay panel */}
      <section id="profile-academics" className={`profile-section clay-pop clay-pop-2 ${openSection === "academics" ? "open" : ""}`} style={{ ...clay(C.mintTint, 32), padding: "26px 28px", marginBottom: 20 }}>
        <SectionTitle blob={C.mint} hint="Eligibility checks use these numbers">
          Academics
        </SectionTitle>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <ClayInput
            id="profile-cgpa"
            label="CGPA"
            inputMode="decimal"
            value={form.cgpa}
            onChange={(v) => set("cgpa", v)}
            placeholder="8.40"
          />
          <ClayInput
            label="Active backlogs"
            inputMode="numeric"
            value={form.active_backlogs}
            onChange={(v) => set("active_backlogs", v)}
            placeholder="0"
          />
          <ClayInput
            label="Gap years"
            inputMode="numeric"
            value={form.gap_years}
            onChange={(v) => set("gap_years", v)}
            placeholder="0"
          />
          <ClayInput
            label="10th percent"
            inputMode="decimal"
            value={form.tenth_percent}
            onChange={(v) => set("tenth_percent", v)}
            placeholder="90"
          />
          <ClayInput
            label="12th percent"
            inputMode="decimal"
            value={form.twelfth_percent}
            onChange={(v) => set("twelfth_percent", v)}
            placeholder="85"
          />
          <ClayInput
            label="Diploma percent (lateral entry)"
            inputMode="decimal"
            value={form.diploma_percent}
            onChange={(v) => set("diploma_percent", v)}
            placeholder="Optional"
          />
        </div>
      </section>

      {/* skills as puffy toggle pills */}
      <section id="profile-skills" className={`profile-section clay-pop clay-pop-2 ${openSection === "skills" ? "open" : ""}`} style={{ ...clay(C.white, 32), padding: "26px 28px", marginBottom: 20 }}>
        <SectionTitle blob={C.peach} hint="Pick the skills you have — drives show your match">
          Skills
        </SectionTitle>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {allSkills.map((s) => {
            const selected = selectedSkills.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                className="clay-btn"
                aria-pressed={selected}
                onClick={() => toggleSkill(s.id)}
                style={{
                  ...(selected ? clay(C.violet, 999, true) : claySmall(C.lavenderPale)),
                  border: "none",
                  cursor: "pointer",
                  padding: "10px 18px",
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 14.5,
                  color: selected ? "#FFFFFF" : C.ink,
                }}
              >
                {selected ? "✓ " : ""}
                {s.name}
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addSkill()}
            placeholder="Type any skill — e.g. Docker"
            aria-label="New skill name"
            style={{
              flex: "1 1 220px", height: 52, borderRadius: 18,
              border: "2px solid #E3DCFF", padding: "0 14px", fontSize: 16, outline: "none",
            }}
          />
          <button
            type="button"
            onClick={addSkill}
            disabled={!newSkill.trim()}
            style={{
              height: 52, padding: "0 26px", borderRadius: 999, border: "none",
              background: "#6A45E8", color: "#fff", fontFamily: fredoka,
              fontWeight: 600, fontSize: 16, cursor: "pointer",
              opacity: newSkill.trim() ? 1 : 0.5,
            }}
          >
            + Add skill
          </button>
        </div>
        <p style={{ fontSize: 13, color: "#6B6390", marginTop: 10 }}>
          No fixed list — add as many skills as you have.
        </p>
      </section>

      {/* links on a sky-tinted clay panel */}
      <section id="profile-links" className={`profile-section clay-pop clay-pop-3 ${openSection === "links" ? "open" : ""}`} style={{ ...clay(C.skyTint, 32), padding: "26px 28px" }}>
        <SectionTitle blob={C.skyTint}>Links</SectionTitle>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <ClayInput
            label="GitHub"
            type="url"
            value={form.github_url}
            onChange={(v) => set("github_url", v)}
            placeholder="https://github.com/you"
          />
          <ClayInput
            label="LinkedIn"
            type="url"
            value={form.linkedin_url}
            onChange={(v) => set("linkedin_url", v)}
            placeholder="https://linkedin.com/in/you"
          />
          <ClayInput
            label="Portfolio"
            type="url"
            value={form.portfolio_url}
            onChange={(v) => set("portfolio_url", v)}
            placeholder="https://you.dev"
          />
        </div>
      </section>

      {/* mobile save bar: always one thumb tap away, clear of the drawer hint */}
      <div
        className="lg:hidden"
        style={{
          position: "sticky",
          bottom: 12,
          zIndex: 20,
          marginTop: 20,
          ...clay(C.white, 999),
          padding: 8,
        }}
      >
        <button
          type="button"
          className="clay-btn"
          disabled={busy}
          onClick={save}
          style={{ ...clay(C.violet, 999, true), width: "100%", minHeight: 52, border: "none", cursor: busy ? "wait" : "pointer", fontFamily: fredoka, fontWeight: 600, fontSize: 16, color: "#FFFFFF", opacity: busy ? 0.65 : 1 }}
        >
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>
    </div>
  );
}
