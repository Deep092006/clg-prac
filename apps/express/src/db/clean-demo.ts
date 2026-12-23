// clean demo data: test pollution hatao, sirf saaf demo dataset rakho
// run: npx tsx src/db/clean-demo.ts   (prod DB par chalta hai, Deep approved)
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

// ye accounts, companies aur departments hi demo me rahenge
// Deep lock: Deep naam wala data bilkul touch nahi hota, isliye
// Deep ke saare accounts aur unke applied drives keep set me hain
const keepEmails = [
  "admin@placepath.local",
  "dept@demo.edu",
  "student@demo.edu",
  "hr@technova.demo",
  "fresh@demo.edu",
  "rounds@demo.edu",
  "offer@demo.edu",
  "scratch.student.2212@demo.edu",
  "deepsurati94@gmail.com",
  "deepsurati02@gmail.com",
  "deeptsx09@gmail.com",
  "deepsurati94+student1@gmail.com",
  "deepsurati02+student2@gmail.com",
  "deeptsx09+student3@gmail.com",
];
// 5 companies: 4 campus wali + ScratchLabs (scratch student wahi placed hai)
const keepCompanies = ["TechNova", "FinEdge", "Nimbus Labs", "DataWorks", "ScratchLabs"];
const keepDepartments = ["CSE", "ECE", "ME", "CE"];

async function counts(label: string) {
  const rows = await sql.query(
    `select
      (select count(*) from companies c join colleges col on col.id = c.college_id where col.code = 'DEMO') as companies,
      (select count(*) from drives d join colleges col on col.id = d.college_id where col.code = 'DEMO') as drives,
      (select count(*) from users u join colleges col on col.id = u.college_id where col.code = 'DEMO') as users,
      (select count(*) from departments d join colleges col on col.id = d.college_id where col.code = 'DEMO') as departments,
      (select count(*) from applications a join colleges col on col.id = a.college_id where col.code = 'DEMO') as applications,
      (select count(*) from offers o join applications a on a.id = o.application_id join colleges col on col.id = a.college_id where col.code = 'DEMO') as offers,
      (select count(*) from prep_resources p join colleges col on col.id = p.college_id where col.code = 'DEMO') as prep_resources,
      (select count(*) from notifications n join users u on u.id = n.user_id join colleges col on col.id = u.college_id where col.code = 'DEMO') as notifications`,
  );
  console.log(label, JSON.stringify(rows[0]));
  return rows[0];
}

