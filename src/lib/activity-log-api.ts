import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";
import type { BadgeVariants } from "@/components/ui/badge";

// Types mirror the backend DTOs exactly (names and snake_case fields).

/** One field's before → after, as display values ("" = empty). */
export interface Change {
  field: string;
  before: string;
  after: string;
}

export interface ActivityLogOutput {
  id: string;
  user_id: string;
  /** "" when the user was deleted. */
  user_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  entity_label: string;
  changes: Change[];
  created_at: string;
}

export interface ListActivityLogsInput extends PaginationInput {
  user_id?: string;
  action?: string;
  entity_id?: string;
  search?: string;
  /** YYYY-MM-DD, inclusive. */
  date_from?: string;
  date_to?: string;
}

export interface ActivityUserOutput {
  id: string;
  name: string;
}

type Variant = NonNullable<BadgeVariants["variant"]>;

/** Known actions ("<entity>.<verb>") with their label and badge colour. */
export const ACTION_META: Record<string, { label: string; variant: Variant }> = {
  "item.create": { label: "Tambah item", variant: "info" },
  "item.update": { label: "Ubah item", variant: "warning" },
  "point_config.update": { label: "Ubah konversi poin", variant: "warning" },
  "point_mutation.adjust": { label: "Koreksi poin", variant: "warning" },
  "reward.create": { label: "Tambah reward", variant: "info" },
  "reward.update": { label: "Ubah reward", variant: "warning" },
  "reward.delete": { label: "Hapus reward", variant: "destructive" },
  "redemption.create": { label: "Tukar reward", variant: "success" },
  "redemption.void": { label: "Batalkan penukaran", variant: "destructive" },
  "driver_qr.rotate": { label: "Buat ulang QR driver", variant: "warning" },
};

export function actionMeta(action: string): { label: string; variant: Variant } {
  return ACTION_META[action] ?? { label: action, variant: "secondary" };
}

const FIELD_LABELS: Record<string, string> = {
  name: "Nama",
  code: "Kode",
  description: "Keterangan",
  price: "Harga jual",
  cost_price: "Harga pokok",
  commission: "Komisi",
  is_active: "Aktif",
  category_id: "Kategori",
  parent_id: "Induk item",
  points_cost: "Poin dibutuhkan",
  spend_amount: "Nominal belanja",
  points_awarded: "Poin didapat",
  min_order_amount: "Minimum order",
  points: "Poin",
  note: "Catatan",
};

export function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

const ROOT = "/activity-logs";

export const activityLogApi = {
  async list(
    input: ListActivityLogsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<ActivityLogOutput>> {
    return unwrap(
      await api.get<ListOutput<ActivityLogOutput>>(ROOT, { query: { ...input }, signal }),
    );
  },

  /** The users that appear in the log (filter options). */
  async users(signal?: AbortSignal): Promise<ListOutput<ActivityUserOutput>> {
    return unwrap(
      await api.get<ListOutput<ActivityUserOutput>>(ROOT, { query: { view: "users" }, signal }),
    );
  },
};
