import { Invoice } from "./invoice.model";
import { InvoiceStatus } from "./invoice-status.model";
import { CostCenterProject } from "../cost-center/cost-center-project.model";
import { InvoiceProjectItem } from "./invoice-project-item.model";
import { isPipelineLike } from "@azure/storage-blob";
import { dbConnection } from "../../config";
import { literal, Op, QueryTypes, WhereOptions } from "sequelize";

export class InvoiceRepository {
  constructor() { }

  private buildRevenueCenterAnyTableSql = (alias: string): string => `
    (
      SELECT idRevenueCenter, idCostCenterProject, idQuotation, name
      FROM mvp1.TB_RevenueCenter
      UNION ALL
      SELECT idRevenueCenter, idCostCenterProject, idQuotation, name
      FROM mvp1.TB_RevenueCenter_Inactive
      UNION ALL
      SELECT idRevenueCenter, idCostCenterProject, idQuotation, name
      FROM mvp1.TB_RevenueCenter_RetentionGuarantee
      UNION ALL
      SELECT idRevenueCenter, idCostCenterProject, idQuotation, name
      FROM mvp1.TB_RevenueCenter_Liquidation
    ) ${alias}
  `;

  async findById(id: number): Promise<Invoice | null> {
    return await Invoice.findByPk(id, {
      include: [
        {
          model: InvoiceStatus,
          required: false
        },
        {
          model: CostCenterProject,
          required: false,
        }
      ]
    });
  }

  async findAll(
    filter: WhereOptions,
    limit: number,
    offset: number,
    sortBy?: "invoice" | "createdAt" | "status",
    sortDirection?: "ASC" | "DESC" | "asc" | "desc"
  ): Promise<{ rows: Invoice[], count: number }> {
    const direction: "ASC" | "DESC" =
      sortDirection?.toUpperCase() === "ASC" ? "ASC" : "DESC";

    let order: any = [["idInvoice", "DESC"]];
    if (sortBy === "invoice") {
      order = [["invoice", direction], ["idInvoice", direction]];
    } else if (sortBy === "createdAt") {
      order = [["createdAt", direction], ["idInvoice", direction]];
    } else if (sortBy === "status") {
      order = [["idInvoiceStatus", direction], ["idInvoice", direction]];
    }

    const queryOptions: any = {
      include: [{ all: true }],
      nest: true,
      where: filter,
      distinct: true,
      order
    };

    if (limit > 0) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const invoice = await Invoice.findAndCountAll(queryOptions);
    return invoice;
  }
  async findAllByRenueveCenter(
    filter: { [key: string]: any },
    limit: number,
    offset: number
  ): Promise<{ rows: Invoice[], count: number }> {
    const queryOptions: any = {
      include: [{ all: true }],
      nest: true,
      where: filter,
      distinct: true,
      order: [["idInvoice", "ASC"]]
    };

    if (limit > 0) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const invoice = await Invoice.findAndCountAll(queryOptions);
    return invoice;
  }

  async create(invoiceData: Partial<Invoice>): Promise<Invoice> {
    return await Invoice.create(invoiceData);
  }

  async update(invoiceData: Partial<Invoice>): Promise<[number, Invoice[]]> {
    return await Invoice.update(invoiceData, {
      where: { idInvoice: invoiceData.idInvoice },
      returning: true
    });
  }

  async delete(id: number): Promise<number> {
    return await Invoice.destroy({
      where: { idInvoice: id }
    });
  }

  async findAllInvoiceStatus(): Promise<InvoiceStatus[]> {
    return await InvoiceStatus.findAll();
  }

  // Method to create an invoice project item
  async createInvoiceProjectItem(invoiceProjectItemData: Partial<InvoiceProjectItem>): Promise<InvoiceProjectItem> {
    return await InvoiceProjectItem.create(invoiceProjectItemData);
  }

  // Find all invoice project items
  async findAllInvoiceProjectItems(filter?: { [key: string]: any }): Promise<InvoiceProjectItem[]> {
    if (filter) {
      return await InvoiceProjectItem.findAll({ where: filter });
    }
    return await InvoiceProjectItem.findAll();
  }

