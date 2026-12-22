"use client";

// super admin, design from figma admin hi-fi 94:2409 / 94:2525
// invites people, and can do everything dept and company can.
// single-college product, so no college picker anywhere.
import { useState } from "react";
import Link from "next/link";
import { post, apiError } from "@/lib/api";
import { useToast } from "@/components/toast";
import {
  Chip,
  PageTitle,
  SectionTitle,
  StatCard,
  cardStyle,
  claySmallShadow,
  fredoka,
  ink,
  inputStyle,
  labelStyle,
  lavender,
  muted,
  primaryBtn,
  softBtn,
} from "@/components/admin-clay";
import { Building2, Check, ShieldCheck, X } from "lucide-react";
import { DevInviteCard } from "@/components/dev-invite-card";

interface InviteResult { invite_id: string; dev_invite_link?: string }

export default function AdminPage() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const [companyEmail, setCompanyEmail] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [companyBusy, setCompanyBusy] = useState(false);
  // demo mode: invite link shown here until dismissed (email not live)
  const [deptLink, setDeptLink] = useState<{ link: string; email: string } | null>(null);
  const [companyLink, setCompanyLink] = useState<{ link: string; email: string } | null>(null);

  async function inviteDept() {
    if (!email) return toast("Email is required", "error");
    setBusy(true);
    try {
      const res = await post<InviteResult>("/auth/invitations", {
        email,
        role: "COLLEGE_DEPARTMENT",
      });
      if (res.dev_invite_link) setDeptLink({ link: res.dev_invite_link, email });
      setEmail("");
      toast(
        res.dev_invite_link
          ? "Invite created — copy the link below and share it"
          : "Department invite sent — they set a password from the email link",
      );
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function inviteCompany() {
    if (!companyEmail || !companyId) {
      return toast("Email and company ID are required", "error");
    }
    setCompanyBusy(true);
    try {
      const res = await post<InviteResult>("/auth/invitations", {
        email: companyEmail,
        role: "COMPANY",
        company_id: companyId,
      });
      if (res.dev_invite_link) setCompanyLink({ link: res.dev_invite_link, email: companyEmail });
      setCompanyEmail("");
      toast(
        res.dev_invite_link
          ? "Invite created — copy the link below and share it"
          : "Company invite sent — they set a password from the email link",
      );
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setCompanyBusy(false);
    }
  }

  return (
    <div>
      <PageTitle
        title="Super Admin"
        subtitle="Invite college departments to PlacePath — and step into the department and company views."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          value="1 college"
          label="College workspace"
          sub="Single college, no picker needed"
        />
        <StatCard
          value="7 days"
          label="Invite expiry"
          sub="Resend any time before it lapses"
          tint="#FFF6DE"
        />
        <StatCard
          value="Dept role only"
          label="Invites can't create students"
          sub="Students arrive via dept imports"
          tint="#E4FAF0"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div style={cardStyle}>
          <SectionTitle>Invite department</SectionTitle>
          <p style={{ fontSize: 14, color: muted, marginTop: -8, marginBottom: 18 }}>
            The department then imports its students and runs its own drives.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={labelStyle} htmlFor="dept-email">Department email</label>
              <input
                id="dept-email"
                style={inputStyle}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dept@example.edu"
              />
              <p style={{ fontSize: 13, color: muted, marginTop: 7 }}>
                Use an official mailbox the next coordinator can also open.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Chip>Role: College Department</Chip>
              <Chip tint="#FFF6DE" color="#6B4E00">Expires in 7 days</Chip>
            </div>
            <button
              type="button"
              style={{ ...primaryBtn, width: "100%", opacity: busy ? 0.65 : 1 }}
              onClick={inviteDept}
              disabled={busy}
            >
              {busy ? "Sending…" : "Send invite"}
            </button>
            {deptLink && (
              <DevInviteCard link={deptLink.link} email={deptLink.email} onDismiss={() => setDeptLink(null)} />
            )}
            <p style={{ fontSize: 13, color: muted }}>
              Sending is logged in Audit. If the email bounces, the invite shows
              “Bounced” — never silent success.
            </p>
          </div>
        </div>

        <div style={cardStyle}>
          <SectionTitle>Invite company user</SectionTitle>
          <p style={{ fontSize: 14, color: muted, marginTop: -8, marginBottom: 18 }}>
            HR for one company. Company ID comes from the department&apos;s Companies
            page. They run their own drives end to end.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={labelStyle} htmlFor="company-email">Company email</label>
              <input
                id="company-email"
                style={inputStyle}
                type="email"
                value={companyEmail}
                onChange={(e) => setCompanyEmail(e.target.value)}
                placeholder="hr@company.com"
              />
            </div>
            <div>
              <label style={labelStyle} htmlFor="company-id">Company ID</label>
              <input
                id="company-id"
                style={inputStyle}
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                placeholder="Company UUID"
              />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Chip>Role: Company</Chip>
              <Chip tint="#FFF6DE" color="#6B4E00">Expires in 7 days</Chip>
            </div>
            <button
              type="button"
              style={{ ...primaryBtn, width: "100%", opacity: companyBusy ? 0.65 : 1 }}
              onClick={inviteCompany}
              disabled={companyBusy}
            >
              {companyBusy ? "Sending…" : "Send invite"}
            </button>
            {companyLink && (
              <DevInviteCard link={companyLink.link} email={companyLink.email} onDismiss={() => setCompanyLink(null)} />
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div style={cardStyle}>
          <SectionTitle>Department view</SectionTitle>
          <p style={{ fontSize: 14.5, color: muted, marginTop: -8 }}>
            Everything the placement cell can do: drives, companies, masters, imports,
            offers, audit logs.
          </p>
          <Link href="/dept" style={{ ...primaryBtn, marginTop: 20 }}>
            <ShieldCheck size={18} /> Open department dashboard
          </Link>
        </div>
        <div style={cardStyle}>
          <SectionTitle>Company view</SectionTitle>
          <p style={{ fontSize: 14.5, color: muted, marginTop: -8 }}>
            Every company of the college: create drives, run rounds, shortlist and issue
            offers.
          </p>
          <Link href="/company" style={{ ...primaryBtn, marginTop: 20 }}>
            <Building2 size={18} /> Open company dashboard
          </Link>
        </div>
      </div>

      <div style={{ ...cardStyle, marginTop: 20 }}>
        <SectionTitle>What a department can — and cannot — do</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <div
            style={{
              display: "flex",
              gap: 14,
              background: "#E4FAF0",
              borderRadius: 24,
              padding: "18px 20px",
            }}
          >
            <span
              aria-hidden
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 40,
                height: 40,
                flexShrink: 0,
                borderRadius: "50%",
                background: "#FFFFFF",
                boxShadow: claySmallShadow,
                color: "#14532D",
              }}
            >
              <Check size={19} strokeWidth={3} />
            </span>
            <div>
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, color: ink }}>
                Can
              </p>
              <p style={{ fontSize: 14, color: muted, marginTop: 4 }}>
                Import students, publish drives, release shortlists &amp; offers for its
                own college.
              </p>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 14,
              background: "#FFE9E1",
              borderRadius: 24,
              padding: "18px 20px",
            }}
          >
            <span
              aria-hidden
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 40,
                height: 40,
                flexShrink: 0,
                borderRadius: "50%",
                background: "#FFFFFF",
                boxShadow: claySmallShadow,
                color: "#9A3F0E",
              }}
            >
              <X size={19} strokeWidth={3} />
            </span>
            <div>
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 17, color: ink }}>
                Cannot
              </p>
              <p style={{ fontSize: 14, color: muted, marginTop: 4 }}>
                See another college&apos;s students, edit audit history, or invite other
                departments.
              </p>
            </div>
          </div>
        </div>
        <p style={{ fontSize: 13.5, color: muted, marginTop: 16 }}>
          Pending invites can be revoked before they are accepted. Accepted departments
          are managed in their own workspace. Every send is written to{" "}
          <Link href="/dept/audit" style={{ ...softBtn, minHeight: 36, padding: "0 14px", fontSize: 13.5 }}>
            Audit logs
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
