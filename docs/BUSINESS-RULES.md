# ⚖️ PlacePath — Business Rules

> **A placement platform where every rule explains itself.**
> - Eligibility answers in words, never a silent reject.
> - Skill match is an honest count — "N of M listed skills", never %.
> - What you applied with is frozen. What you accept, closes the rest.

> **📌 TL;DR**
> - Verified from code at `94f686d`. This doc says what code actually does.
> - Eligibility gates applying. Skill match never gates.
> - Student verification is SKIP (Deep lock, 19 Dec 2026).
> - Routes: [API.md](./API.md) · AI rules: [AI-FEATURES.md](./AI-FEATURES.md)
> - Roadmap notes: [ROADMAP.md](./ROADMAP.md)

- Original rule list: `RULES.md` §7 — see [../RULES.md](../RULES.md).

## ✨ Design guarantees at a glance

| Guarantee | How it works |
|---|---|
| 🎯 Eligibility in words | Pure function; every rule answers in words |
| 🧮 Honest skill match | "N of M listed skills"; never %, never gates apply |
| 🧊 Frozen snapshot | Profile frozen at apply; edits never rewrite it |
| 🔁 Idempotent apply | One row per drive + student; re-apply returns it |
| 🤝 Consent model | `accept_drive_share` required; GIVEN row per apply |
| 🕐 IST deadlines | Backend-enforced, displayed in IST, extend-only |
| 🎉 Offer auto-withdraw | Accepting closes every other live application |
| 🧾 Audit trail | Append-only `audit_logs` + `drive_change_log` |
| 🏫 Tenancy | Cross-college / cross-company → `404`, never `403` |

**Design notes** (brief, factual — detail in [ROADMAP.md](./ROADMAP.md)):

- Student verification rows exist; nothing reads them yet (SKIP lock).
- Consent rows are written per apply; views use status/tenancy checks.
- `placement_opt_out` is stored + exposed; enforcement is roadmap.
- Auto-close jobs don't run yet; the apply deadline check still blocks.
- Offer paperwork deadline is display-only.
- No placement lock after accept yet.
- Audit covers key actions; wider coverage is roadmap.
- Rate limiting / lockout / 2FA excluded by Deep's order (student-simple).

## 🎯 Eligibility — every rule answers in words

- Pure function: `lib/eligibility.ts:checkEligibility`.

### Always required

- Department: profile value must be in the drive's allowed list.
- Batch: profile value must be in the drive's allowed list.

### Optional rules

Optional rules apply only when the drive sets them. `null` = no rule.

| Rule | Notes |
|---|---|
| Min CGPA | Only if set on the drive |
| Max backlogs | Only if set on the drive |
| Min 10th % | Only if set on the drive |
| Min 12th % | Diploma fallback for lateral entry |
| Max gap years | Blank profile gap counts as 0 |
| Gender | Only if set on the drive |

### How results are explained

- **Every rule answers in words.**
  - Example: "CGPA 6.5 is below 7.5".
  - Missing field = failed rule: "not filled".
- Reasons are returned to the student.
- At apply, reasons join into the `403 NOT_ELIGIBLE` message.

### Skill match ≠ eligibility

- **Skill match is a count, never a percentage.**
  - Format: "N of M listed skills".
- Match never gates applying. Eligibility does.
- `can_apply` = PUBLISHED + eligible + deadline not passed.
- Resume requirement is **not** included in `can_apply`.

### Student verification: SKIP

> **Deep lock, 19 Dec 2026:** entered profile values count for eligibility.

- Verification rows exist: `profile_field_verifications`.
- Import marks CGPA / backlogs / gap as VERIFIED.
- Student edits reset fields to UNVERIFIED.
- Design note: nothing reads these rows yet.
- There is no dept review endpoint.
- `RULES.md` mentions an "engine flag".
  - No such flag exists in code.
  - Turning verification on is future work, not a toggle.
  - See [ROADMAP.md](./ROADMAP.md).

### Editing eligibility on a live drive

- Eligibility edits on a PUBLISHED drive require a `reason`.
- Then applications are re-evaluated.
  - States checked: APPLIED / SHORTLISTED / IN_ROUNDS / OFFERED.
  - Checked against the **live profile**, not the snapshot.
