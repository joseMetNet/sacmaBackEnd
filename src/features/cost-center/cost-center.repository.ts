import { InvoiceProjectItem } from "../invoice/invoice-project-item.model";
import { Quotation } from "../quotation/quotation.model";
import { CostCenterContact } from "./cost-center-contact.model";
import { CostCenterProject } from "./cost-center-project.model";
import { CostCenter } from "./cost-center.model";
import { ProjectDocument } from "./project-document.model";
import { ProjectItem } from "./project-item.model";
import { dbConnection } from "../../config";
import { literal, Op, QueryTypes } from "sequelize";

export class CostCenterRepository {

  async findById(id: number): Promise<CostCenter | null> {
    return await CostCenter.findByPk(id, { include: [{ all: true }] });
  }

  async findCostCenterContactById(id: number): Promise<CostCenterContact | null> {
    return await CostCenterContact.findByPk(id, { include: [{ all: true }] });
  }

  async findCostCenterProjectById(id: number): Promise<CostCenterProject | null> {
    return await CostCenterProject.findByPk(id, { include: [{ all: true }] });
  }

  async findProjectItemById(id: number): Promise<ProjectItem | null> {
    return await ProjectItem.findByPk(id, { include: [{ all: true }] });
  }

  async findProjectDocumentById(id: number): Promise<ProjectDocument | null> {
    return await ProjectDocument.findByPk(id, { include: [{ all: true }] });
  }

  async findAllAndSearch(
    filter: { [key: string]: any },
    limit: number, offset: number
  ): Promise<{ rows: CostCenter[], count: number }> {
    const costCenter = await CostCenter.findAndCountAll({
      include: [{ all: true }],
      nest: true,
      where: filter,
      limit,
      offset,
      distinct: true,
      order: [["idCostCenter", "DESC"]]
    });
    return costCenter;
  }

  async findAllAndSearchCostCenterContact(
    filter: { [key: string]: any },
    limit: number, offset: number
  ): Promise<{ rows: CostCenterContact[], count: number }> {
    const costCenterContact = await CostCenterContact.findAndCountAll({
      include: [{ all: true }],
      nest: true,
      where: filter,
      limit,
      offset,
      distinct: true,
      order: [["idCostCenterContact", "DESC"]]
    });
    return costCenterContact;
  }

  async findClients(): Promise<CostCenter[]> {
    return await CostCenter.findAll({
      attributes: ["name"],
      include: [
        {
          model: CostCenterProject,
          required: true,
          attributes: ["idCostCenterProject"]
        }
      ],
      nest: true
    });
  }

  async findAllProjectItem(
    filter: { [key: string]: any },
    limit: number, offset: number
  ): Promise<{ rows: ProjectItem[], count: number }> {
    const queryOptions: any = {
      include: [{ all: true }],
      // include: [
      //   {
      //     model: Quotation,
      //     required: false,
      //   }

      // ],
      where: filter,
      nest: true,
      distinct: true,
      order: [["idProjectItem", "ASC"]],
    };

    // Only apply pagination if limit is greater than 0Quotation
    if (limit > 0) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const projectItem = await ProjectItem.findAndCountAll(queryOptions);
    return projectItem;
  }

  async findProjectContracts(idCostCenterProject: number): Promise<ProjectItem[]> {
    const projectItems = await ProjectItem.findAll({
      where: {
        idCostCenterProject,
        contract: {
          [Op.ne]: null
        }
      },
      attributes: [[literal("TRIM(contract)"), "contract"]],
      group: ["contract"],
      raw: true
    });
    return projectItems;
  }

  async findAllAndSearchCostCenterProject(
    filter: { [key: string]: any },
    limit: number, offset: number
  ): Promise<{ rows: CostCenterProject[], count: number }> {
    const costCenterProject = await CostCenterProject.findAndCountAll({
      include: [{ all: true }],
      nest: true,
      where: filter,
      limit,
      offset,
      distinct: true,
      order: [["idCostCenterProject", "DESC"]]
    });
    return costCenterProject;
  }

