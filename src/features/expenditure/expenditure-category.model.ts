import { DataTypes, Model } from "sequelize";
import { dbConnection } from "../../config";

export class ExpenditureCategory extends Model {
  declare idExpenditureCategory: number;
  declare code: string;
  declare name: string;
  declare isActive: boolean;
}

ExpenditureCategory.init(
  {
    idExpenditureCategory: {
      type: DataTypes.SMALLINT,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize: dbConnection,
    tableName: "TB_ExpenditureCategory",
    timestamps: false,
  }
);
