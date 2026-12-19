"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { post, apiError } from "@/lib/api";
import { PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  DriveForm,
  DriveFormValues,
  emptyDriveForm,
  formToBody,
} from "@/components/drive-form";

export default function NewDrive() {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<DriveFormValues>(emptyDriveForm);
  const [busy, setBusy] = useState(false);

  async function save(publish: boolean) {
    if (!values.company_id) return toast("Select a company", "error");
    if (!values.title || !values.role_title) return toast("Title and role are required", "error");
    if (!values.apply_deadline) return toast("Set the apply deadline", "error");
    if (values.department_ids.length === 0) return toast("Pick at least one department", "error");
    if (values.batch_ids.length === 0) return toast("Pick at least one batch", "error");

    setBusy(true);
    try {
      const drive = await post<{ id: string }>("/dept/drives", formToBody(values, false));
      if (publish) {
        await post(`/dept/drives/${drive.id}/publish`);
        toast("Drive published");
      } else {
        toast("Draft saved");
      }
      router.push(`/dept/drives/${drive.id}`);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="New Drive"
        subtitle="Create a placement drive"
        action={
          <div className="flex gap-2">
            <button className="btn btn-ghost" onClick={() => save(false)} disabled={busy}>
              Save draft
            </button>
            <button className="btn btn-primary" onClick={() => save(true)} disabled={busy}>
              {busy ? "Saving…" : "Publish drive"}
            </button>
          </div>
        }
      />
      <DriveForm values={values} onChange={setValues} isEdit={false} />
    </div>
  );
}
