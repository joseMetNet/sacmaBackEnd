import { DataTypes, Model } from "sequelize";
import { dbConnection } from "../../config";
import { CostCenterProject } from "../cost-center/cost-center-project.model";
import { ExpenditureType } from "../expenditure/expendityre-type.model";
import { InvoiceStatus } from "../invoice/invoice-status.model";

export class CollectionAccount extends Model {
  declare idCollectionAccount: number;
  declare idExpenditureType: number | null;
  declare consecutive: string;
  declare consecutiveNumber: number | null;
  declare consecutiveYear: number | null;
  declare issueDate: string | null;
  declare idCostCenterProject: number;
  declare contract: string | null;
  declare client: string | null;
  declare nit: string | null;
  declare project: string | null;
  declare advance: number;
  declare percentage: string | null;
  declare itemNames: string | null;
  declare idInvoiceStatus: number;
  declare idUser: number | null;
  declare documentUrl: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare ExpenditureType?: ExpenditureType | null;
}

CollectionAccount.init(
  {
    idCollectionAccount: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    idExpenditureType: {
      type: DataTypes.SMALLINT,
      allowNull: true,
    },
    consecutive: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    consecutiveNumber: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    consecutiveYear: {
      type: DataTypes.SMALLINT,
      allowNull: true,
    },
    issueDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    idCostCenterProject: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    contract: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    client: {
      type: DataTypes.STRING(128),
      allowNull: true,
    },
    nit: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    project: {
      type: DataTypes.STRING(128),
      allowNull: true,
    },
    advance: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
    },
    percentage: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    itemNames: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    idInvoiceStatus: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 2,
    },
    idUser: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    documentUrl: {
      type: DataTypes.STRING(256),
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize: dbConnection,
    tableName: "TB_CollectionAccount",
    timestamps: false,
  }
);

CollectionAccount.hasOne(CostCenterProject, {
  foreignKey: "idCostCenterProject",
  sourceKey: "idCostCenterProject",
});

CollectionAccount.hasOne(InvoiceStatus, {
  foreignKey: "idInvoiceStatus",
  sourceKey: "idInvoiceStatus",
});

CollectionAccount.belongsTo(ExpenditureType, {
  foreignKey: "idExpenditureType",
  targetKey: "idExpenditureType",
  as: "ExpenditureType",
});