export async function cleanDemo() {

  await counts("before");

  // companies ko active flag chahiye tha, pehle column pakka karo
  await sql.query(
    `alter table companies add column if not exists is_active boolean not null default true`,
  );

  const collegeRows = await sql.query(
    `select id from colleges where code = 'DEMO'`,
  );
  const collegeId = collegeRows[0].id;

  const deptRows = await sql.query(
    `select id from users where email = 'dept@demo.edu'`,
  );
  const deptId = deptRows[0].id;

  // keep sets: demo accounts, 4 companies, unke published campus drives
  const keepUserRows = await sql.query(
    `select id from users where college_id = $1 and email = any($2)`,
    [collegeId, keepEmails],
  );
  const keepUsers = keepUserRows.map((r) => r.id as string);

  const keepCompanyRows = await sql.query(
    `select id from companies where college_id = $1 and name = any($2)`,
    [collegeId, keepCompanies],
  );
  const keepCompanyIds = keepCompanyRows.map((r) => r.id as string);

  // campus drives + ScratchLabs drive + jin drives par Deep ne apply kiya
  const keepDriveRows = await sql.query(
    `select d.id from drives d
     where d.college_id = $1 and d.company_id = any($2)
       and d.status = 'PUBLISHED'
       and (d.title like '%Campus Drive%'
         or d.title = 'ScratchLabs SDE Drive'
         or d.id in (
           select a.drive_id from applications a
           join users u on u.id = a.student_id
           where u.full_name ilike '%deep%' or u.email ilike '%deep%'))`,
    [collegeId, keepCompanyIds],
  );
  const keepDrives = keepDriveRows.map((r) => r.id as string);

  console.log(
    `keeping ${keepUsers.length} users, ${keepCompanyIds.length} companies, ${keepDrives.length} drives`,
  );

  // admin DEMO college ke bahar hai, isliye keep users 13 (14 - admin)
  // drives 7: 4 campus + ScratchLabs + Deep ke 2 applied Ops drives
  if (keepUsers.length !== keepEmails.length - 1 || keepDrives.length !== 7) {
    throw new Error("keep set incomplete hai, clean roka gaya");
  }

  // delete order FK ke hisaab se hai: pehle bachche, phir parents
  const steps: [string, string, unknown[]][] = [
    // notifications sirf test users ki, keep/Deep walo ki rehti hain
    [
      "notifications test",
      `delete from notifications where user_id <> all($1)
         and user_id in (select id from users where college_id = $2)`,
      [keepUsers, collegeId],
    ],
    [
      "audit test rows",
      `delete from audit_logs where college_id = $1 and (actor_id is null or actor_id <> all($2))`,
      [collegeId, keepUsers],
    ],
    [
      "ats reports",
      `delete from ats_reports where student_id in (select id from users where college_id = $3)
         and (student_id <> all($1) or (drive_id is not null and drive_id <> all($2)))`,
      [keepUsers, keepDrives, collegeId],
    ],
    [
      "mock interviews",
      `delete from mock_interviews where student_id in (select id from users where college_id = $3)
         and (student_id <> all($1) or (drive_id is not null and drive_id <> all($2)))`,
      [keepUsers, keepDrives, collegeId],
    ],
    [
      "study plan tasks",
      `delete from study_plan_tasks where day_id in (
         select d.id from study_plan_days d join study_plans p on p.id = d.plan_id
         where p.student_id <> all($1) or (p.drive_id is not null and p.drive_id <> all($2)))`,
      [keepUsers, keepDrives],
    ],
    [
      "study plan days",
      `delete from study_plan_days where plan_id in (
         select id from study_plans
         where student_id <> all($1) or (drive_id is not null and drive_id <> all($2)))`,
      [keepUsers, keepDrives],
    ],
    [
      "study plans",
      `delete from study_plans where student_id <> all($1) or (drive_id is not null and drive_id <> all($2))`,
      [keepUsers, keepDrives],
    ],
    [
      "prep progress test",
      `delete from prep_progress where student_id <> all($1)
         and student_id in (select id from users where college_id = $2)`,
      [keepUsers, collegeId],
    ],
    [
      "resume sections test",
      `delete from resume_sections where draft_id in (select id from resume_drafts where student_id <> all($1))`,
      [keepUsers],
    ],
    [
      "resume drafts test",
      `delete from resume_drafts where student_id <> all($1)`,
      [keepUsers],
    ],
    // applications jo jayengi unke offers, rounds aur events pehle
    [
      "offers test",
      `delete from offers where application_id in (
         select id from applications where college_id = $1
           and (drive_id <> all($2) or student_id <> all($3)))`,
      [collegeId, keepDrives, keepUsers],
    ],
    [
      "round results test",
      `delete from round_results where application_id in (
         select id from applications where college_id = $1
           and (drive_id <> all($2) or student_id <> all($3)))
         or round_id in (select id from rounds where drive_id <> all($2))`,
      [collegeId, keepDrives, keepUsers],
    ],
    [
      "round attendance test",
      `delete from round_attendance where application_id in (
         select id from applications where college_id = $1
           and (drive_id <> all($2) or student_id <> all($3)))
         or round_id in (select id from rounds where drive_id <> all($2))`,
      [collegeId, keepDrives, keepUsers],
    ],
    [
      "application events test",
      `delete from application_events where application_id in (
         select id from applications where college_id = $1
           and (drive_id <> all($2) or student_id <> all($3)))`,
      [collegeId, keepDrives, keepUsers],
    ],
    [
      "applications test",
      `delete from applications where college_id = $1
         and (drive_id <> all($2) or student_id <> all($3))`,
      [collegeId, keepDrives, keepUsers],
    ],
    // import jobs nahi chhute: 3 imported Deep students ka record hai wahan
    [
      "rounds test",
      `delete from rounds where drive_id in (select id from drives where college_id = $1) and drive_id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "drive joins test",
      `delete from drive_departments where drive_id in (select id from drives where college_id = $1) and drive_id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "drive batches test",
      `delete from drive_batches where drive_id in (select id from drives where college_id = $1) and drive_id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "drive skills test",
      `delete from drive_skills where drive_id in (select id from drives where college_id = $1) and drive_id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "drive change log test",
      `delete from drive_change_log where drive_id in (select id from drives where college_id = $1) and drive_id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "consents deleted drives",
      `delete from consents where college_id = $1 and drive_id is not null and drive_id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "drives test",
      `delete from drives where college_id = $1 and id <> all($2)`,
      [collegeId, keepDrives],
    ],
    [
      "invitations test",
      `delete from invitations where college_id = $1 and email <> all($2)`,
      [collegeId, keepEmails],
    ],
    // keep rows ke creator ko dept par le aao taaki test users delete ho sakein
    [
      "companies creator fix",
      `update companies set created_by = $1 where college_id = $2 and created_by <> all($3)`,
      [deptId, collegeId, keepUsers],
    ],
    [
      "drives creator fix",
      `update drives set created_by = $1 where college_id = $2 and created_by <> all($3)`,
      [deptId, collegeId, keepUsers],
    ],
    [
      "prep creator fix",
      `update prep_resources set created_by = $1 where college_id = $2 and created_by is not null and created_by <> all($3)`,
      [deptId, collegeId, keepUsers],
    ],
    [
      "prep company fix",
      `update prep_resources set company_id = null where college_id = $1 and company_id is not null and company_id <> all($2)`,
      [collegeId, keepCompanyIds],
    ],
    [
      "consent texts publisher fix",
      `update consent_texts set published_by = $1 where college_id = $2 and published_by <> all($3)`,
      [deptId, collegeId, keepUsers],
    ],
    [
      "events actor fix",
      `update application_events set actor_id = $1 where actor_id is not null and actor_id <> all($2)`,
      [deptId, keepUsers],
    ],
    [
      "round results marker fix",
      `update round_results set marked_by = $1 where marked_by is not null and marked_by <> all($2)`,
      [deptId, keepUsers],
    ],
    [
      "verifications reviewer fix",
      `update profile_field_verifications set reviewed_by = null where reviewed_by is not null and reviewed_by <> all($1)`,
      [keepUsers],
    ],
    // test students ka saara personal data
    [
      "consents test",
      `delete from consents where college_id = $1 and user_id <> all($2)`,
      [collegeId, keepUsers],
    ],
    [
      "resumes test",
      `delete from resumes where student_id <> all($1)
         and student_id in (select id from users where college_id = $2)`,
      [keepUsers, collegeId],
    ],
    [
      "files test",
      `delete from files where college_id = $1 and owner_id <> all($2)`,
      [collegeId, keepUsers],
    ],
    [
      "verifications test",
      `delete from profile_field_verifications where college_id = $1 and student_id <> all($2)`,
      [collegeId, keepUsers],
    ],
    [
      "student skills test",
      `delete from student_skills where college_id = $1 and student_id <> all($2)`,
      [collegeId, keepUsers],
    ],
    [
      "profiles test",
      `delete from student_profiles where college_id = $1 and user_id <> all($2)`,
      [collegeId, keepUsers],
    ],
    [
      "otp test",
      `delete from otp_codes where user_id <> all($1) and user_id in (select id from users where college_id = $2)`,
      [keepUsers, collegeId],
    ],
    [
      "refresh test",
      `delete from refresh_tokens where user_id <> all($1) and user_id in (select id from users where college_id = $2)`,
      [keepUsers, collegeId],
    ],
    // masters: test departments jayenge, asli chaar active rahenge
    [
      "drive departments test masters",
      `delete from drive_departments where department_id in (
         select id from departments where college_id = $1 and code <> all($2))`,
      [collegeId, keepDepartments],
    ],
    [
      "departments test",
      `delete from departments where college_id = $1 and code <> all($2)`,
      [collegeId, keepDepartments],
    ],
    [
      "users test",
      `delete from users where college_id = $1 and id <> all($2)`,
      [collegeId, keepUsers],
    ],
    [
      "companies test",
      `delete from companies where college_id = $1 and id <> all($2)`,
      [collegeId, keepCompanyIds],
    ],
    // terms ke 21 purane test versions, current wala rakho
    [
      "consents old terms",
      `delete from consents where user_id <> all($2) and consent_text_id in (
         select id from consent_texts where college_id = $1 and not is_current)`,
      [collegeId, keepUsers],
    ],
    [
      "consent texts old",
      `delete from consent_texts t where t.college_id = $1 and not t.is_current
         and not exists (select 1 from consents c where c.consent_text_id = t.id)`,
      [collegeId],
    ],
    [
      "prep test resource",
      `delete from prep_resources where college_id = $1 and title ilike 'test %'`,
      [collegeId],
    ],
    // khaali test colleges ke masters pehle, phir college
    [
      "empty test college masters",
      `delete from departments where college_id in (
         select c.id from colleges c where c.code like 'OT%'
           and not exists (select 1 from users u where u.college_id = c.id))`,
      [],
    ],
    [
      "empty test college batches",
      `delete from batches where college_id in (
         select c.id from colleges c where c.code like 'OT%'
           and not exists (select 1 from users u where u.college_id = c.id))`,
      [],
    ],
    [
      "empty test college skills",
      `delete from skills where college_id in (
         select c.id from colleges c where c.code like 'OT%'
           and not exists (select 1 from users u where u.college_id = c.id))`,
      [],
    ],
    [
      "empty test college consents",
      `delete from consent_texts where college_id in (
         select c.id from colleges c where c.code like 'OT%'
           and not exists (select 1 from users u where u.college_id = c.id))`,
      [],
    ],
    [
      "empty test colleges",
      `delete from colleges c where c.code like 'OT%'
         and not exists (select 1 from users u where u.college_id = c.id)
         and not exists (select 1 from companies co where co.college_id = c.id)
         and not exists (select 1 from drives d where d.college_id = c.id)`,
      [],
    ],
  ];

  for (const [label, query, params] of steps) {
    await sql.query(query, params);
    console.log("done:", label);
  }

  // masters aur companies sab active
  await sql.query(
    `update departments set is_active = true where college_id = $1`,
    [collegeId],
  );
  await sql.query(`update batches set is_active = true where college_id = $1`, [
    collegeId,
  ]);
  await sql.query(`update skills set is_active = true where college_id = $1`, [
    collegeId,
  ]);
  await sql.query(
    `update companies set is_active = true where college_id = $1`,
    [collegeId],
  );
  await sql.query(
    `update prep_resources set is_active = true where college_id = $1`,
    [collegeId],
  );

  // demo student CSE me hai, drives CSE/ECE ke liye hain isliye eligible
  await sql.query(
    `update student_profiles set department_id = (
       select id from departments where college_id = $1 and code = 'CSE')
     where user_id = (select id from users where email = 'student@demo.edu')`,
    [collegeId],
  );

  // drive titles alag-alag, deadlines aage taaki demo expire na ho
  await sql.query(
    `update drives d set title = c.name || ' Campus Drive',
       apply_deadline = now() + case c.name
         when 'FinEdge' then interval '15 days'
         when 'Nimbus Labs' then interval '17 days'
         when 'TechNova' then interval '19 days'
         else interval '21 days' end
     from companies c
     where c.id = d.company_id and d.id = any($1)
       and d.title like '%Campus Drive%'`,
    [keepDrives],
  );

  // pending offer aur rounds bhi future me rakho, sirf campus drives par
  // (Deep ke applied Ops drives bilkul nahi badalte)
  await sql.query(
    `update offers set expires_at = greatest(expires_at, now() + interval '14 days')
     where status = 'ISSUED' and drive_id in (
       select id from drives where id = any($1) and title like '%Campus Drive%')`,
    [keepDrives],
  );
  await sql.query(
    `update rounds set scheduled_at = now() + interval '4 days'
     where drive_id in (
       select id from drives where id = any($1) and title like '%Campus Drive%')
       and (scheduled_at is null or scheduled_at < now())`,
    [keepDrives],
  );

  // keep users ke paas current terms/privacy consent pakka karo
  await sql.query(
    `insert into consents (id, college_id, user_id, consent_text_id, type, status)
     select gen_random_uuid(), $1, u.id, t.id, t.type, 'GIVEN'
     from users u cross join consent_texts t
     where u.id = any($2) and t.college_id = $1 and t.is_current
       and t.type in ('TERMS', 'PRIVACY')
       and not exists (
         select 1 from consents c
         where c.user_id = u.id and c.consent_text_id = t.id and c.status = 'GIVEN')`,
    [collegeId, keepUsers],
  );

  await counts("after");
  console.log("Demo clean done");
}

// run directly: npx tsx src/db/clean-demo.ts
if (process.argv[1] && process.argv[1].endsWith("clean-demo.ts")) {
  cleanDemo().then(() => process.exit(0));
}
