"use client";

import * as React from "react";
import { useAuth } from "@/components/auth-provider";
import { HistoryCard } from "./history-card";
import { RulesCard } from "./rules-card";
import { RunCard } from "./run-card";
import { SettingsCard } from "./settings-card";

export function PayrollView() {
  const { can } = useAuth();
  const canManage = can("payroll.manage");
  // Bumped after a run is saved so the history reloads.
  const [version, setVersion] = React.useState(0);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Gaji driver</h1>
        <p className="text-sm text-muted-foreground">
          Komisi, uang makan, bonus kehadiran, bonus target, dan lembur untuk sesi yang sudah
          selesai.
        </p>
      </div>
      {canManage ? <RunCard onSaved={() => setVersion((v) => v + 1)} /> : null}
      <HistoryCard canManage={canManage} version={version} />
      <SettingsCard canManage={canManage} />
      <RulesCard canManage={canManage} />
    </div>
  );
}
