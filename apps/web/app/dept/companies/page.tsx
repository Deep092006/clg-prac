"use client";

// companies: figma 05 Hi-fi — Admin, desktop 94:3067 / mobile 94:3218
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { get, post, patch, apiError } from "@/lib/api";
import { DeptDrive } from "@/lib/types";
import { Loading } from "@/components/ui";
import { CompanyTile } from "@/components/vibe";
import { useToast } from "@/components/toast";
import { DevInviteCard } from "@/components/dev-invite-card";
import {
  Chip,
  ErrorCard,
  PageTitle,
  SectionTitle,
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

interface Company {
  id: string;
  name: string;
  sector: string | null;
  website: string | null;
  is_active: boolean;
}

export default function CompaniesPage() {
  const toast = useToast();
  const [companies, setCompanies] = useState<Company[] | null>(null);
  const [drives, setDrives] = useState<DeptDrive[]>([]);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [sector, setSector] = useState("");
  const [website, setWebsite] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteCompany, setInviteCompany] = useState("");
  const [confirmToggle, setConfirmToggle] = useState<Company | null>(null);
  const [busy, setBusy] = useState(false);
  const [inviteLink, setInviteLink] = useState<{ link: string; email: string } | null>(null);

  function load() {
    setFailed(false);
    get<Company[]>("/dept/companies")
      .then(setCompanies)
      .catch(() => setFailed(true));
    // live drives per company, for the table column
    get<DeptDrive[]>("/dept/drives").then(setDrives).catch(() => {});
  }

  useEffect(load, []);

  async function addCompany() {
    if (!name.trim()) return toast("Company name is required", "error");
    setBusy(true);
    try {
      await post("/dept/companies", {
        name,
        sector: sector || undefined,
        website: website || undefined,
      });
      setName("");
      setSector("");
      setWebsite("");
      toast("Company added");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(c: Company) {
    setBusy(true);
    try {
      await patch(`/dept/companies/${c.id}`, { is_active: !c.is_active });
      toast(c.is_active ? `${c.name} deactivated` : `${c.name} activated`);
      setConfirmToggle(null);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function invite() {
    if (!inviteEmail || !inviteCompany)
      return toast("Pick a company and enter an email", "error");
    setBusy(true);
    try {
      const res = await post<{ dev_invite_link?: string }>("/auth/invitations", {
        email: inviteEmail,
        role: "COMPANY",
        company_id: inviteCompany,
      });
      if (res.dev_invite_link) setInviteLink({ link: res.dev_invite_link, email: inviteEmail });
      setInviteEmail("");
      toast(
        res.dev_invite_link
          ? "Invite created — copy the link below and share it"
          : "Invite sent — they set a password from the email link",
      );
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (failed && !companies)
    return (
      <ErrorCard
        message="Could not load companies — check your connection. This is not an empty list."
        onRetry={load}
      />
    );
  if (!companies) return <Loading />;

  const active = companies.filter((c) => c.is_active).length;
  const visible = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      (c.sector ?? "").toLowerCase().includes(query.toLowerCase()),
  );

  // "1 · SDE, closes Sat 26 Dec" style line from real drives
  function liveLine(c: Company) {
    const live = drives
      .filter((d) => d.company.id === c.id && d.status === "PUBLISHED")
      .sort((a, b) => +new Date(a.apply_deadline) - +new Date(b.apply_deadline));
    if (live.length === 0) return "0";
    const next = live[0];
    const when = new Date(next.apply_deadline).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    });
    return `${live.length} · ${next.role_title}, closes ${when}`;
  }

  return (
    <div style={{ color: ink, paddingBottom: 24 }}>
      <PageTitle
        title="Companies"
        subtitle="Companies that hire from campus. Add a company, invite its HR user, deactivate without deleting history."
      />

      {/* count + search row */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Chip>
          {companies.length} companies · {active} active
        </Chip>
        <div className="relative min-w-0 flex-1 lg:ml-auto lg:max-w-sm">
          <Search
            size={18}
            style={{ position: "absolute", left: 18, top: 17, color: muted }}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company or sector…"
            aria-label="Search company or sector"
            style={{ ...inputStyle, borderRadius: 999, paddingLeft: 46 }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {/* forms: desktop side by side above the table, mobile below the list */}
        <div className="order-2 grid gap-5 lg:order-1 lg:grid-cols-2">
          <section
            style={cardStyle}
            className={showAdd ? "" : "hidden lg:block"}
          >
            <SectionTitle>Add company</SectionTitle>
            <div className="space-y-4">
              <div>
                <label style={labelStyle} htmlFor="co-name">Name *</label>
                <input
                  id="co-name"
                  style={inputStyle}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. TechNova"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label style={labelStyle} htmlFor="co-sector">Sector</label>
                  <input
                    id="co-sector"
                    style={inputStyle}
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="e.g. IT"
                  />
                </div>
                <div>
                  <label style={labelStyle} htmlFor="co-web">Website</label>
                  <input
                    id="co-web"
                    style={inputStyle}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="company.example"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  style={{ ...primaryBtn, opacity: busy ? 0.6 : 1 }}
                  onClick={addCompany}
                  disabled={busy}
                >
                  Add company
                </button>
                <p style={{ fontSize: 12.5, color: muted }}>
                  Duplicate names are checked before saving.
                </p>
              </div>
            </div>
          </section>

          <section style={cardStyle}>
            <SectionTitle>Invite company user</SectionTitle>
            <p style={{ fontSize: 13, color: muted, marginTop: -8, marginBottom: 16 }}>
              They get an email link to join the company portal for one company only.
            </p>
            <div className="space-y-4">
              <div>
                <label style={labelStyle} htmlFor="inv-company">Company *</label>
                <select
                  id="inv-company"
                  style={inputStyle}
                  value={inviteCompany}
                  onChange={(e) => setInviteCompany(e.target.value)}
                >
                  <option value="">Select company</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle} htmlFor="inv-email">Email *</label>
                <input
                  id="inv-email"
                  style={inputStyle}
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="hr@company.com"
                />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  style={{ ...primaryBtn, opacity: busy ? 0.6 : 1 }}
                  onClick={invite}
                  disabled={busy}
                >
                  Send invite
                </button>
                <Chip tint="#EAF5FF" color="#1D4E79">Invite expires in 7 days</Chip>
              </div>
              {inviteLink && (
                <DevInviteCard link={inviteLink.link} email={inviteLink.email} onDismiss={() => setInviteLink(null)} />
              )}
            </div>
          </section>
        </div>

        {/* company list */}
        <section style={cardStyle} className="order-1 lg:order-2">
          <SectionTitle>All companies</SectionTitle>

          {visible.length === 0 ? (
            <div style={{ textAlign: "center", padding: "28px 12px" }}>
              <p style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 18 }}>
                {companies.length === 0 ? "No companies yet" : "No company matches"}
              </p>
              <p style={{ fontSize: 13.5, color: muted, marginTop: 6 }}>
                {companies.length === 0
                  ? "Add your first company with the form above."
                  : "Try a different search — nothing was deleted."}
              </p>
            </div>
          ) : (
            <>
              {/* desktop table */}
              <div className="hidden lg:block">
                <div
                  className="grid items-center gap-4 px-4 pb-3"
                  style={{
                    gridTemplateColumns: "1.4fr 1fr 1.6fr 0.7fr 0.7fr",
                    fontSize: 12,
                    fontWeight: 600,
                    color: muted,
                  }}
                >
                  <span>Company</span>
                  <span>Sector</span>
                  <span>Live drives</span>
                  <span>Status</span>
                  <span className="text-right">Action</span>
                </div>
                <div className="space-y-2">
                  {visible.map((c, i) => (
                    <div
                      key={c.id}
                      className="grid items-center gap-4 px-4"
                      style={{
                        gridTemplateColumns: "1.4fr 1fr 1.6fr 0.7fr 0.7fr",
                        minHeight: 64,
                        borderRadius: 20,
                        background: i % 2 === 0 ? lavender : "transparent",
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <CompanyTile name={c.name} size={40} />
                        <span className="min-w-0">
                          <span className="block truncate" style={{ fontSize: 15, fontWeight: 700 }}>
                            {c.name}
                          </span>
                          {c.website && (
                            <span className="block truncate" style={{ fontSize: 12, color: muted }}>
                              {c.website}
                            </span>
                          )}
                        </span>
                      </span>
                      <span style={{ fontSize: 13.5, color: muted }}>{c.sector ?? "—"}</span>
                      <span style={{ fontSize: 13 }}>{liveLine(c)}</span>
                      <span>
                        {c.is_active ? (
                          <Chip tint="#E4FAF0" color="#14532D">Active</Chip>
                        ) : (
                          <Chip tint="#FFFFFF" color={muted}>Inactive</Chip>
                        )}
                      </span>
                      <span className="text-right">
                        <button
                          onClick={() => setConfirmToggle(c)}
                          style={{
                            minHeight: 44,
                            padding: "0 14px",
                            borderRadius: 999,
                            border: "none",
                            background: "transparent",
                            fontFamily: fredoka,
                            fontWeight: 600,
                            fontSize: 15,
                            color: ink,
                            cursor: "pointer",
                          }}
                        >
                          {c.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* mobile cards */}
              <div className="space-y-3 lg:hidden">
                {visible.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      borderRadius: 24,
                      background: "#FBFAFF",
                      boxShadow: claySmallShadow,
                      padding: 16,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <CompanyTile name={c.name} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate" style={{ fontSize: 16, fontWeight: 700 }}>
                          {c.name}
                        </p>
                        <p className="truncate" style={{ fontSize: 12.5, color: muted }}>
                          {c.sector ?? "—"} · {liveLine(c) === "0" ? "no live drives" : liveLine(c)}
                        </p>
                      </div>
                      {c.is_active ? (
                        <Chip tint="#E4FAF0" color="#14532D">Active</Chip>
                      ) : (
                        <Chip tint="#F1EDFF" color={muted}>Inactive</Chip>
                      )}
                    </div>
                    <button
                      onClick={() => setConfirmToggle(c)}
                      style={{ ...softBtn, width: "100%", marginTop: 14, minHeight: 48 }}
                    >
                      {c.is_active ? "Deactivate…" : "Activate…"}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* mobile bottom primary: add company (figma mobile) */}
        {!showAdd && (
          <button
            className="order-3 lg:hidden"
            style={{ ...primaryBtn, width: "100%", minHeight: 56 }}
            onClick={() => setShowAdd(true)}
          >
            Add company
          </button>
        )}
      </div>

      {/* deactivate dialog: real dialog, never browser confirm (figma note) */}
      {confirmToggle && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          style={{ background: "rgba(43,33,69,0.45)" }}
          role="dialog"
          aria-modal="true"
          aria-label={`${confirmToggle.is_active ? "Deactivate" : "Activate"} ${confirmToggle.name}`}
        >
          <div style={{ ...cardStyle, width: "100%", maxWidth: 460 }}>
            <h2
              style={{
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 20,
                color: confirmToggle.is_active ? "#6B4E00" : ink,
              }}
            >
              {confirmToggle.is_active ? "Deactivate" : "Activate"} {confirmToggle.name}?
            </h2>
            <p style={{ fontSize: 13.5, color: muted, marginTop: 10, lineHeight: 1.55 }}>
              {confirmToggle.is_active
                ? "New drives stop; live drives and history stay. Nothing is deleted."
                : "The company can run new drives again. Past history is unchanged."}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                style={{ ...softBtn, flex: 1 }}
                onClick={() => setConfirmToggle(null)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                style={{ ...primaryBtn, flex: 1, opacity: busy ? 0.6 : 1 }}
                onClick={() => toggleActive(confirmToggle)}
                disabled={busy}
              >
                {confirmToggle.is_active ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
