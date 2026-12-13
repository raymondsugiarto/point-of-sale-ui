"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { rewardApi, type RewardOutput } from "@/lib/reward-api";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "../items/confirm-delete-dialog";
import { RedemptionsCard } from "./redemptions-card";
import { RewardFormDialog } from "./reward-form-dialog";
import { RewardsTable, type ListState } from "./rewards-table";

const PAGE_SIZE = 10;

export function RewardsView() {
  const { can } = useAuth();
  const canManage = can("reward.manage");
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [editing, setEditing] = React.useState<RewardOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<RewardOutput | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  // Abort the previous request so a slow old response can't overwrite a newer one.
  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    try {
      const out = await rewardApi.list({ page, page_size: PAGE_SIZE }, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat reward.") });
    }
  }, [page]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  async function doDelete() {
    if (!deleting) return;
    try {
      toast.success(await rewardApi.remove(deleting.id));
      // Step back a page if we just deleted the last row on it.
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else void fetchList();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menghapus reward."));
    }
  }

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Reward</h1>
        <p className="text-sm text-muted-foreground">
          Hadiah yang bisa ditukar pelanggan dengan poinnya.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar reward</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total_items} reward` : "Termurah di atas"}
            </CardDescription>
          </div>
          {canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden />
              Tambah reward
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <RewardsTable
            state={state}
            canManage={canManage}
            onEdit={(r) => {
              setEditing(r);
              setFormOpen(true);
            }}
            onDelete={(r) => {
              setDeleting(r);
              setDeleteOpen(true);
            }}
          />
          {pagination && pagination.total_pages > 1 ? (
            <div className="flex items-center justify-between gap-4 pt-2">
              <p className="text-sm text-muted-foreground">
                Halaman {pagination.page} dari {pagination.total_pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeftIcon aria-hidden />
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={pagination.page >= pagination.total_pages}
                >
                  Berikutnya
                  <ChevronRightIcon aria-hidden />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <RedemptionsCard />

      <RewardFormDialog
        reward={editing}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={() => void fetchList()}
      />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={deleting?.name ?? ""}
        onConfirm={doDelete}
      />
    </div>
  );
}
