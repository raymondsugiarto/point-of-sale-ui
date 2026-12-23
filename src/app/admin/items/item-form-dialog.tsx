"use client";

import * as React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { itemApi, type ItemCategoryOutput, type ItemOutput } from "@/lib/item-api";
import type { VariantOutput } from "@/lib/variant-api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NO_CATEGORY = "none";

// Mirrors the backend CreateItemInput validate tags; the server is the source of truth.
// Money is whole rupiah: numeric inputs are coerced from the text field.
const money = z.coerce
  .number({ message: "Isi dengan angka" })
  .int("Harus bilangan bulat")
  .min(0, "Tidak boleh negatif");
const schema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(255, "Maksimal 255 karakter"),
  code: z.string().trim().max(100, "Maksimal 100 karakter"),
  category_id: z.string(),
  price: money,
  cost_price: money,
  commission: money,
  is_active: z.boolean(),
  variants: z.array(
    z.object({
      variant_id: z.string(),
      extra_price: money,
      // Empty = follows the item's commission.
      commission: z
        .string()
        .trim()
        .regex(/^\d*$/, "Isi dengan angka")
        .transform((v) => (v === "" ? null : Number(v))),
    }),
  ),
});
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

type Field = keyof FormOutput;
const FIELDS: Field[] = ["name", "code", "category_id", "price", "cost_price", "commission"];

