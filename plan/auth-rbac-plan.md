# Auth + RBAC — Implementation Plan

Status: IMPLEMENTED 19 Dec 2026 — 30/30 tests pass, curl proof done.
Deep confirmed with: no advanced extras, SUPER_ADMIN role added.

## 1. Goal

Students sign up and verify email with OTP. Department and company users
join by invite only. Every protected route checks: who are you (JWT),
are you still active (DB check), and is your role allowed (RBAC).

Roles (4):
- SUPER_ADMIN — exactly one in the whole system (the platform owner).
  Invites COLLEGE_DEPARTMENT and COMPANY users.
- COLLEGE_DEPARTMENT — runs one college's placements. Invites COMPANY users only.
- COMPANY — invited by super admin or department.
- STUDENT — public signup with OTP.

Nobody can create a SUPER_ADMIN through the API. The one super admin
comes from the seed.

## 2. Decisions (locked in this plan)

| Decision | Choice | Why |
|---|---|---|
| Tokens | JWT access (15 min) + refresh (7 days, rotating) | Short access limits damage; rotation keeps sessions fresh |
| Refresh transport | httpOnly cookie | JS cannot read it, so XSS cannot steal it |
| Access transport | `Authorization: Bearer` header | Simple for API clients |
| Password hashing | bcrypt, cost 10 | Standard, slow enough |
| OTP | 6 digits, sha256 hash in DB, 10 min expiry | Plain code never stored |
| Signup role | public signup = STUDENT only; `role` in body → 403 | Dept/company are invite-only |
| Duplicate email | verified → 409 "already registered"; unverified → resend OTP | Simple and honest for a college app |
| Signin errors | one generic 401 "Invalid email or password" | Do not reveal which field was wrong |
| Protect | DB-backed: user loaded from DB every request | Disabled users lose access immediately |
| Validation | Zod schemas in `packages/shared`, types via `z.infer` | One schema for API + frontend forms |

Deliberately NOT included (Deep: no advanced extras for now):
login lockout, OTP attempt blocking, resend cooldown, refresh reuse
family-kill, rate limiting. Wrong OTP or password just returns an error.
These can be added later if needed.

## 3. New DB tables

### refresh_tokens
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| user_id | uuid FK → users | |
| token_hash | varchar(200) | sha256 of the refresh token, never plain |
| expires_at | timestamptz | 7 days |
| revoked_at | timestamptz | null while alive |
| created_at | timestamptz | |

### invitations
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | uuidv7 |
| college_id | uuid FK → colleges | |
| email | varchar(200) | invited email |
| role | user_role enum | COLLEGE_DEPARTMENT or COMPANY |
| token_hash | varchar(200) | sha256 of invite token |
| status | varchar(20) | PENDING / ACCEPTED / EXPIRED / REVOKED |
| expires_at | timestamptz | 7 days |
| invited_by | uuid FK → users | |
| created_at | timestamptz | |

Existing tables used: `colleges`, `users`, `otp_codes`, `departments`.
College for signup: v2 starts with one college (seeded); signup takes `college_code`
and resolves it. Multi-college signup UI comes later.

Schema changes in this step (one migration):
- `user_role` enum: add `SUPER_ADMIN`
- `users.college_id`: nullable (super admin is platform-level, no college;
  every other role must have a college — enforced in code)
- drop `users.failed_login_count`, `users.locked_until`, `otp_codes.attempts`
  (lockout/attempt blocking is out, so the columns go too)

## 4. File map — which file lives where

```
packages/shared/
  package.json                  @placepath/shared
  src/
    auth.ts                     zod schemas + z.infer types for auth
    index.ts                    re-exports

apps/express/src/
  app.ts                        express app: json, cookies, routes, error handler
  server.ts                     listen only (stays tiny)
  db/schema/
    auth.ts                     + refresh_tokens, invitations (add to this file)
  middleware/
    error.ts                    AppError, asyncHandler, errorHandler
    validate.ts                 validate(schema) -> 400 with field errors
    auth.ts                     protect, requireRole, passwordChangeGate
  lib/
    jwt.ts                      signAccess, signRefresh, verifyAccess, hashToken
    otp.ts                      makeOtp, hashOtp, checkOtp (timing-safe)
    mailer.ts                   sendOtpEmail (dev: print to terminal; real mailer later)
  features/auth/
    authRoutes.ts               routes + validate() + rate limit
    authController.ts           signup, verifyOtp, resendOtp, signin,
                                refresh, signout, forgotPassword,
                                resetPassword, me, invite, acceptInvite
  auth.test.ts                  vitest + supertest test cases
```

