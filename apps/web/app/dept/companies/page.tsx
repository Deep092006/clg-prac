"use client";

import { useEffect, useState } from "react";
import { get, post, patch, apiError } from "@/lib/api";
import { EmptyState, Label, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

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
  const [name, setName] = useState("");
  const [sector, setSector] = useState("");
  const [website, setWebsite] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteCompany, setInviteCompany] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    get<Company[]>("/dept/companies").then(setCompanies).catch(() => setCompanies([]));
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
    try {
      await patch(`/dept/companies/${c.id}`, { is_active: !c.is_active });
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  }

  async function invite() {
    if (!inviteEmail || !inviteCompany) return toast("Pick a company and enter an email", "error");
    setBusy(true);
    try {
      await post("/auth/invitations", {
        email: inviteEmail,
        role: "COMPANY",
        company_id: inviteCompany,
      });
      setInviteEmail("");
      toast("Invite sent");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!companies) return <Loading />;

  return (
    <div>
      <PageHeader title="Companies" subtitle="Companies that hire from your college" />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold">Add company</h2>
          <div className="mt-4 space-y-3">
            <div>
              <Label>Name</Label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. TechNova" />
            </div>
            <div>
              <Label>Sector</Label>
              <input className="input" value={sector} onChange={(e) => setSector(e.target.value)} placeholder="e.g. IT" />
            </div>
            <div>
              <Label>Website</Label>
              <input className="input" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
            </div>
            <button className="btn btn-primary" onClick={addCompany} disabled={busy}>
              Add company
            </button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold">Invite company user</h2>
          <p className="mt-1 text-sm text-muted">They get an email link to join the company portal</p>
          <div className="mt-4 space-y-3">
            <div>
              <Label>Company</Label>
              <select className="input" value={inviteCompany} onChange={(e) => setInviteCompany(e.target.value)}>
                <option value="">Select company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Email</Label>
              <input className="input" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="hr@company.com" />
            </div>
            <button className="btn btn-primary" onClick={invite} disabled={busy}>
              Send invite
            </button>
          </div>
        </div>
      </div>

      <div className="card mt-4 p-0">
        {companies.length === 0 ? (
          <div className="p-5"><EmptyState title="No companies yet" /></div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Sector</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id} className="table-row">
                  <td className="px-5 py-3 font-semibold">{c.name}</td>
                  <td className="px-5 py-3">{c.sector ?? "—"}</td>
                  <td className="px-5 py-3">
                    {c.is_active ? (
                      <span className="badge bg-successsoft text-success">Active</span>
                    ) : (
                      <span className="badge bg-surface2 text-muted">Inactive</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => toggleActive(c)}>
                      {c.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