interface ItemFormDialogProps {
  /** null = create. */
  item: ItemOutput | null;
  categories: ItemCategoryOutput[];
  /** The variant master; the item is sold in the ticked ones. */
  variants: VariantOutput[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Adds an item or edits one: name, code, category, price, cost, driver commission and whether it is sold. */
export function ItemFormDialog({
  item,
  categories,
  variants,
  open,
  onOpenChange,
  onSaved,
}: ItemFormDialogProps) {
  const editing = item !== null;
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      code: "",
      category_id: NO_CATEGORY,
      price: 0,
      cost_price: 0,
      commission: 0,
      is_active: true,
      variants: [],
    },
  });
  const picked = useFieldArray({ control, name: "variants" });

  // The form starts fresh each time the dialog opens.
  React.useEffect(() => {
    if (!open) return;
    setFormError(null);
    reset({
      name: item?.name ?? "",
      code: item?.code ?? "",
      category_id: item?.category_id || NO_CATEGORY,
      price: item?.price ?? 0,
      cost_price: item?.cost_price ?? 0,
      commission: item?.commission ?? 0,
      is_active: item?.is_active ?? true,
      variants:
        item?.variants.map((v) => ({
          variant_id: v.id,
          extra_price: v.extra_price ?? 0,
          commission:
            v.commission === null || v.commission === undefined ? "" : String(v.commission),
        })) ?? [],
    });
  }, [open, item, reset]);

  async function onSubmit(v: FormOutput) {
    setFormError(null);
    // The API rejects an empty category_id, so leave it out unless a category is chosen.
    const { category_id, ...rest } = v;
    const input = category_id === NO_CATEGORY ? rest : { ...rest, category_id };
    try {
      if (item) await itemApi.update(item.id, input);
      else await itemApi.create(input);
      toast.success(editing ? "Item disimpan" : "Item ditambahkan");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("code", { message: "Kode ini sudah dipakai item lain." });
        return;
      }
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const field = FIELDS.find((f) => err.fieldMap[f]);
        if (field) {
          setError(field, { message: err.fieldMap[field] });
          return;
        }
      }
      setFormError(errorMessage(err, "Tidak dapat menyimpan item."));
    }
  }

  const categoryId = watch("category_id");
  const isActive = watch("is_active");
  const categoryItems = [
    { value: NO_CATEGORY, label: "Tanpa kategori" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah item" : "Tambah item"}</DialogTitle>
          <DialogDescription>
            Harga dalam rupiah per unit. Komisi adalah bagian driver per cup terjual, dibayar mulai
            cup ke-N sesuai pengaturan gaji.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <div className="space-y-2">
              <Label htmlFor="item-name">Nama</Label>
              <Input
                id="item-name"
                aria-invalid={!!errors.name}
                aria-describedby="item-name-error"
                {...register("name")}
              />
              <FieldError id="item-name-error">{errors.name?.message}</FieldError>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-code">Kode</Label>
              <Input
                id="item-code"
                aria-invalid={!!errors.code}
                aria-describedby="item-code-error"
                {...register("code")}
              />
              <FieldError id="item-code-error">{errors.code?.message}</FieldError>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-category">Kategori</Label>
            <Select<string>
              value={categoryId}
              onValueChange={(v) => v && setValue("category_id", v)}
              items={categoryItems}
            >
              <SelectTrigger id="item-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryItems.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError>{errors.category_id?.message}</FieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["price", "Harga jual"],
                ["cost_price", "Harga pokok"],
                ["commission", "Komisi"],
              ] as const
            ).map(([name, label]) => (
              <div key={name} className="space-y-2">
                <Label htmlFor={`item-${name}`}>{label}</Label>
                <Input
                  id={`item-${name}`}
                  inputMode="numeric"
                  className="text-base sm:text-sm"
                  startAdornment={<span className="text-xs">Rp</span>}
                  aria-invalid={!!errors[name]}
                  aria-describedby={`item-${name}-error`}
                  {...register(name)}
                />
                <FieldError id={`item-${name}-error`}>{errors[name]?.message}</FieldError>
              </div>
            ))}
          </div>

          {variants.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Varian</legend>
              <p className="text-xs text-muted-foreground">
                Rasa yang bisa dipilih saat item ini terjual, dengan tambahan harga per unit (0 =
                tanpa tambahan). Komisi per cup dikosongkan = ikut komisi item. Stok tetap dibawa
                per item.
              </p>
              <div className="space-y-2">
                {variants.map((v) => {
                  const index = picked.fields.findIndex((f) => f.variant_id === v.id);
                  const extraError = errors.variants?.[index]?.extra_price?.message;
                  const commissionError = errors.variants?.[index]?.commission?.message;
                  return (
                    <div key={v.id} className="flex flex-wrap items-center gap-2">
                      <Checkbox
                        id={`item-variant-${v.id}`}
                        checked={index >= 0}
                        onCheckedChange={(on) => {
                          if (on === true && index < 0) {
                            picked.append({ variant_id: v.id, extra_price: 0, commission: "" });
                          } else if (on !== true && index >= 0) {
                            picked.remove(index);
                          }
                        }}
                      />
                      <Label
                        htmlFor={`item-variant-${v.id}`}
                        className="min-w-24 flex-1 font-normal"
                      >
                        {v.name}
                        {!v.is_active ? " (nonaktif)" : ""}
                      </Label>
                      {index >= 0 ? (
                        <div className="w-40">
                          <Input
                            inputMode="numeric"
                            className="text-base sm:text-sm"
                            startAdornment={<span className="text-xs">+ Rp</span>}
                            aria-label={`Tambahan harga ${v.name}`}
                            aria-invalid={!!extraError}
                            {...register(`variants.${index}.extra_price`)}
                          />
                          <FieldError>{extraError}</FieldError>
                        </div>
                      ) : null}
                      {index >= 0 ? (
                        <div className="w-40">
                          <Input
                            inputMode="numeric"
                            className="text-base sm:text-sm"
                            startAdornment={<span className="text-xs">Komisi Rp</span>}
                            placeholder="Ikut item"
                            aria-label={`Komisi ${v.name}`}
                            aria-invalid={!!commissionError}
                            {...register(`variants.${index}.commission`)}
                          />
                          <FieldError>{commissionError}</FieldError>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          <div className="flex items-center gap-2">
            <Checkbox
              id="item-active"
              checked={isActive}
              onCheckedChange={(v) => setValue("is_active", v === true)}
            />
            <Label htmlFor="item-active" className="font-normal">
              Dijual (tampil di input order)
            </Label>
          </div>

          {formError ? <FieldError role="alert">{formError}</FieldError> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
