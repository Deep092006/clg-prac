"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { get, patch, apiError } from "@/lib/api";
import { DeptDrive } from "@/lib/types";
import { Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  DriveForm,
  DriveFormValues,
  driveToForm,
  formToBody,
} from "@/components/drive-form";

export default function EditDrive({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [drive, setDrive] = useState<DeptDrive | null>(null);
  const [values, setValues] = useState<DriveFormValues | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    get<DeptDrive>(`/dept/drives/${id}`).then((d) => {
      setDrive(d);
      setValues(driveToForm(d));
    }).catch(() => {});
  }, [id]);

  async function save() {
    if (!values) return;
    setBusy(true);
    try {
      await patch(`/dept/drives/${id}`, formToBody(values, true));
      toast("Drive updated");
      router.push(`/dept/drives/${id}`);
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!drive || !values) return <Loading />;

  return (
    <div>
      <PageHeader
        title={`Edit — ${drive.company.name}`}
        subtitle="Deadlines can only move later"
        action={
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        }
      />
      <DriveForm
        values={values}
        onChange={setValues}
        isEdit
        published={drive.status === "PUBLISHED"}
      />
    </div>
  );
}