  async findAll():
    Promise<{ rows: CostCenter[], count: number }> {
    const costCenter = await CostCenter.findAndCountAll({
      include: [{ all: true }],
      nest: true,
      distinct: true,
      order: [["idCostCenter", "DESC"]]
    });
    return costCenter;
  }

  async findAllCostCenterContact():
    Promise<{ rows: CostCenterContact[], count: number }> {
    const costCenterContact = await CostCenterContact.findAndCountAll({
      include: [{ all: true }],
      nest: true,
      distinct: true,
      order: [["idCostCenterContact", "DESC"]]
    });
    return costCenterContact;
  }

  async findAllCostCenterProject(
    filter: { [key: string]: any } = {}
  ): Promise<{ rows: CostCenterProject[], count: number }> {
    const costCenterProject = await CostCenterProject.findAndCountAll({
      include: [{ all: true }],
      nest: true,
      where: filter,
      distinct: true,
      order: [["idCostCenterProject", "DESC"]]
    });
    return costCenterProject;
  }

  async findAllActiveCostCenterProject(
    filters?: { idCostCenter?: number; name?: string; location?: string; address?: string; phone?: string },
    limit?: number,
    offset?: number
  ): Promise<{ rows: Record<string, unknown>[]; count: number }> {
    const whereClauses: string[] = ["r.idRevenueCenterStatus = 1"];
    const replacements: Record<string, unknown> = {};

    if (filters?.idCostCenter !== undefined) {
      whereClauses.push("cp.idCostCenter = :idCostCenter");
      replacements.idCostCenter = filters.idCostCenter;
    }
    if (filters?.name) {
      whereClauses.push("cp.name LIKE :name");
      replacements.name = `%${filters.name}%`;
    }
    if (filters?.location) {
      whereClauses.push("cp.location LIKE :location");
      replacements.location = `%${filters.location}%`;
    }
    if (filters?.address) {
      whereClauses.push("cp.address LIKE :address");
      replacements.address = `%${filters.address}%`;
    }
    if (filters?.phone) {
      whereClauses.push("cp.phone LIKE :phone");
      replacements.phone = `%${filters.phone}%`;
    }

    const whereSql = whereClauses.join(" AND ");
    const baseFrom = `
      FROM [mvp1].[TB_CostCenterProject] AS cp
      INNER JOIN [mvp1].[TB_RevenueCenter] AS r
        ON r.idCostCenterProject = cp.idCostCenterProject
      WHERE ${whereSql}
    `;

    const paginationSql =
      limit !== undefined && limit > 0 && offset !== undefined
        ? "OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY"
        : "";

    if (paginationSql) {
      replacements.offset = offset;
      replacements.limit = limit;
    }

    const rows = await dbConnection.query<Record<string, unknown>>(
      `
        SELECT DISTINCT
          cp.idCostCenterProject,
          cp.idCostCenter,
          cp.name,
          cp.address,
          cp.location,
          r.idRevenueCenterStatus
        ${baseFrom}
        ORDER BY cp.idCostCenterProject DESC
        ${paginationSql}
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      }
    );

    const countResult = await dbConnection.query<{ total: number }>(
      `
        SELECT COUNT(DISTINCT cp.idCostCenterProject) AS total
        ${baseFrom}
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      }
    );