  // Method to delete invoice project items by invoice ID
  async deleteInvoiceProjectItemsByInvoiceId(idInvoice: number): Promise<number> {
    return await InvoiceProjectItem.destroy({
      where: { idInvoice: idInvoice }
    });
  }

  async updateInvoiceProjectItem(invoiceProjectItemData: Partial<InvoiceProjectItem>): Promise<[number, InvoiceProjectItem[]]> {
    return await InvoiceProjectItem.update(invoiceProjectItemData, {
      where: { idInvoiceProjectItem: invoiceProjectItemData.idInvoiceProjectItem },
      returning: true
    });
  }

  async deleteInvoiceProjectItem(idInvoiceProjectItem: number): Promise<number> {
    return await InvoiceProjectItem.destroy({
      where: { idInvoiceProjectItem: idInvoiceProjectItem }
    });
  }

  // bulk create invoice project items
  async bulkCreate(invoiceProjectItems: Partial<InvoiceProjectItem>[]): Promise<InvoiceProjectItem[]> {
    return await InvoiceProjectItem.bulkCreate(invoiceProjectItems);
  }


  findAllTotalsByRevenueCenters = async () => {
    const revenueCenterSource = this.buildRevenueCenterAnyTableSql("rc");

    const query = `
    SELECT
       rc.idRevenueCenter,
       SUM(ISNULL(invItem.invoicedQuantity, 0) * CAST(pi.unitPrice AS FLOAT)) AS totalAcumulado
    FROM ${revenueCenterSource}
    JOIN mvp1.TB_ProjectItem pi ON rc.idCostCenterProject = pi.idCostCenterProject
    LEFT JOIN mvp1.TB_InvoiceProjectItem invItem ON pi.idProjectItem = invItem.idProjectItem
    LEFT JOIN mvp1.TB_Invoice i ON invItem.idInvoice = i.idInvoice
    GROUP BY rc.idRevenueCenter;
  `;

    type result = {
      idRevenueCenter: number;
      totalAcumulado: number;
    };

    return dbConnection.query<result>(query, { type: QueryTypes.SELECT });
  };

  findAllTotalsByRevenueCenter() {
    const revenueCenterSource = this.buildRevenueCenterAnyTableSql("rc");

    const query = `
    SELECT
       rc.idRevenueCenter,
       SUM(ISNULL(invItem.invoicedQuantity, 0) * CAST(pi.unitPrice AS FLOAT)) AS totalAcumulado
    FROM ${revenueCenterSource}
    INNER JOIN mvp1.TB_ProjectItem pi ON rc.idCostCenterProject = pi.idCostCenterProject
    INNER JOIN mvp1.TB_InvoiceProjectItem invItem ON pi.idProjectItem = invItem.idProjectItem
    INNER JOIN mvp1.TB_Invoice i ON invItem.idInvoice = i.idInvoice
    GROUP BY rc.idRevenueCenter;`;

    type result = {
      idRevenueCenter: number;
      totalAcumulado: number;
    };

    return dbConnection.query<result>(query, { type: QueryTypes.SELECT });
  };

  async findProjectInvioices(idCostCenterProject: number): Promise<Invoice[]> {
    const invoicesItems = await Invoice.findAll({
      where: {
        idCostCenterProject: idCostCenterProject,
        // idInvoiceStatus: {
        //   [Op.ne]: 1, // ✅ excluir facturas con estado 1
        // },
        // invoice: {
        //   [Op.ne]: null
        // }
      },
      // attributes: [[literal("TRIM(invoice)"), "invoice"]],
      // group: ["invoice"],
      // raw: true
    });
    return invoicesItems;
  }

