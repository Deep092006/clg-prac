"use client";

import { useEffect, useRef, useState } from "react";
import { api, get, apiError } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";

interface Resume {
  id: string;
  file_id: string;
  original_name: string;
  size_bytes: number;
  is_active: boolean;
  created_at: string;
}

export default function ResumesPage() {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [resumes, setResumes] = useState<Resume[] | null>(null);
  const [busy, setBusy] = useState(false);

  function load() {
    get<Resume[]>("/student/resumes").then(setResumes).catch(() => setResumes([]));
  }

  useEffect(load, []);

  async function upload(file: File) {
    if (file.type !== "application/pdf") {
      toast("Only PDF resumes are allowed", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Resume must be under 5 MB", "error");
      return;
    }

    setBusy(true);
    try {
      const form = new FormData();
      form.append("resume", file);
      await api.post("/student/resumes", form);
      toast("Resume uploaded and set active");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function download(resume: Resume) {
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

  if (!resumes) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Resumes"
        subtitle="Your active resume goes with every application"
        action={
          <>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
              }}
            />
            <button
              className="btn btn-primary"
              onClick={() => fileInput.current?.click()}
              disabled={busy}
            >
              {busy ? "Uploading…" : "Upload resume"}
            </button>
          </>
        }
      />

      {resumes.length === 0 ? (
        <EmptyState title="No resume yet" hint="Upload a PDF resume (max 5 MB) to start applying" />
      ) : (
        <div className="space-y-3">
          {resumes.map((r) => (
            <div key={r.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{r.original_name}</p>
                <p className="text-sm text-muted">
                  {(r.size_bytes / 1024).toFixed(0)} KB ·{" "}
                  {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {r.is_active ? (
                  <span className="badge bg-successsoft text-success">Active</span>
                ) : (
                  <span className="badge bg-surface2 text-muted">Old</span>
                )}
                <button className="btn btn-ghost" onClick={() => download(r)}>
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 text-sm text-muted">
        Uploading a new resume makes it active. Resumes already sent with
        applications stay frozen.
      </p>
    </div>
  );
}
