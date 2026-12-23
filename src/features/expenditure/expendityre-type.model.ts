import { DataTypes, Model } from "sequelize";
import { dbConnection } from "../../config";
import type { ExpenditureCategory } from "./expenditure-category.model";

export class ExpenditureType extends Model {
  declare idExpenditureType: number;
  declare expenditureType: string;
  declare idExpenditureCategory: number | null;
  declare ExpenditureCategory?: ExpenditureCategory | null;
}

ExpenditureType.init(
  {
    idExpenditureType: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    expenditureType: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    idExpenditureCategory: {
      type: DataTypes.SMALLINT,
      allowNull: true,
    },
  },
  {
    sequelize: dbConnection,
    tableName: "TB_ExpenditureType",
    timestamps: false,
  }
);

// Relaciones - se configuran en el archivo de inicialización para evitar dependencias circulares