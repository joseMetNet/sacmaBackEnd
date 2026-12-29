export interface FindAllDTO {
  page?: number;
  pageSize?: number;
  idExpenditureType?: number;
  consecutive?: string;
  idCostCenterProject?: number;
  month?: number;
  year?: number;
  sortBy?: "idExpenditure" | "date";
  sortDirection?: "ASC" | "DESC" | "asc" | "desc";
}

export interface FindAllExpenditureItemDTO {
  page?: number;
  pageSize?: number;
  idExpenditure: number;
  idExpentitureType?: number;
  idCostCenterProject?: number;
  consecutive?: string;
}

export interface CreateDTO {
  idExpenditureType: number;
  idCostCenterProject?: number;
  idSupplier?: number;
  idPurchaseRequest?: number;
  description: string;
  value: string;
  documentUrl?: string;
  refundRequestDate?: string;
  fromDate?: string;
  toDate?: string;
  createdAt?: string;
  orderNumber?: string;
}

export interface CreateExpenditureItemDTO {
  idExpenditure: number;
  idCostCenterProject?: number;
  value: string;
  description: string;
  createdAt?: string;
}

export interface FindAllExpenditureTypeDTO {
  idExpenditureCategory?: number;
  categoryCode?: string;
  categoryCodes?: string;
}

export interface CreateExpenditureTypeDTO {
  expenditureType: string;
  idExpenditureCategory?: number | null;
}

export interface UpdateExpenditureTypeDTO {
  idExpenditureType: number;
  expenditureType: string;
  idExpenditureCategory?: number | null;
}

export interface UpdateDTO {
  idExpenditure: number;
  idExpenditureType?: number;
  idCostCenterProject?: number;
  idSupplier?: number;
  idPurchaseRequest?: number;
  description?: string;
  value?: string;
  documentUrl?: string;
  refundRequestDate?: string;
  fromDate?: string;
  toDate?: string;
  orderNumber?: string;
}

export interface UpdateExpenditureItemDTO {
  idExpenditureItem: number;
  idExpenditure?: number;
  idCostCenterProject?: number;
  value?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}