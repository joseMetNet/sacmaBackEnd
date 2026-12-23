export interface CollectionAccountPdfInput {
  consecutive: string;
  date: Date;
  client: string;
  nit: string;
  contract?: string | null;
  project: string;
  city?: string | null;
  advance: number;
  percentage?: number | string | null;
  conceptType?: string | null;
  itemNames?: string | null;
}

export interface NextConsecutiveResult {
  consecutive: string;
  consecutiveNumber: number;
  consecutiveYear: number;
}
