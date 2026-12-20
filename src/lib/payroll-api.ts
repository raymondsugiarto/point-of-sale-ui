import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields). Money is whole rupiah.

export type ComponentType =
  "MEAL_ALLOWANCE" | "BONUS_TARGET" | "ATTENDANCE_BONUS" | "OVERTIME_BONUS";

export interface SalaryComponentOutput {
  id: string;
  component_type: ComponentType;
  /** Units a session must sell for a bonus tier; 0 = the daily target (BONUS_TARGET) or n/a. */
  minimum_target: number;
  /** Cups required (overtime: cups sold during overtime). */
  min_cups: number;
  /** Hours worked required; only meal allowance and attendance bonus. */
  min_hours: number;
  amount: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateSalaryComponentInput {
  component_type: ComponentType;
  minimum_target: number;
  min_cups?: number;
  min_hours?: number;
  amount: number;
}

export interface UpdateSalaryComponentInput {
  minimum_target?: number;
  min_cups?: number;
  min_hours?: number;
  amount?: number;
}

export interface PayrollSettingsOutput {
  daily_target: number;
  commission_start_cup: number;
  overtime_after_hours: number;
  overtime_block_hours: number;
  /** True while nothing has been saved yet. */
  is_default: boolean;
}

export type PayrollSettingsInput = Omit<PayrollSettingsOutput, "is_default">;

export interface PayrollSessionOutput {
  stock_session_id: string;
  /** YYYY-MM-DD */
  session_date: string;
  sold_qty: number;
  commission: number;
  meal_allowance: number;
  bonus_target: number;
  attendance_bonus: number;
  overtime_bonus: number;
  worked_minutes: number;
  overtime_qty: number;
  total: number;
}

export interface PayrollOutput {
  id: string;
  driver_id: string;
  driver_name: string;
  date_from: string;
  date_to: string;
  session_count: number;
  total_sold_qty: number;
  total_commission: number;
  total_meal_allowance: number;
  total_bonus_target: number;
  total_attendance_bonus: number;
  total_overtime_bonus: number;
  total_salary: number;
  paid_amount: number;
  remaining_amount: number;
  notes: string;
  created_at: string | null;
  /** Only filled on the detail, create and update responses. */
  sessions: PayrollSessionOutput[];
}

export interface PayrollPreviewOutput {
  driver_id: string;
  date_from: string;
  date_to: string;
  session_count: number;
  total_sold_qty: number;
  total_commission: number;
  total_meal_allowance: number;
  total_bonus_target: number;
  total_attendance_bonus: number;
  total_overtime_bonus: number;
  total_salary: number;
  sessions: PayrollSessionOutput[];
}

export interface ListPayrollsInput extends PaginationInput {
  driver_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface PreviewPayrollInput {
  driver_id: string;
  date_from: string;
  date_to: string;
}

export interface CreatePayrollInput {
  driver_id: string;
  date_from: string;
  date_to: string;
  paid_amount: number;
  notes?: string;
}

export interface UpdatePayrollInput {
  paid_amount?: number;
  notes?: string;
}

const COMPONENTS = "/salary-components";
const PAYROLLS = "/payrolls";
const componentById = (id: string) => `${COMPONENTS}/${encodeURIComponent(id)}`;
const payrollById = (id: string) => `${PAYROLLS}/${encodeURIComponent(id)}`;

export const salaryComponentApi = {
  async list(signal?: AbortSignal): Promise<ListOutput<SalaryComponentOutput>> {
    return unwrap(
      await api.get<ListOutput<SalaryComponentOutput>>(COMPONENTS, {
        query: { page_size: 100 },
        signal,
      }),
    );
  },

  async create(input: CreateSalaryComponentInput): Promise<SalaryComponentOutput> {
    return unwrap(await api.post<SalaryComponentOutput>(COMPONENTS, input));
  },

  async update(id: string, input: UpdateSalaryComponentInput): Promise<SalaryComponentOutput> {
    return unwrap(await api.patch<SalaryComponentOutput>(componentById(id), input));
  },

  async remove(id: string): Promise<string> {
    return (await api.delete(componentById(id))).message;
  },
};

export const payrollSettingsApi = {
  async get(signal?: AbortSignal): Promise<PayrollSettingsOutput> {
    return unwrap(await api.get<PayrollSettingsOutput>("/payroll-settings", { signal }));
  },

  /** Full replace: all four fields are required. */
  async save(input: PayrollSettingsInput): Promise<PayrollSettingsOutput> {
    return unwrap(await api.put<PayrollSettingsOutput>("/payroll-settings", input));
  },
};

export const payrollApi = {
  async list(
    input: ListPayrollsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<PayrollOutput>> {
    return unwrap(
      await api.get<ListOutput<PayrollOutput>>(PAYROLLS, { query: { ...input }, signal }),
    );
  },

  /** What saving a run now would pay; nothing is stored. */
  async preview(input: PreviewPayrollInput, signal?: AbortSignal): Promise<PayrollPreviewOutput> {
    return unwrap(
      await api.get<PayrollPreviewOutput>(PAYROLLS, {
        query: { view: "preview", ...input },
        signal,
      }),
    );
  },

  async get(id: string, signal?: AbortSignal): Promise<PayrollOutput> {
    return unwrap(await api.get<PayrollOutput>(payrollById(id), { signal }));
  },

  /** Saves a run for the driver's unpaid closed sessions. 409 when nothing is left to pay. */
  async create(input: CreatePayrollInput): Promise<PayrollOutput> {
    return unwrap(await api.post<PayrollOutput>(PAYROLLS, input));
  },

  /** Records the total paid out so far and/or the notes. */
  async update(id: string, input: UpdatePayrollInput): Promise<PayrollOutput> {
    return unwrap(await api.patch<PayrollOutput>(payrollById(id), input));
  },
};
