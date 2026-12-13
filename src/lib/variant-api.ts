import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).

export interface VariantOutput {
  id: string;
  name: string;
  /** false = no longer offered when recording a sale. */
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateVariantInput {
  name: string;
  is_active?: boolean;
}

export type UpdateVariantInput = Partial<CreateVariantInput>;

export interface ListVariantsInput extends PaginationInput {
  search?: string;
  is_active?: boolean;
}

const ROOT = "/variants";
const byId = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;

export const variantApi = {
  async list(
    input: ListVariantsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<VariantOutput>> {
    return unwrap(await api.get<ListOutput<VariantOutput>>(ROOT, { query: { ...input }, signal }));
  },

  async create(input: CreateVariantInput): Promise<VariantOutput> {
    return unwrap(await api.post<VariantOutput>(ROOT, input));
  },

  async update(id: string, input: UpdateVariantInput): Promise<VariantOutput> {
    return unwrap(await api.patch<VariantOutput>(byId(id), input));
  },

  /** 409 while an item still offers the variant. */
  async remove(id: string): Promise<string> {
    return (await api.delete(byId(id))).message;
  },
};
