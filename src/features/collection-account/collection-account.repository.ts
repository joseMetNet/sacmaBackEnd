import { literal, Op, Order, Transaction, WhereOptions } from "sequelize";
import { CollectionAccount } from "./collection-account.model";
import { CostCenterProject } from "../cost-center/cost-center-project.model";
import { CostCenter } from "../cost-center/cost-center.model";
import { ProjectItem } from "../cost-center/project-item.model";
import { ExpenditureType } from "../expenditure/expendityre-type.model";
import { InvoiceStatus } from "../invoice/invoice-status.model";

export class CollectionAccountRepository {
  async findById(id: number): Promise<CollectionAccount | null> {
    return await CollectionAccount.findByPk(id, {
      include: [
        { model: InvoiceStatus, required: false },
        { model: CostCenterProject, required: false },
        { model: ExpenditureType, as: "ExpenditureType", required: false },
      ],
    });
  }

  async findExpenditureTypeById(idExpenditureType: number): Promise<ExpenditureType | null> {
    return await ExpenditureType.findByPk(idExpenditureType);
  }

  async findByConsecutive(consecutive: string): Promise<CollectionAccount | null> {
    return await CollectionAccount.findOne({
      where: { consecutive },
    });
  }

  async findByCostCenterProject(idCostCenterProject: number): Promise<CollectionAccount[]> {
    return await CollectionAccount.findAll({
      where: { idCostCenterProject },
      order: [["idCollectionAccount", "DESC"]],
    });
  }

  async findMaxConsecutiveNumberByYear(year: number): Promise<number> {
    const maxVal = await CollectionAccount.max("consecutiveNumber", {
      where: { consecutiveYear: year },
    });
    const parsed = Number(maxVal);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  async findAll(
    filter: WhereOptions,
    limit: number,
    offset: number,
    sortBy?: "invoice" | "createdAt" | "status",
    sortDirection?: "ASC" | "DESC" | "asc" | "desc"
  ): Promise<{ rows: CollectionAccount[]; count: number }> {
    const direction: "ASC" | "DESC" =
      sortDirection?.toUpperCase() === "ASC" ? "ASC" : "DESC";

    let order: Order = [["idCollectionAccount", "DESC"]];
    if (sortBy === "invoice") {
      order = [
        ["consecutive", direction],
        ["idCollectionAccount", direction],
      ];
    } else if (sortBy === "createdAt") {
      order = [
        [
          literal(
            "COALESCE(CAST([CollectionAccount].[issueDate] AS DATETIME2), [CollectionAccount].[createdAt])"
          ),
          direction,
        ],
        ["idCollectionAccount", direction],
      ];
    } else if (sortBy === "status") {
      order = [
        ["idInvoiceStatus", direction],
        ["idCollectionAccount", direction],
      ];
    }

    const queryOptions: Record<string, unknown> = {
      include: [
        { model: InvoiceStatus, required: false },
        { model: CostCenterProject, required: false },
        { model: ExpenditureType, as: "ExpenditureType", required: false },
      ],
      nest: true,
      where: filter,
      distinct: true,
      order,
    };

    if (limit > 0) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    return await CollectionAccount.findAndCountAll(queryOptions);
  }

  async create(
    data: Partial<CollectionAccount>,
    transaction?: Transaction
  ): Promise<CollectionAccount> {
    return await CollectionAccount.create(data, { transaction });
  }

  async update(
    idCollectionAccount: number,
    data: Partial<CollectionAccount>,
    transaction?: Transaction
  ): Promise<[number, CollectionAccount[]]> {
    return await CollectionAccount.update(data, {
      where: { idCollectionAccount },
      returning: true,
      transaction,
    });
  }

  async delete(idCollectionAccount: number): Promise<number> {
    return await CollectionAccount.destroy({
      where: { idCollectionAccount },
    });
  }

  async findProjectWithClient(
    idCostCenterProject: number
  ): Promise<{ project: CostCenterProject; client: CostCenter | null } | null> {
    const project = await CostCenterProject.findByPk(idCostCenterProject);
    if (!project) return null;
    const client = project.idCostCenter
      ? await CostCenter.findByPk(project.idCostCenter)
      : null;
    return { project, client };
  }

  async findContractItemNames(
    idCostCenterProject: number,
    contract: string
  ): Promise<string[]> {
    const trimmed = contract.trim();
    if (!trimmed) return [];

    const items = await ProjectItem.findAll({
      where: {
        idCostCenterProject,
        contract: { [Op.like]: trimmed },
      },
      attributes: ["item"],
      order: [["idProjectItem", "ASC"]],
      raw: true,
    });

    const seen = new Set<string>();
    const names: string[] = [];
    for (const row of items as Array<{ item?: string | null }>) {
      const label = (row.item ?? "").trim();
      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        names.push(label);
      }
    }
    return names;
  }
}