Rules: routes only wire middleware + controller. Controllers hold the logic,
inline checks, our comment style. Helpers in `lib/` do one job each.

## 5. Zod schemas (packages/shared/src/auth.ts)

```ts
export const signupSchema = z.object({
  college_code: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  full_name: z.string().min(1),
  role: z.string().optional(), // present -> 403 ROLE_NOT_ALLOWED
});
export type SignupInput = z.infer<typeof signupSchema>;

export const verifyOtpSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});

export const signinSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  password: z.string().min(8),
});

export const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["COLLEGE_DEPARTMENT", "COMPANY"]),
  college_code: z.string().optional(), // super admin picks the college; dept uses own college
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
  full_name: z.string().min(1),
});
```

## 6. API design

Base: `/api/v1`. Success: `{ data: ... }`. Error: `{ error: { code, message } }`.

| Method | Path | Who | Body | Success | Main errors |
|---|---|---|---|---|---|
| POST | /auth/signup | public | signupSchema | 201 `{ user_id, status: PENDING_VERIFICATION }` | 400 validation · 403 ROLE_NOT_ALLOWED · 404 COLLEGE_NOT_FOUND · 409 EMAIL_EXISTS |
| POST | /auth/verify-otp | public | verifyOtpSchema | 200 `{ access_token, user }` + refresh cookie | 400 INVALID_OTP · 400 OTP_EXPIRED |
| POST | /auth/resend-otp | public | `{ email }` | 200 `{ sent: true }` (new code, old code stops working) | — |
| POST | /auth/signin | public | signinSchema | 200 `{ access_token, user }` + refresh cookie | 401 INVALID_CREDENTIALS · 403 EMAIL_NOT_VERIFIED |
| POST | /auth/refresh | cookie | — | 200 `{ access_token }` + new refresh cookie | 401 INVALID_REFRESH |
| POST | /auth/signout | cookie | — | 200 `{ signed_out: true }` | — |
| POST | /auth/forgot-password | public | forgotPasswordSchema | 200 `{ sent: true }` (always, even if email unknown) | — |
| POST | /auth/reset-password | public | resetPasswordSchema | 200 `{ reset: true }` (all refresh tokens revoked) | 400 INVALID_OTP · 400 OTP_EXPIRED |
| GET | /auth/me | any role | — | 200 `{ user }` | 401 UNAUTHORIZED |
| POST | /auth/invitations | SUPER_ADMIN or COLLEGE_DEPARTMENT | inviteSchema | 201 `{ invite_id }` (token emailed; dev prints link) | 403 FORBIDDEN (dept inviting dept) · 409 EMAIL_EXISTS |
| POST | /auth/accept-invite | public | acceptInviteSchema | 200 `{ access_token, user }` + refresh cookie | 400 INVALID_INVITE · 400 INVITE_EXPIRED |

JWT claims: `{ sub: user_id, role, college_id }`. Access secret and refresh
secret are different env vars. Refresh cookie: `refresh_token`, httpOnly,
sameSite=lax, secure in production, path=/api/v1/auth.

## 7. RBAC design

- `protect`: reads Bearer token → verifies JWT → loads user from DB →
  user missing or DISABLED → 401. Sets `req.user = { sub, role, college_id }`.
- `requireRole("COLLEGE_DEPARTMENT")`: role not in list → 403 FORBIDDEN.
- `passwordChangeGate`: `must_change_password = true` → only change-password
  and signout allowed; everything else → 403 PASSWORD_CHANGE_REQUIRED.
- Tenancy: controllers always filter by `req.user.college_id`.
  Another college's row → 404. SUPER_ADMIN has no college and is not
  tenant-scoped (platform routes only, for now just invitations).

Invite permission matrix:

| Inviter | Can invite COLLEGE_DEPARTMENT | Can invite COMPANY |
|---|---|---|
| SUPER_ADMIN | yes | yes |
| COLLEGE_DEPARTMENT | no (403) | yes |
| COMPANY / STUDENT | no | no |

## 8. Flows

