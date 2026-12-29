import { Application, Router } from "express";
import { verifyToken } from "../../middlewares";
import { CollectionAccountController } from "./collection-account.controller";
import { CollectionAccountRepository } from "./collection-account.repository";
import { CollectionAccountService } from "./collection-account.service";

export function collectionAccountRoutes(app: Application): void {
  const router: Router = Router();
  const repository = new CollectionAccountRepository();
  const service = new CollectionAccountService(repository);
  const controller = new CollectionAccountController(service);

  router.get(
    "/v1/list-collection-account-by-idCostcenterProject/:idCostCenterProject",
    [verifyToken],
    controller.listByProject
  );
  router.get("/v1/collection-account", [verifyToken], controller.findAll);
  router.get(
    "/v1/collection-account/next-consecutive",
    [verifyToken],
    controller.getNextConsecutive
  );
  router.get(
    "/v1/collection-account/:idCollectionAccount",
    [verifyToken],
    controller.findById
  );

  router.post("/v1/collection-account", [verifyToken], controller.create);
  router.patch("/v1/collection-account", [verifyToken], controller.update);
  router.delete(
    "/v1/collection-account/:idCollectionAccount",
    [verifyToken],
    controller.delete
  );

  app.use("/api/", router);
}

/**
 * @openapi
 * /v1/list-collection-account-by-idCostcenterProject/{idCostCenterProject}:
 *   get:
 *     tags: [CollectionAccount]
 *     summary: List collection accounts by cost center project
 *     parameters:
 *       - in: path
 *         name: idCostCenterProject
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of collection accounts for the project
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/collection-account:
 *   get:
 *     tags: [CollectionAccount]
 *     summary: List collection accounts
 *     description: Paginated list of collection accounts stored in mvp1.TB_CollectionAccount
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *       - in: query
 *         name: idCostCenterProject
 *         schema:
 *           type: integer
 *       - in: query
 *         name: idInvoiceStatus
 *         schema:
 *           type: integer
 *       - in: query
 *         name: consecutive
 *         schema:
 *           type: string
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of collection accounts
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/collection-account/next-consecutive:
 *   get:
 *     tags: [CollectionAccount]
 *     summary: Get next suggested consecutive number
 *     description: Computes the next annual consecutive code (NNN-YYYY) for TB_CollectionAccount
 *     responses:
 *       200:
 *         description: Next consecutive payload
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/collection-account/{idCollectionAccount}:
 *   get:
 *     tags: [CollectionAccount]
 *     summary: Find collection account by ID
 *     parameters:
 *       - in: path
 *         name: idCollectionAccount
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Collection account detail
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/collection-account:
 *   post:
 *     tags: [CollectionAccount]
 *     summary: Create collection account and generate PDF automatically
 *     description: >
 *       Creates a new collection account in mvp1.TB_CollectionAccount, resolves client/NIT/project
 *       and contract item names from DB, generates the corporate PDF, uploads it to Azure Blob Storage
 *       and persists documentUrl.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idCostCenterProject
 *               - advance
 *             properties:
 *               idExpenditureType:
 *                 type: integer
 *                 example: 63
 *               consecutive:
 *                 type: string
 *                 example: "063-2026"
 *               issueDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-21"
 *               idCostCenterProject:
 *                 type: integer
 *               contract:
 *                 type: string
 *                 example: "CO-132091"
 *               client:
 *                 type: string
 *                 example: "AMARILO S.A.S."
 *               nit:
 *                 type: string
 *                 example: "800.185.295-1"
 *               advance:
 *                 type: number
 *                 example: 83239714.71
 *               percentage:
 *                 type: number
 *                 example: 20
 *               itemNames:
 *                 type: string
 *               idInvoiceStatus:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Collection account created with generated PDF URL
 *       400:
 *         description: Validation or duplicate consecutive error
 *       404:
 *         description: Project not found
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/collection-account:
 *   patch:
 *     tags: [CollectionAccount]
 *     summary: Update collection account (regenerates PDF if document fields change)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idCollectionAccount
 *             properties:
 *               idCollectionAccount:
 *                 type: integer
 *               idExpenditureType:
 *                 type: integer
 *               consecutive:
 *                 type: string
 *               issueDate:
 *                 type: string
 *                 format: date
 *               idCostCenterProject:
 *                 type: integer
 *               contract:
 *                 type: string
 *               client:
 *                 type: string
 *               nit:
 *                 type: string
 *               advance:
 *                 type: number
 *               percentage:
 *                 type: number
 *               itemNames:
 *                 type: string
 *               idInvoiceStatus:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Collection account updated
 *       400:
 *         description: Bad request
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/collection-account/{idCollectionAccount}:
 *   delete:
 *     tags: [CollectionAccount]
 *     summary: Delete collection account
 *     parameters:
 *       - in: path
 *         name: idCollectionAccount
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Collection account deleted
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 */
