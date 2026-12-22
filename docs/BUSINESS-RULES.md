# PlacePath — Business Rules (as enforced)

Verified from code at `94f686d`. Each rule states what the code actually
does; where enforcement is weaker than the stated rule, that is called out.
Original rule list: `RULES.md` §7.

## Eligibility

- Pure function `lib/eligibility.ts:checkEligibility`. Department and batch
  are always required (profile value must be in the drive's allowed lists).
  Optional rules apply only when the drive sets them (null = no rule):
  min CGPA, max backlogs, min 10th %, min 12th % (diploma fallback for
  lateral entry), max gap years (blank profile gap counts as 0), gender.
- **Every rule answers in words** — "CGPA 6.5 is below 7.5", missing field =
  failed rule "not filled". Reasons are returned to the student and joined
  into the `403 NOT_ELIGIBLE` message at apply.
- **Skill match is a count, never a percentage**: "N of M listed skills".
  Match never gates applying; eligibility does. `can_apply` = PUBLISHED +
  eligible + deadline not passed (resume requirement not included).
- **Student verification SKIP (Deep lock, 19 Dec 2026):** entered profile
  values count for eligibility. Verification rows exist
  (`profile_field_verifications`; import marks CGPA/backlogs/gap VERIFIED,
  student edits reset to UNVERIFIED) but **nothing reads them** and there is
  no dept review endpoint. RULES.md mentions an "engine flag" — no such flag
  exists in code; flipping verification on is future work, not a toggle.
- Eligibility edits on a PUBLISHED drive require a `reason`, then
  applications (APPLIED/SHORTLISTED/IN_ROUNDS/OFFERED) are re-evaluated
  against the **live profile** and flagged `INELIGIBLE_NOW` — never
  auto-rejected, no notification. Clearing a rule back to null via PATCH is
  impossible (schema has no null) — rules can only change value.
- Students see own-college PUBLISHED + CLOSED drives; DRAFT/CANCELLED → 404.

## Apply, snapshot, consent, withdraw

- Apply requires: own-college drive, PUBLISHED, deadline in future
  (backend-enforced, IST display), eligibility pass, and an active resume
  **only if `drive.resumeRequired`** (default true). RULES.md rule 11 says
  "apply requires an active resume" unconditionally — code is conditional.
- **Idempotent + snapshotted:** one application row per drive+student;
  re-apply returns the existing application (200). Profile snapshot (name,
  roll, academics, skills, links…) is frozen at apply; later edits never
  rewrite it. Dept/company lists, exports and branch counts read the
  snapshot. Caveat: the idempotency check runs after status/deadline checks,
  so re-clicking after close/deadline errors instead of returning the row.
- **Consent:** apply requires `accept_drive_share: true`; if a current
  DRIVE_SHARE text exists a GIVEN consent row is written per apply/re-apply.
  TERMS/PRIVACY are accepted at signup/invite and re-gated on new versions.
  Honest limit: consent rows are **written but never checked** on company
  views, downloads or exports — access control there is status/tenancy based.
  No consent-withdrawal endpoint exists.
- **Withdraw** is blocked only from ACCEPTED/REJECTED/WITHDRAWN (OFFERED and
  DECLINED can withdraw; an ISSUED offer row can be left behind). Withdrawal
  hides the student from company candidates/exports and revokes company
  file-download access; dept still sees them. Re-apply after withdraw reuses
  the row with a fresh snapshot; old timeline/offer rows remain.
- `placement_opt_out` is stored and exposed but **never enforced**.

## Shortlist, rounds, reject

- Shortlist only from APPLIED (dept bulk silently skips others and returns
  counts; company single → 400). **Shortlist freezes the resume**:
  `frozenResumeFileId` = student's current active resume at shortlist time
  (fallback: apply-time file). Dept/company/export prefer frozen.
- Reject from APPLIED/SHORTLISTED/IN_ROUNDS; reason stored on the event, not
  shown to the student.
- Rounds: dept creates (name + optional schedule). Results PASS/FAIL/ABSENT
  are upserted and correctable, only for SHORTLISTED/IN_ROUNDS.
  PASS → IN_ROUNDS, FAIL → REJECTED, ABSENT → event only. No round ordering
  enforcement. Attendance confirm is idempotent and notifies dept.

## Drives and deadlines

- Lifecycle DRAFT → PUBLISHED → CLOSED, or → CANCELLED (reason required).
  Publish requires a future deadline. CLOSED/CANCELLED are not editable.
  Clone makes a fresh DRAFT copy including a possibly-past deadline.
- **Deadlines extend only** (`400 DEADLINE_CANNOT_SHRINK`). Deadline,
  eligibility and status changes write `drive_change_log`; plain-field edits
  are not logged.
- Deadlines are backend truth, displayed in IST with relative time-left.
  Auto-close at deadline does **not** run (jobs never start — KNOWN-LIMITS);
  apply is still blocked by the deadline check.

## Offers

- Dept issues to SHORTLISTED/IN_ROUNDS only; package > 0; expiry default
  7 days (1–60); optional paperwork deadline is display-only, never enforced.
  No college-configurable offer policy exists (RULES.md rule 12 is aspirational).
- Extend: ISSUED only, +1–30 days. Revoke: ISSUED only, application → REJECTED.
- **Accept auto-withdraws** all other APPLIED/SHORTLISTED/IN_ROUNDS/OFFERED
  applications ("Accepted another offer") and declines their open offers.
  Decline → application DECLINED. Expired offers stay ISSUED in lists (jobs
  don't run) but accept/decline are blocked by the expiry check. A student
  with an ACCEPTED application can still apply to new drives — no placement lock.

## Imports and temp passwords

- Dept bulk import (CSV/XLSX ≤5MB): parse → alias/manual column mapping →
  preview with per-row VALID/DUPLICATE/ERROR → confirm creates only VALID
  rows. Student import creates ACTIVE, email-verified users with a 10-char
  temp password, `mustChangePassword`, **7-day expiry**
  (`403 TEMP_PASSWORD_EXPIRED` after). Academics imported are marked VERIFIED.
  Credentials CSV is one-time download (410 after), audit-logged.
- Known trap: there is no change-password flow and imported students get no
  consent rows, so temp-password gate + terms gate can lock them out of
  student routes; only forgot-password OTP reset clears the flag, and OTP
  mail is console-only today (KNOWN-LIMITS.md).
- Round-results import matches by roll then email, supports corrections
  ("Will change X to Y"), applies through the same result logic.

## Audit

Append-only `audit_logs` (college, actor, action, target, JSON details);
dept sees latest 100. Actually logged: bulk shortlist/reject, company
shortlist/reject, round results, offer issue/extend/revoke, exports, import
confirm + credentials download, prep-resource create/update/deactivate.
**Not logged:** drive lifecycle/edits (only `drive_change_log`), company and
masters changes, consent-text publish, invites, apply/withdraw, offer
accept/decline, file downloads, profile edits, AI usage. RULES.md rule 13
("every sensitive action") is stronger than the code.

## Tenancy and security posture

- Cross-college/company access is 404, never 403. Company scope is by
  `company_id`. File download: owner, own-college dept (any file), or a
  company the student has a non-withdrawn application with (any owner file,
  not just the application resume — broader than intended).
- Passwords bcrypt-hashed; OTP/tokens hash-only; uploads magic-byte checked
  (`%PDF`), 5MB cap; CORS single-origin allowlist.
- **Excluded by Deep's order (student-simple):** no lockout, no OTP attempt
  blocking, no resend cooldown, no refresh-token reuse kill, no rate
  limiting, no 2FA. Migration 0002 actively dropped the lockout columns.
  Also absent: helmet headers, CSRF token (sameSite=lax + Bearer only),
  password strength beyond min-8.