**Signup → verify:** signup creates user (PENDING_VERIFICATION) + OTP row
(hashed, 10 min) → OTP sent → verify-otp checks hash, attempts, expiry →
user becomes ACTIVE, `email_verified_at` set → access + refresh issued.

**Signin:** find user by email → bcrypt compare → wrong: 401 generic →
unverified: 403 → ok: issue tokens.

**Refresh:** read cookie → hash → find token row → missing, revoked, or
expired: 401 → else rotate: revoke old row, insert new row, set new cookie.

**Invite:** super admin or dept creates invitation (token hashed, 7 days).
Dept inviting a department → 403. Super admin picks the college with
`college_code`; dept invites into their own college. Link sent →
accept-invite sets password + name → user created ACTIVE with invited role
(email already proven by the link) → tokens issued.

**Reset:** forgot-password always answers 200 (no email enumeration) →
OTP purpose PASSWORD_RESET → reset sets new hash, revokes all refresh tokens.

## 9. Test cases (auth.test.ts)

Signup:
1. valid signup → 201, user PENDING_VERIFICATION, OTP row exists (hashed)
2. signup with `role: "COMPANY"` → 403 ROLE_NOT_ALLOWED
3. signup with bad college_code → 404
4. signup same verified email → 409
5. signup same unverified email → 201, new OTP issued
6. weak password → 400 validation

Verify OTP:
7. correct OTP → 200, user ACTIVE, access token works on /auth/me
8. wrong OTP → 400 INVALID_OTP
9. expired OTP → 400 OTP_EXPIRED
10. resend → 200, old code stops working, new code works

Signin:
11. correct password → 200 + refresh cookie set
12. wrong password → 401 generic message
13. unverified user signin → 403 EMAIL_NOT_VERIFIED
14. unknown email → 401 (same message as wrong password)

Refresh / signout:
15. refresh with cookie → new access token + rotated cookie
16. old refresh cookie after rotation → 401
17. signout → refresh after signout → 401
18. refresh with no cookie → 401

RBAC:
19. /auth/me without token → 401
20. /auth/me with garbage token → 401
21. student token on POST /auth/invitations → 403
22. disabled user's token on /auth/me → 401
23. must_change_password user: /auth/me allowed, other protected routes → 403

Super admin + invites:
24. super admin invites COLLEGE_DEPARTMENT → 201
25. super admin invites COMPANY → 201
26. dept invites COMPANY → 201
27. dept invites COLLEGE_DEPARTMENT → 403
28. company token on POST /auth/invitations → 403
29. invite with role SUPER_ADMIN → 400 validation (schema does not allow it)
30. signup can never create SUPER_ADMIN (role field → 403, covered in test 2)
31. accept invite → ACTIVE user with invited role, can signin
32. accept same invite twice → 400
33. expired invite → 400
34. invite an already-registered email → 409

Reset:
35. forgot-password unknown email → 200 (no enumeration)
36. reset with correct OTP → signin with new password works, old refresh tokens dead
37. reset with wrong OTP → 400

## 10. Implementation steps (after confirmation)

1. Install packages: `jsonwebtoken`, `bcryptjs`, `zod`, `cookie-parser`
   (+ types). Create `packages/shared`.
2. Schema: add `refresh_tokens` + `invitations`; add `SUPER_ADMIN` to the
   role enum; make `users.college_id` nullable; drop lockout/attempt
   columns. Generate migration, apply.
3. Seed: one demo college + the one SUPER_ADMIN user + one dept user
   (so every invite path can be tested).
4. `lib/jwt.ts`, `lib/otp.ts`, `lib/mailer.ts` (dev terminal print).
5. Middleware: error, validate, auth (protect/requireRole/gate).
6. Shared zod schemas.
7. Auth controller + routes; wire into `app.ts`; `server.ts` stays tiny.
8. Tests: write `auth.test.ts` covering section 9; run; fix.
9. Curl proof: signup → OTP from terminal → verify → me → refresh → signout.
10. Update RULES.md (auth section), commit, push.

## 11. Env vars

```
DATABASE_URL=...
ACCESS_SECRET=...        (long random)
REFRESH_SECRET=...       (different long random)
PORT=4000
```

## 12. Out of scope (next plans)

- Terms/privacy consent gate (consents tables)
- Real email sending via Resend outbox (dev prints OTP for now)
- Student profile, drives, everything else
