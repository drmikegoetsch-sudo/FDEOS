"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/primitives";
import { createWorkflow } from "@/actions/workflow";

export function AddWorkflow({
  engagementId, departments,
}: { engagementId: string; departments: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [deptId, setDeptId] = useState(departments[0]?.id ?? "");
  const [pending, start] = useTransition();

  function submit() {
    if (!name.trim() || !deptId) return;
    start(async () => {
      const res = await createWorkflow(engagementId, deptId, { name: name.trim() });
      if ("id" in res) {
        setOpen(false); setName("");
        router.push(`/e/${engagementId}/workflows/${res.id}`);
      }
    });
  }

  if (!open) return <Button size="sm" onClick={() => setOpen(true)}>+ New workflow</Button>;

  return (
    <div className="card flex flex-wrap items-end gap-2 p-3">
      <div>
        <div className="field-label mb-1">Department</div>
        <select className="input" value={deptId} onChange={(e) => setDeptId(e.target.value)}>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="flex-1 min-w-[200px]">
        <div className="field-label mb-1">Workflow name</div>
        <input className="input" value={name} autoFocus onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="e.g. Endorsement processing" />
      </div>
      <Button variant="primary" size="sm" onClick={submit} disabled={pending || !name.trim()}>Create</Button>
      <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
    </div>
  );
}