- Newly ineligible applications are flagged `INELIGIBLE_NOW`.
- They are never auto-rejected.
- No notification is sent.
- Clearing a rule back to `null` via PATCH is impossible.
  - The schema has no null.
  - Rules can only change value.

### Drive visibility

- Students see own-college PUBLISHED + CLOSED drives.
- DRAFT / CANCELLED drives → `404` for students.

## 📝 Apply, snapshot, consent, withdraw

Routes: [API.md](./API.md#student-core-20).

### Apply requirements

- [ ] Drive belongs to the student's college.
- [ ] Drive is PUBLISHED.
- [ ] Deadline is in the future.
  - Backend-enforced. Displayed in IST.
- [ ] Eligibility passes.
- [ ] Active resume — **only if `drive.resumeRequired`**.
  - Default is `true`.
  - Note: `RULES.md` rule 11 says resume is always required.
  - Code is conditional. Code wins here.

### Apply + consent flow

```mermaid
flowchart TD
    A["Student clicks apply"] --> B{"Own-college + PUBLISHED?"}
    B -->|"No"| X["Error"]
    B -->|"Yes"| C{"Deadline in future?"}
    C -->|"No"| X
    C -->|"Yes"| D{"Already applied?"}
    D -->|"Yes"| E["Return existing application: 200"]
    D -->|"No, or re-apply after withdraw"| F{"Eligible?"}
    F -->|"No"| G["403 NOT_ELIGIBLE with reasons"]
    F -->|"Yes"| H{"Resume required + active?"}
    H -->|"Required, missing"| I["400 RESUME_REQUIRED"]
    H -->|"OK"| J{"accept_drive_share is true?"}
    J -->|"No"| X
    J -->|"Yes"| K["Freeze profile snapshot"]
    K --> L["Write GIVEN consent row, if current DRIVE_SHARE text exists"]
    L --> M["Application created"]
```

Order note, shown above:

- The idempotency check runs **after** status/deadline checks.
- Re-clicking after close/deadline errors.
- It does not return the existing row in that case.

### 🔁 Idempotent + 🧊 snapshotted

- One application row per drive + student.
- Re-apply returns the existing application (`200`).
- Profile snapshot is frozen at apply.
  - Snapshot holds name, roll, academics, skills, links, etc.
  - Later profile edits never rewrite it.
- Snapshot readers:
  - Dept lists. Company lists. Exports. Branch counts.

### 🤝 Consent model

- Apply requires `accept_drive_share: true`.
- If a current DRIVE_SHARE text exists:
  - A GIVEN consent row is written per apply / re-apply.
- TERMS / PRIVACY are accepted at signup / invite.
- TERMS / PRIVACY re-gate students on new versions.
- Design note: consent rows are written; views don't check them yet.
  - Not checked on company views, downloads, or exports.
  - Access control there is status/tenancy based.
  - See [ROADMAP.md](./ROADMAP.md).
- No consent-withdrawal endpoint exists.

### Withdraw

- Withdraw is blocked only from:
  - ACCEPTED, REJECTED, WITHDRAWN.
- So OFFERED and DECLINED **can** withdraw.
  - An ISSUED offer row can be left behind.
- Withdrawal hides the student from:
  - Company candidates. Company exports.
- Withdrawal revokes company file-download access.
- Dept still sees the withdrawn student.
- Re-apply after withdraw reuses the same row.
  - It takes a fresh snapshot.
  - Old timeline rows remain.
  - Old offer rows remain.

### Design note

- `placement_opt_out` is stored and exposed.
- Enforcement is roadmap — [ROADMAP.md](./ROADMAP.md).

## 🔀 Application state machine

```mermaid
stateDiagram-v2
    [*] --> APPLIED: apply
    APPLIED --> SHORTLISTED: shortlist, resume frozen
    APPLIED --> REJECTED: reject
    SHORTLISTED --> IN_ROUNDS: round PASS
    IN_ROUNDS --> IN_ROUNDS: round PASS again
    SHORTLISTED --> REJECTED: reject or round FAIL
    IN_ROUNDS --> REJECTED: reject or round FAIL
    SHORTLISTED --> OFFERED: offer issued
    IN_ROUNDS --> OFFERED: offer issued
    OFFERED --> ACCEPTED: accept offer
    OFFERED --> DECLINED: decline offer
    OFFERED --> REJECTED: offer revoked
    APPLIED --> WITHDRAWN: withdraw
    SHORTLISTED --> WITHDRAWN: withdraw
    IN_ROUNDS --> WITHDRAWN: withdraw
    OFFERED --> WITHDRAWN: withdraw
    DECLINED --> WITHDRAWN: withdraw
    WITHDRAWN --> APPLIED: re-apply, fresh snapshot
```

- ABSENT round result = event only. No state move.
- Withdraw from ACCEPTED / REJECTED / WITHDRAWN is blocked.

## 🏆 Shortlist, rounds, reject

### Shortlist

- Shortlist only from APPLIED.
- Dept bulk shortlist silently skips others.
  - It returns counts: `{shortlisted,skipped}`.
- Company single shortlist from wrong state → `400`.
- **Shortlist freezes the resume.**
  - `frozenResumeFileId` = student's current active resume at shortlist time.
  - Fallback: the apply-time file.
  - Dept / company / export prefer the frozen resume.

### Reject

- Reject allowed from APPLIED / SHORTLISTED / IN_ROUNDS.
- Reject reason is stored on the event.
- Reject reason is not shown to the student.

### Rounds

- Dept creates rounds: name + optional schedule.
- Results are PASS / FAIL / ABSENT.
- Results are upserted. They are correctable.
- Results only for SHORTLISTED / IN_ROUNDS applications.
- PASS → IN_ROUNDS.
- FAIL → REJECTED.
- ABSENT → event only, no move.
- No round ordering enforcement.
- Attendance confirm is idempotent.
- Attendance confirm notifies dept.

## 🚀 Drives and deadlines

### Lifecycle

```text
DRAFT → PUBLISHED → CLOSED
                  ↘ CANCELLED (reason required)
```

- Publish requires a future deadline.
- CLOSED / CANCELLED drives are not editable.
- Clone makes a fresh DRAFT copy.
  - Clone can carry a possibly-past deadline.

### 🕐 Deadlines

- **Deadlines extend only.**
  - Shrink attempt → `400 DEADLINE_CANNOT_SHRINK`.
- Logged in `drive_change_log`:
  - Deadline changes. Eligibility changes. Status changes.
- Plain-field edits are not logged.
- Deadlines are backend truth.
- Deadlines display in IST, with relative time-left.
- Design note: auto-close at deadline does not run yet.
  - Jobs never start — [ROADMAP.md](./ROADMAP.md).
  - Apply is still blocked by the deadline check.

## 🎉 Offers

### Issue

- Dept issues offers to SHORTLISTED / IN_ROUNDS only.
- Package must be > 0.
- Expiry default: 7 days. Allowed range: 1–60 days.
- Paperwork deadline is optional.
  - It is display-only. Never enforced.
- No college-configurable offer policy exists.
  - Note: `RULES.md` rule 12 is aspirational.

### Extend + revoke

- Extend: ISSUED only, +1–30 days.
- Revoke: ISSUED only.
- Revoke moves the application → REJECTED.

### Accept + decline

- **Accept auto-withdraws** all other live applications.
  - States: APPLIED / SHORTLISTED / IN_ROUNDS / OFFERED.
  - Withdraw reason: "Accepted another offer".
  - Their open offers are declined too.
- Decline → application DECLINED.
- Expired offers stay ISSUED in lists.
  - Jobs don't run, so nothing flips them.
  - Accept/decline are still blocked by the expiry check.
- Design note: no placement lock yet.
  - A student with an ACCEPTED application can still apply to new drives.
  - See [ROADMAP.md](./ROADMAP.md).

### Offer state machine

Only ISSUED is named as an offer status in this doc.
So end states below are labelled by action, not by invented status names.

```mermaid
stateDiagram-v2
    [*] --> ISSUED: dept issues offer
    ISSUED --> ISSUED: extend 1 to 30 days
    ISSUED --> ACCEPTED_BY_STUDENT: student accepts
    ISSUED --> DECLINED_BY_STUDENT: student declines
    ISSUED --> REVOKED: dept revokes, application REJECTED
    ISSUED --> EXPIRED_BUT_STILL_ISSUED: expiry passes, jobs do not run
    EXPIRED_BUT_STILL_ISSUED --> EXPIRED_BUT_STILL_ISSUED: accept and decline blocked
```

## 📥 Imports and temp passwords

Routes: [API.md](./API.md#imports-7).

### Student import flow

- [ ] Dept uploads CSV/XLSX, ≤ 5MB.
- [ ] Parse the file.
- [ ] Map columns: alias-guessed, or manual mapping.
- [ ] Preview: each row is VALID / DUPLICATE / ERROR.
- [ ] Confirm creates only VALID rows.

What confirm creates:

- ACTIVE users.
- Email-verified users.
- A 10-char temp password per student.
- `mustChangePassword` set.
- **7-day temp-password expiry.**
  - After expiry: `403 TEMP_PASSWORD_EXPIRED`.
- Imported academics are marked VERIFIED.
- Credentials CSV is a one-time download.
  - After download: `410`.
  - The download is audit-logged.

### Design note: imported-student lockout

- There is no change-password flow yet.
- Imported students get no consent rows.
- So temp-password gate + terms gate can lock them out of student routes.
- Only forgot-password OTP reset clears the flag.
- OTP mail is console-only today — [ROADMAP.md](./ROADMAP.md).

### Round-results import

- Matches students by roll number, then email.
- Supports corrections: "Will change X to Y".
- Applies through the same result logic as manual entry.

## 🧾 Audit

- Append-only table: `audit_logs`.
- Fields: college, actor, action, target, JSON details.
- Dept sees the latest 100.

| Logged ✅ | Roadmap coverage |
|---|---|
| Bulk shortlist / reject | Drive lifecycle / edits* |
| Company shortlist / reject | Company changes |
| Round results | Masters changes |
| Offer issue / extend / revoke | Consent-text publish |
| Exports | Invites |
| Import confirm | Apply / withdraw |
| Credentials download | Offer accept / decline |
| Prep-resource create / update / deactivate | File downloads |
| — | Profile edits |
| — | AI usage |

- \* Drive changes go to `drive_change_log` only.
- Note: `RULES.md` rule 13 ("every sensitive action") is stronger than the code.
- Wider coverage: [ROADMAP.md](./ROADMAP.md).

## 👥 Who can do what (22 Dec 2026)

- **Company runs its own drives end to end:**
  create, edit, publish, close, cancel, clone, rounds,
  shortlist/reject, round results (manual + import), offers,
  applicants and exports — only for its own drives.
- Another company's drive is `404`, exactly like a missing drive.
- Creating a drive always uses the signed-in company;
  a `company_id` in the body cannot change that.
- Consent still gates company views and actions:
  withdrawn or consent-taken-back students are invisible and
  cannot be shortlisted, scored, offered or exported by company.
- **Admin can do everything dept and company can.**
  - Single-college product: no college picker, no company picker.
  - Admin scope auto-resolves to the one college server-side.
  - Company view shows every company of the college.
  - Audit rows keep the admin as actor.
- Student powers are unchanged; dept/company/admin routes stay 403.
- Invite matrix is unchanged (see ARCHITECTURE.md).

## 🏫 Tenancy and security posture

### Tenancy

- Cross-college access → `404`, never `403`.
- Cross-company access → `404`, never `403`.
- Company scope is by `company_id`.
- File download allowed for:
  - The owner.
  - Own-college dept — any file.
  - A company the student has a non-withdrawn application with.
- Design note: company file access is broader than intended.
  - Any owner file, not just the application resume.
  - See [ROADMAP.md](./ROADMAP.md).

### Security present

- [x] Passwords are bcrypt-hashed.
- [x] OTPs / tokens are stored hash-only.
- [x] Uploads are magic-byte checked (`%PDF`).
- [x] Upload cap: 5MB.
- [x] CORS: single-origin allowlist.

### Security excluded by Deep's order

Student-simple scope. These are deliberate omissions, not oversights:

- [ ] No account lockout.
  - Migration `0002` actively dropped the lockout columns.
- [ ] No OTP attempt blocking.
- [ ] No OTP resend cooldown.
- [ ] No refresh-token reuse kill.
- [ ] No rate limiting.
- [ ] No 2FA.

Also absent:

- [ ] No helmet headers.
- [ ] No CSRF token — `sameSite=lax` + Bearer only.
- [ ] No password strength beyond min-8.

## 🔗 See also

- [API.md](./API.md) — routes that enforce these rules.
- [AI-FEATURES.md](./AI-FEATURES.md) — AI feature rules + limits.
- [ROADMAP.md](./ROADMAP.md) — roadmap behind design notes.
- [../RULES.md](../RULES.md) — original rule list, §7.
