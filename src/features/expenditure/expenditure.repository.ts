import { literal, Op, Order, QueryTypes } from "sequelize";
import { dbConnection } from "../../config";
import { CostCenterProject } from "../cost-center";
import { ExpenditureCategory } from "./expenditure-category.model";
import { ExpenditureItem } from "./expenditure-item.model";
import * as dtos from "./expenditure.interface";
import { Expenditure } from "./expenditure.model";
import { ExpenditureType } from "./expendityre-type.model";

export class ExpenditureRepository {
  async findAll(
    limit: number,
    offset: number,
    filter: { [key: string]: any },
    sortBy?: "idExpenditure" | "date",
    sortDirection?: "ASC" | "DESC" | "asc" | "desc"
  ) {
    const direction: "ASC" | "DESC" =
      sortDirection?.toUpperCase() === "ASC" ? "ASC" : "DESC";

    const order: Order =
      sortBy === "date"
        ? [
            [
              literal("COALESCE([Expenditure].[refundRequestDate], [Expenditure].[createdAt])"),
              direction,
            ],
            ["idExpenditure", direction],
          ]
        : [["idExpenditure", direction]];

    return Expenditure.findAndCountAll({
      include: [
        {
          model: ExpenditureType,
          required: false,  // Changed from true to false to include all records (LEFT JOIN)
        },
        {
          model: CostCenterProject,
          required: false,
        },
      ],
      distinct: true,  // Fix count when using LEFT JOIN with includes
      limit,
      offset,
      where: filter,
      order,
    });
  }

  // de dentro de este metodo se debe hacer la consulta SQL que me traiga el total de gastos por proyecto findAllValues()
  //  SELECT
  //     	te.idCostCenterProject, 
  //     	SUM(te.value) as totalValue
  //     FROM mvp1.TB_Expenditure te
  //     WHERE
  //        te.idExpenditureType IN (2, 26)
  //     GROUP BY
  // 	  te.idCostCenterProject;
  findAllValues(
  ) {
    const query = `
     SELECT distinct
    idCostCenterProject, 
    SUM(value) as totalValue
    FROM mvp1.TB_Expenditure    
    GROUP BY
    idCostCenterProject

   `;
    type result = {
      idCostCenterProject: number;
      totalValue: number;
    }
    return dbConnection.query<result>(query, {
      type: QueryTypes.SELECT,
    });
  }

  async findAllExpenditureItem(
    limit: number,
    offset: number,
    filter: { [key: string]: any }
  ) {
    return ExpenditureItem.findAndCountAll({
      include: [
        {
          model: CostCenterProject,
          required: false,
        },
      ],
      limit: limit === -1 ? undefined : limit,
      offset,
      where: filter,
    });
  }

  async findAllExpenditureCategories() {
    return ExpenditureCategory.findAll({
      where: { isActive: true },
      order: [["idExpenditureCategory", "ASC"]],
    });
  }

  async findExpenditureCategoryById(idExpenditureCategory: number) {
    return ExpenditureCategory.findByPk(idExpenditureCategory);
  }

  async findAllExpenditureType(filter?: dtos.FindAllExpenditureTypeDTO) {
    const where: { [key: string]: unknown } = {};
    if (filter?.idExpenditureCategory) {
      where.idExpenditureCategory = filter.idExpenditureCategory;
    }

    const rawCodes: string[] = [];
    if (filter?.categoryCode) {
      rawCodes.push(filter.categoryCode.trim().toUpperCase());
    }
    if (filter?.categoryCodes) {
      for (const token of filter.categoryCodes.split(",")) {
        const cleaned = token.trim().toUpperCase();
        if (cleaned) rawCodes.push(cleaned);
      }
    }
    const uniqueCodes = Array.from(new Set(rawCodes));
    const hasCodeFilter = uniqueCodes.length > 0;

    return ExpenditureType.findAll({
      where,
      include: [
        {
          model: ExpenditureCategory,
          as: "ExpenditureCategory",
          required: hasCodeFilter,
          ...(hasCodeFilter ? { where: { code: { [Op.in]: uniqueCodes } } } : {}),
        },
      ],
      order: [["idExpenditureType", "ASC"]],
    });
  }

  async findById(idExpenditure: number) {
    return Expenditure.findByPk(idExpenditure, {
      include: [
        {
          model: ExpenditureType,
          required: false,  // Changed from true to false to include all records (LEFT JOIN)
        },
        {
          model: CostCenterProject,
          required: false,
        },
      ],
    });
  }

  async findExpenditureTypeById(idExpenditureType: number) {
    return ExpenditureType.findByPk(idExpenditureType, {
      include: [
        {
          model: ExpenditureCategory,
          as: "ExpenditureCategory",
          required: false,
        },
      ],
    });
  }

  async findByIdExpenditureItem(idExpenditure: number) {
    return ExpenditureItem.findByPk(idExpenditure, {
      include: [
        {
          model: CostCenterProject,
          required: false,
        },
      ],
    });
  }

  async create(data: dtos.CreateDTO) {
    return Expenditure.create(data as any);
  }

  async updatePurchaseRequestStatus(idPurchaseRequest: number, idExpenditure: number, idPurchaseRequestStatus = 2) {
    const query = `
      UPDATE [mvp1].[TB_PurchaseRequest]
      SET idPurchaseRequestStatus = :idPurchaseRequestStatus,
          idExpenditure = :idExpenditure
      WHERE idPurchaseRequest = :idPurchaseRequest
    `;

    return dbConnection.query(query, {
      replacements: {
        idPurchaseRequest,
        idExpenditure,
        idPurchaseRequestStatus,
      },
      type: QueryTypes.UPDATE,
    });
  }

  async createExpenditureItem(data: dtos.CreateExpenditureItemDTO
  ) {
    return ExpenditureItem.create(data as any);
  }

  async createExpenditureType(data: dtos.CreateExpenditureTypeDTO) {
    const created = await ExpenditureType.create(data as any);
    return (await this.findExpenditureTypeById(created.idExpenditureType)) ?? created;
  }

}