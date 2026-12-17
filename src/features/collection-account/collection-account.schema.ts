import { z } from "zod";

const normalizeDecimalInput = (value: unknown): unknown => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return undefined;
    return trimmed.replace(",", ".");
  }
  return value;
};

const decimalAdvanceSchema = z.preprocess(
  normalizeDecimalInput,
  z.coerce
    .number()
    .positive("El valor del anticipo debe ser mayor a 0")
    .refine(
      (n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6,
      "El valor del anticipo admite máximo 2 decimales"
    )
);

const decimalPercentageSchema = z.preprocess(
  normalizeDecimalInput,
  z.coerce
    .number()
    .positive("El porcentaje debe ser mayor a 0")
    .max(100, "El porcentaje no puede superar 100")
);

export const findAllCollectionAccount = z.object({
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  idInvoiceStatus: z.coerce.number().optional(),
  idUser: z.coerce.number().int().positive().optional(),
  consecutive: z.string().optional(),
});

export const idCollectionAccount = z.object({
  idCollectionAccount: z.coerce.number().int().positive(),
});

export const listCollectionAccountsByProject = z.object({
  idCostCenterProject: z.coerce.number().int().positive(),
});

export const createCollectionAccount = z.object({
  consecutive: z.string().trim().max(64).optional(),
  idCostCenterProject: z.coerce.number().int().positive(),
  contract: z.string().trim().max(64).optional(),
  advance: decimalAdvanceSchema,
  percentage: decimalPercentageSchema.optional(),
  itemNames: z.string().trim().optional(),
  idInvoiceStatus: z.coerce.number().int().positive().optional(),
  idUser: z.coerce.number().int().positive().optional(),
});

export const updateCollectionAccount = z.object({
  idCollectionAccount: z.coerce.number().int().positive(),
  consecutive: z.string().trim().max(64).optional(),
  idCostCenterProject: z.coerce.number().int().positive().optional(),
  contract: z.string().trim().max(64).optional(),
  advance: decimalAdvanceSchema.optional(),
  percentage: decimalPercentageSchema.optional(),
  itemNames: z.string().trim().optional(),
  idInvoiceStatus: z.coerce.number().int().positive().optional(),
  idUser: z.coerce.number().int().positive().optional(),
});

export type FindAllCollectionAccountDTO = z.infer<typeof findAllCollectionAccount>;
export type IdCollectionAccountDTO = z.infer<typeof idCollectionAccount>;
export type ListCollectionAccountsByProjectDTO = z.infer<typeof listCollectionAccountsByProject>;
export type CreateCollectionAccountDTO = z.infer<typeof createCollectionAccount>;
export type UpdateCollectionAccountDTO = z.infer<typeof updateCollectionAccount>;
