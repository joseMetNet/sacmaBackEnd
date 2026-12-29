import { z } from "zod";

export const findAll = z.object({
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  idInvoiceStatus: z.coerce.number().optional(),
  invoice: z.string().optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  sortBy: z.enum(["invoice", "createdAt", "status"]).optional(),
  sortDirection: z.enum(["ASC", "DESC", "asc", "desc"]).optional(),
});

export const billingKpis = z.object({
  idCostCenterProject: z.coerce.number().int().positive().optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
});

export const idInvoice = z.object({
  idInvoice: z.coerce.number(),
});

export const listInvoicesContracts = z.object({
  idCostCenterProject: z.coerce.number(),
});

export const createInvoice = z.object({
  invoice: z.string(),
  idCostCenterProject: z.coerce.number(),
  contract: z.string(),
  documentUrl: z.string().optional(),
  createdAt: z.string().trim().optional(),
});

export const updateInvoice = z.object({
  idInvoice: z.coerce.number(),
  invoice: z.string().optional(),
  idCostCenterProject: z.coerce.number().optional(),
  contract: z.string().optional(),
  documentUrl: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  idInvoiceStatus: z.coerce.number().optional(),
});

// Export the inferred types as DTOs
export type FindAllDTO = z.infer<typeof findAll>;
export type BillingKpisDTO = z.infer<typeof billingKpis>;
export type IdInvoiceDTO = z.infer<typeof idInvoice>;
export type CreateInvoiceDTO = z.infer<typeof createInvoice>;
export type UpdateInvoiceDTO = z.infer<typeof updateInvoice>; 
export type FindInvoiceDTO = z.infer<typeof listInvoicesContracts>; 