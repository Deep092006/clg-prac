"use client";

import { useState } from "react";
import { post, apiError } from "@/lib/api";
import { Label, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function AdminPage() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [collegeCode, setCollegeCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function inviteDept() {
    if (!email || !collegeCode) return toast("Email and college code are required", "error");
    setBusy(true);
    try {
      await post("/auth/invite", {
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

  return (
    <div>
      <PageHeader title="Super Admin" subtitle="Invite college departments to PlacePath" />
      <div className="card max-w-md">
        <h2 className="text-lg font-bold">Invite department</h2>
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
    </div>
  );
}