  async getBillingKpis(params: {
    currentYear: number;
    currentMonth: number;
    previousYear: number;
    previousMonth: number | null;
    idCostCenterProject?: number;
  }): Promise<{
    registeredInvoicesCount: number;
    currentMonthBilling: number;
    currentMonthCount: number;
    previousMonthBilling: number;
    previousMonthCount: number;
    annualBilling: number;
    annualCount: number;
    minYear: number | null;
    maxYear: number | null;
  }> {
    const projectFilterSql =
      params.idCostCenterProject !== undefined
        ? "WHERE i.idCostCenterProject = :idCostCenterProject"
        : "";

    const previousPeriodCondition =
      params.previousMonth !== null
        ? "YEAR(createdAt) = :previousYear AND MONTH(createdAt) = :previousMonth"
        : "YEAR(createdAt) = :previousYear";

    const query = `
      WITH InvoiceTotals AS (
        SELECT
          i.idInvoice,
          i.createdAt,
          ISNULL(
            SUM(
              ISNULL(CAST(invItem.invoicedQuantity AS FLOAT), 0) *
              ISNULL(CAST(pi.unitPrice AS FLOAT), 0)
            ),
            0
          ) AS invoiceTotal
        FROM mvp1.TB_Invoice i
        LEFT JOIN mvp1.TB_InvoiceProjectItem invItem
          ON invItem.idInvoice = i.idInvoice
         AND invItem.contract = i.contract
        LEFT JOIN mvp1.TB_ProjectItem pi
          ON pi.idProjectItem = invItem.idProjectItem
         AND pi.contract = i.contract
        ${projectFilterSql}
        GROUP BY i.idInvoice, i.createdAt
      )
      SELECT
        COUNT(*) AS registeredInvoicesCount,
        ISNULL(SUM(CASE WHEN YEAR(createdAt) = :currentYear AND MONTH(createdAt) = :currentMonth THEN invoiceTotal ELSE 0 END), 0) AS currentMonthBilling,
        ISNULL(SUM(CASE WHEN YEAR(createdAt) = :currentYear AND MONTH(createdAt) = :currentMonth THEN 1 ELSE 0 END), 0) AS currentMonthCount,
        ISNULL(SUM(CASE WHEN ${previousPeriodCondition} THEN invoiceTotal ELSE 0 END), 0) AS previousMonthBilling,
        ISNULL(SUM(CASE WHEN ${previousPeriodCondition} THEN 1 ELSE 0 END), 0) AS previousMonthCount,
        ISNULL(SUM(CASE WHEN YEAR(createdAt) = :currentYear THEN invoiceTotal ELSE 0 END), 0) AS annualBilling,
        ISNULL(SUM(CASE WHEN YEAR(createdAt) = :currentYear THEN 1 ELSE 0 END), 0) AS annualCount,
        MIN(YEAR(createdAt)) AS minYear,
        MAX(YEAR(createdAt)) AS maxYear
      FROM InvoiceTotals;
    `;

    type KpiRow = {
      registeredInvoicesCount: number;
      currentMonthBilling: number;
      currentMonthCount: number;
      previousMonthBilling: number;
      previousMonthCount: number;
      annualBilling: number;
      annualCount: number;
      minYear: number | null;
      maxYear: number | null;
    };

    const [row] = await dbConnection.query<KpiRow>(query, {
      replacements: {
        currentYear: params.currentYear,
        currentMonth: params.currentMonth,
        previousYear: params.previousYear,
        ...(params.previousMonth !== null
          ? { previousMonth: params.previousMonth }
          : {}),
        ...(params.idCostCenterProject !== undefined
          ? { idCostCenterProject: params.idCostCenterProject }
          : {}),
      },
      type: QueryTypes.SELECT,
    });

    const parsedMinYear = row?.minYear != null ? Number(row.minYear) : null;
    const parsedMaxYear = row?.maxYear != null ? Number(row.maxYear) : null;

    return {
      registeredInvoicesCount: Number(row?.registeredInvoicesCount ?? 0),
      currentMonthBilling: Number(row?.currentMonthBilling ?? 0),
      currentMonthCount: Number(row?.currentMonthCount ?? 0),
      previousMonthBilling: Number(row?.previousMonthBilling ?? 0),
      previousMonthCount: Number(row?.previousMonthCount ?? 0),
      annualBilling: Number(row?.annualBilling ?? 0),
      annualCount: Number(row?.annualCount ?? 0),
      minYear: parsedMinYear && Number.isFinite(parsedMinYear) ? parsedMinYear : null,
      maxYear: parsedMaxYear && Number.isFinite(parsedMaxYear) ? parsedMaxYear : null,
    };
  }

  // async deleteCostCenterProject(id: number): Promise<number> {
  //   return await CostCenterProject.destroy({
  //     where: { idCostCenterProject: id }
  //   });
  // }

}