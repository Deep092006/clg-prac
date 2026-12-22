"use client";

import { useState } from "react";
import Link from "next/link";
import { post, apiError } from "@/lib/api";
import { Label, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

// super admin: invites people, and can do everything dept and company can.
// single-college product, so no college picker anywhere.
export default function AdminPage() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [collegeCode, setCollegeCode] = useState("");
  const [busy, setBusy] = useState(false);

  const [companyEmail, setCompanyEmail] = useState("");
  const [companyCollegeCode, setCompanyCollegeCode] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [companyBusy, setCompanyBusy] = useState(false);

  async function inviteDept() {
    if (!email || !collegeCode) return toast("Email and college code are required", "error");
    setBusy(true);
    try {
      await post("/auth/invitations", {
        email,
        role: "COLLEGE_DEPARTMENT",
        college_code: collegeCode,
      });
      setEmail("");
      toast("Department invite sent");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function inviteCompany() {
    if (!companyEmail || !companyCollegeCode || !companyId) {
      return toast("Email, college code and company ID are required", "error");
    }
    setCompanyBusy(true);
    try {
      await post("/auth/invitations", {
        email: companyEmail,
        role: "COMPANY",
        college_code: companyCollegeCode,
        company_id: companyId,
      });
      setCompanyEmail("");
      toast("Company invite sent");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setCompanyBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Super Admin"
        subtitle="Invite people, or step into the department and company views"
      />
      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold">Department view</h2>
          <p className="mt-1 text-sm text-muted">
            Everything the placement cell can do: drives, companies, masters,
            imports, offers, audit logs.
          </p>
          <Link href="/dept" className="btn btn-primary mt-4 inline-flex">
            Open department dashboard
          </Link>
        </div>
        <div className="card">
          <h2 className="text-lg font-bold">Company view</h2>
          <p className="mt-1 text-sm text-muted">
            Every company of the college: create drives, run rounds, shortlist
            and issue offers.
          </p>
          <Link href="/company" className="btn btn-primary mt-4 inline-flex">
            Open company dashboard
          </Link>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold">Invite department</h2>
          <p className="mt-1 text-sm text-muted">
            The placement cell. They run drives, companies and offers.
          </p>
          <div className="mt-4 space-y-3">
            <div>
              <Label>Department email</Label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tpo@college.edu" />
            </div>
            <div>
              <Label>College code</Label>
              <input className="input" value={collegeCode} onChange={(e) => setCollegeCode(e.target.value)} placeholder="DEMO" />
            </div>
            <button className="btn btn-primary w-full" onClick={inviteDept} disabled={busy}>
              Send invite
            </button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold">Invite company user</h2>
          <p className="mt-1 text-sm text-muted">
            HR for one company. Company ID comes from the department&apos;s
            Companies page. They run their own drives end to end.
          </p>
          <div className="mt-4 space-y-3">
            <div>
              <Label>Company email</Label>
              <input className="input" type="email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} placeholder="hr@company.com" />
            </div>
            <div>
              <Label>College code</Label>
              <input className="input" value={companyCollegeCode} onChange={(e) => setCompanyCollegeCode(e.target.value)} placeholder="DEMO" />
            </div>
            <div>
              <Label>Company ID</Label>
              <input className="input" value={companyId} onChange={(e) => setCompanyId(e.target.value)} placeholder="Company UUID" />
            </div>
            <button className="btn btn-primary w-full" onClick={inviteCompany} disabled={companyBusy}>
              Send invite
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