    return {
      rows,
      count: Number(countResult[0]?.total ?? rows.length),
    };
  }

  async findAllActiveCostCenterProjectForInvoice(
    filters?: {
      includeCostCenterId?: number;
      idCostCenter?: number;
      name?: string;
      location?: string;
      address?: string;
      phone?: string;
    },
    limit?: number,
    offset?: number
  ): Promise<{ rows: Record<string, unknown>[]; count: number }> {
    const includeCostCenterId = filters?.includeCostCenterId ?? 22;
    const whereClauses: string[] = [
      "(r.idRevenueCenterStatus = 1 OR cp.idCostCenter = :includeCostCenterId)",
    ];
    const replacements: Record<string, unknown> = {
      includeCostCenterId,
    };

    if (filters?.idCostCenter !== undefined) {
      whereClauses.push("cp.idCostCenter = :idCostCenter");
      replacements.idCostCenter = filters.idCostCenter;
    }
    if (filters?.name) {
      whereClauses.push("cp.name LIKE :name");
      replacements.name = `%${filters.name}%`;
    }
    if (filters?.location) {
      whereClauses.push("cp.location LIKE :location");
      replacements.location = `%${filters.location}%`;
    }
    if (filters?.address) {
      whereClauses.push("cp.address LIKE :address");
      replacements.address = `%${filters.address}%`;
    }
    if (filters?.phone) {
      whereClauses.push("cp.phone LIKE :phone");
      replacements.phone = `%${filters.phone}%`;
    }

    const whereSql = whereClauses.join(" AND ");
    const baseFrom = `
      FROM [mvp1].[TB_CostCenterProject] AS cp
      LEFT JOIN [mvp1].[TB_RevenueCenter] AS r
        ON r.idCostCenterProject = cp.idCostCenterProject
       AND r.idRevenueCenterStatus = 1
      WHERE ${whereSql}
    `;

    const paginationSql =
      limit !== undefined && limit > 0 && offset !== undefined
        ? "OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY"
        : "";

    if (paginationSql) {
      replacements.offset = offset;
      replacements.limit = limit;
    }

    const rows = await dbConnection.query<Record<string, unknown>>(
      `
        SELECT DISTINCT
          cp.idCostCenterProject,
          cp.idCostCenter,
          cp.name,
          cp.address,
          cp.location,
          r.idRevenueCenterStatus
        ${baseFrom}
        ORDER BY cp.idCostCenterProject DESC
        ${paginationSql}
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      }
    );

    const countResult = await dbConnection.query<{ total: number }>(
      `
        SELECT COUNT(DISTINCT cp.idCostCenterProject) AS total
        ${baseFrom}
      `,
      {
        replacements,
        type: QueryTypes.SELECT,
      }
    );

    return {
      rows,
      count: Number(countResult[0]?.total ?? rows.length),
    };
  }

  async findAllProjectDocument(
    filter: { [key: string]: any },
    limit: number, offset: number
  ): Promise<{ rows: any[], count: number }> {
    return await ProjectDocument.findAndCountAll({
      include: [{ all: true }],
      where: filter ?? undefined,
      limit: limit ?? undefined,
      offset: offset ?? undefined,
      distinct: true,
      order: [["idProjectDocument", "DESC"]]
    });
  }

  async update(costCenterData: Partial<CostCenter>): Promise<[number, CostCenter[]]> {
    return await CostCenter.update(costCenterData, {
      where: { idCostCenter: costCenterData.idCostCenter },
      returning: true
    });
  }

  async updateCostCenterContact(request: Partial<CostCenterContact>): Promise<[number, CostCenterContact[]]> {
    return await CostCenterContact.update(request, {
      where: { idCostCenterContact: request.idCostCenterContact },
      returning: true
    });
  }

  async updateCostCenterProject(costCenterProjectData: Partial<CostCenterProject>): Promise<[number, CostCenterProject[]]> {
    return await CostCenterProject.update(costCenterProjectData, {
      where: { idCostCenterProject: costCenterProjectData.idCostCenterProject },
      returning: true
    });
  }

  async updateProjectItem(projectItemData: Partial<ProjectItem>): Promise<[number, ProjectItem[]]> {
    return await ProjectItem.update(projectItemData, {
      where: { idProjectItem: projectItemData.idProjectItem },
      returning: true
    });
  }

  async updateProjectItems(projectItemsData: Partial<ProjectItem>[]): Promise<ProjectItem[]> {
    const updatedItems: ProjectItem[] = [];
    for (const item of projectItemsData) {
      await ProjectItem.update(
        { invoicedQuantity: item.invoicedQuantity },
        {
          where: { idProjectItem: item.idProjectItem },
        }
      );
      const updated = await ProjectItem.findAll({
        where: { idProjectItem: item.idProjectItem }
      });
      updatedItems.push(...updated);
    }
    return updatedItems;
  }

  async upsertInvoiceProjectItems(invoiceProjectItems: Partial<InvoiceProjectItem>[]): Promise<InvoiceProjectItem[]> {
    const updatedItems: InvoiceProjectItem[] = [];

    for (const item of invoiceProjectItems) {
      await InvoiceProjectItem.update(
        { invoicedQuantity: item.invoicedQuantity },
        {
          where: {
            idInvoice: item.idInvoice, idProjectItem: item.idProjectItem, contract: item.contract
          },
          returning: true
        }
      );
      const updated = await InvoiceProjectItem.findAll({
        where: {
          idInvoice: item.idInvoice, idProjectItem: item.idProjectItem, contract: item.contract
        }
      });
      if (updated.length > 0) {
        updatedItems.push(...updated);
      }
    }

    return updatedItems;
  }

  async upsertInvoiceProjectItemsTESTS(invoiceProjectItems: Partial<InvoiceProjectItem>[]): Promise<InvoiceProjectItem[]> {
    const updatedItems: InvoiceProjectItem[] = [];

    for (const item of invoiceProjectItems) {
      // Sequelize upsert: crea si no existe, actualiza si ya existe
      const [record] = await InvoiceProjectItem.upsert(
        {
          idInvoice: item.idInvoice,
          idProjectItem: item.idProjectItem,
          contract: item.contract,
          invoicedQuantity: item.invoicedQuantity
        },
        {
          returning: true // ⚠️ PostgreSQL/SQLite: devuelve el registro, MySQL: no siempre lo devuelve
        }
      );

      // Para motores que no soportan "returning" (ej: MySQL), record puede venir vacío
      if (!record) {
        const fetched = await InvoiceProjectItem.findOne({
          where: {
            idInvoice: item.idInvoice,
            idProjectItem: item.idProjectItem,
            contract: item.contract
          }
        });
        if (fetched) updatedItems.push(fetched);
      } else {
        updatedItems.push(record);
      }
    }

    return updatedItems;
  }


  async setInvoicedQuantityToNull(data: { projectItemId: number, contract: string }[]): Promise<ProjectItem[]> {
    const updatedItems: ProjectItem[] = [];

    for (const item of data) {
      await ProjectItem.update(
        { invoicedQuantity: null },
        {
          where: {
            idProjectItem: item.projectItemId,
            contract: item.contract
          }
        }
      );
      const updated = await ProjectItem.findAll({
        where: {
          idProjectItem: item.projectItemId,
          contract: item.contract
        }
      });
      updatedItems.push(...updated);
    }

    return updatedItems;
  }

  async create(costCenterData: Partial<CostCenter>): Promise<CostCenter> {
    return await CostCenter.create(costCenterData);
  }

  async createCostCenterContact(request: Partial<CostCenterContact>): Promise<CostCenterContact> {
    return await CostCenterContact.create(request);
  }

  async createCostCenterProject(costCenterProjectData: Partial<CostCenterProject>): Promise<CostCenterProject> {
    return await CostCenterProject.create(costCenterProjectData);
  }

  async createProjectItem(projectItemData: Partial<ProjectItem>): Promise<ProjectItem> {
    return await ProjectItem.create(projectItemData);
  }

  async createProjectDocument(projectDocumentData: Partial<ProjectDocument>): Promise<ProjectDocument> {
    return await ProjectDocument.create(projectDocumentData);
  }

  async delete(id: number): Promise<number> {
    return await CostCenter.destroy({
      where: { idCostCenter: id }
    });
  }

  async deleteCostCenterContact(id: number): Promise<number> {
    return await CostCenterContact.destroy({
      where: { idCostCenterContact: id }
    });
  }

  async deleteCostCenterProject(id: number): Promise<number> {
    return await CostCenterProject.destroy({
      where: { idCostCenterProject: id }
    });
  }

  async deleteProjectItem(id: number): Promise<number> {
    return await ProjectItem.destroy({
      where: { idProjectItem: id }
    });
  }

  async deleteProjectDocument(id: number): Promise<number> {
    return await ProjectDocument.destroy({
      where: { idProjectDocument: id }
    });
  }
}