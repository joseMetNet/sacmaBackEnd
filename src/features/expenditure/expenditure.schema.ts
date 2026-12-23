import z from "zod";

export const findAllSchema = z.object({
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
  idExpenditureType: z.coerce.number().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  month: z.coerce.number().optional(),
  year: z.coerce.number().optional(),
  sortBy: z.enum(["idExpenditure", "date"]).optional(),
  sortDirection: z.enum(["ASC", "DESC", "asc", "desc"]).optional(),
});

export const findAllExpenditureItemSchema = z.object({
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
  idExpenditure: z.coerce.number(),
  idExpentitureType: z.coerce.number().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  consecutive: z.string().optional(),
});

export const findAllExpenditureTypeSchema = z.object({
  idExpenditureCategory: z.coerce.number().int().positive().optional(),
  categoryCode: z.string().trim().min(1).optional(),
  categoryCodes: z.string().trim().min(1).optional(),
});

export const idSchema = z.object({
  idExpenditure: z.coerce.number(),
});

export const idExpenditureItemSchema = z.object({
  idExpenditureItem: z.coerce.number(),
});

export const idExpenditureTypeSchema = z.object({
  idExpenditureType: z.coerce.number(),
});

export const createSchema = z.object({
  idExpenditureType: z.coerce.number(),
  idCostCenterProject: z.coerce.number().optional(),
  idSupplier: z.coerce.number().optional(),
  idPurchaseRequest: z.coerce.number().optional(),
  description: z.string(),
  value: z.string(),
  refundRequestDate: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  createdAt: z.string().optional(),
  orderNumber: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.idExpenditureType === 19 && !data.idPurchaseRequest) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["idPurchaseRequest"],
      message: "idPurchaseRequest es obligatorio cuando idExpenditureType es 19",
    });
  }
});

export const createExpenditureItemSchema = z.object({
  idExpenditure: z.coerce.number(),
  idCostCenterProject: z.coerce.number().optional(),
  value: z.string(),
  description: z.string(),
  createdAt: z.string().optional(),
});

export const createExpenditureTypeSchema = z.object({
  expenditureType: z.string().trim().min(1),
  idExpenditureCategory: z.coerce.number().int().positive().nullable().optional(),
});

export const updateSchema = z.object({
  idExpenditure: z.coerce.number(),
  idExpenditureType: z.coerce.number().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  idSupplier: z.coerce.number().optional(),
  idPurchaseRequest: z.coerce.number().optional(),
  description: z.string().optional(),
  value: z.string().optional(),
  refundRequestDate: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  orderNumber: z.string().optional(),
});

export const updateExpenditureItemSchema = z.object({
  idExpenditureItem: z.coerce.number(),
  idExpenditure: z.coerce.number().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  value: z.string().optional(),
  description: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const updateExpenditureTypeSchema = z.object({
  idExpenditureType: z.coerce.number(),
  expenditureType: z.string().trim().min(1),
  idExpenditureCategory: z.coerce.number().int().positive().nullable().optional(),
});