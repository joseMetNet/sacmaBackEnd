import cron from "node-cron";
import { Op, Sequelize } from "sequelize";
import { CollectionAccount } from "../features/collection-account/collection-account.model";

const PAID_COLLECTION_ACCOUNTS_SUBQUERY =
  "(SELECT idCollectionAccount FROM [mvp1].[TB_Income] WHERE idCollectionAccount IS NOT NULL)";

/**
 * Sincroniza el estado de cartera de TB_CollectionAccount con TB_Income y antigüedad,
 * replicando la lógica de src/jobs/invoice.job.ts sin modificar TB_Invoice.
 */
export async function syncCollectionAccountStatuses(): Promise<void> {
  const now = new Date();
  const threshold60 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const threshold30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // 1. Cuentas de cobro que ya tienen ingresos -> marcar como pagadas (estado 1)
  await CollectionAccount.update(
    { idInvoiceStatus: 1, updatedAt: now },
    {
      where: {
        idCollectionAccount: {
          [Op.in]: Sequelize.literal(PAID_COLLECTION_ACCOUNTS_SUBQUERY),
        },
        idInvoiceStatus: { [Op.ne]: 1 },
      },
    }
  );

  // 2. Cuentas de cobro marcadas como pagadas (1) pero sin ingresos -> volver a estado 2
  await CollectionAccount.update(
    { idInvoiceStatus: 2, updatedAt: now },
    {
      where: {
        idCollectionAccount: {
          [Op.notIn]: Sequelize.literal(PAID_COLLECTION_ACCOUNTS_SUBQUERY),
        },
        idInvoiceStatus: 1,
      },
    }
  );

  // 3. Cuentas de cobro no pagadas con más de 60 días -> estado 3
  await CollectionAccount.update(
    { idInvoiceStatus: 3, updatedAt: now },
    {
      where: {
        idInvoiceStatus: { [Op.notIn]: [1, 3] },
        createdAt: { [Op.lte]: threshold60 },
      },
    }
  );

  // 4. Cuentas de cobro no pagadas ni vencidas (>60d) con más de 30 días -> estado 2
  await CollectionAccount.update(
    { idInvoiceStatus: 2, updatedAt: now },
    {
      where: {
        idInvoiceStatus: { [Op.notIn]: [1, 2, 3] },
        createdAt: { [Op.lte]: threshold30 },
      },
    }
  );
}

cron.schedule("*/1 * * * *", async () => {
  try {
    await syncCollectionAccountStatuses();
  } catch (error) {
    console.error("Error en el job de cuentas de cobro:", error);
  }
});
