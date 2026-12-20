"use client";

import { useEffect, useRef, useState } from "react";
import { api, get, apiError } from "@/lib/api";
import { EmptyState, Loading, PageHeader } from "@/components/astryx-ui";
import { useToast } from "@/components/toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";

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
        subtitle="Your active resume rides with every application. Keep one strong version ready to fire."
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
            <Button
              label={busy ? "Uploading…" : "Upload resume"}
              variant="primary"
              isLoading={busy}
              onClick={() => fileInput.current?.click()}
            />
          </>
        }
      />

      {resumes.length === 0 ? (
        <EmptyState
          title="No resume yet"
          hint="Upload a PDF resume (max 5 MB) to start applying"
          actionLabel="Build a resume"
          actionHref="/student/resume-builder"
        />
      ) : (
        <div className="space-y-3">
          {resumes.map((r) => (
            <Card key={r.id} padding={4}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Text weight="semibold" display="block">
                    {r.original_name}
                  </Text>
                  <Text type="supporting" color="secondary" display="block">
                    {(r.size_bytes / 1024).toFixed(0)} KB ·{" "}
                    {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </Text>
                </div>
                <div className="flex items-center gap-2">
                  {r.is_active ? (
                    <Badge variant="success" label="Active" />
                  ) : (
                    <Badge variant="neutral" label="Old" />
                  )}
                  <Button label="Download" variant="ghost" size="sm" onClick={() => download(r)} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-4">
        <Text type="supporting" color="secondary" display="block">
          Uploading a new resume makes it active. Resumes already sent with
          applications stay frozen.
        </Text>
      </div>
    </div>
  );
}
