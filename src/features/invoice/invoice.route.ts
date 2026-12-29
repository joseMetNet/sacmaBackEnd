import { Application, Router } from "express";
import { verifyToken } from "../../middlewares";
import { InvoiceRepository } from "./invoice.repository";
import { InvoiceService } from "./invoice.service";
import { InvoiceController } from "./invoice.controller";
import { CostCenterRepository } from "../cost-center/cost-center.repository";

export function invoiceRoutes(app: Application): void {
  const router: Router = Router();
  const repository = new InvoiceRepository();
  const costCenterRepository = new CostCenterRepository();
  const service = new InvoiceService(repository, costCenterRepository);
  const controller = new InvoiceController(service);

  // GET routes
  router.get("/v1/list-invoice-by-idCostcenterProject/:idCostCenterProject", controller.listInvoicesContracts.bind(controller));
  router.get("/v1/invoice", controller.findAll);
  router.get("/v1/invoice/status", controller.findAllInvoiceStatus);
  router.get("/v1/invoice/kpis", [verifyToken], controller.getBillingKpis);
  router.get("/v1/invoice/:idInvoice", controller.findById);

  // POST routes
  router.post("/v1/invoice", controller.create);

  // PATCH routes
  router.patch("/v1/invoice", controller.update);

  // DELETE routes
  router.delete("/v1/invoice/:idInvoice", controller.delete);

  app.use("/api/", router);
}

/**
 * @openapi
 * /v1/invoice:
 *   get:
 *     tags: [Invoice]
 *     summary: Find invoices
 *     description: Find invoices
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *       - in: query
 *         name: idCostCenterProject
 *         schema:
 *           type: integer
 *         description: ID of the cost center project
 *       - in: query
 *         name: idInvoiceStatus
 *         schema:
 *           type: integer
 *         description: ID of the invoice status
 *       - in: query
 *         name: invoice
 *         schema:
 *           type: string
 *         description: Invoice number or identifier
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Filter invoices by issue year (YEAR(createdAt))
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *         description: Filter invoices by issue month (1-12, MONTH(createdAt))
 *     responses:
 *       200:
 *         description: A list of invoices
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     rows:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Invoice'
 *                     count:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     pageSize:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * /v1/invoice/{idInvoice}:
 *   get:
 *     tags: [Invoice]
 *     summary: Find invoice by ID
 *     description: Find invoice by ID
 *     parameters:
 *       - in: path
 *         name: idInvoice
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the invoice
 *     responses:
 *       200:
 *         description: Invoice
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * /v1/invoice/kpis:
 *   get:
 *     tags: [Invoice]
 *     summary: Get billing KPIs (current month, previous month, annual, registered count)
 *     parameters:
 *       - in: query
 *         name: idCostCenterProject
 *         schema:
 *           type: integer
 *         description: Optional project filter
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Optional year filter for the selectable period KPI card
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *         description: Optional month filter (1-12) for the selectable period KPI card
 *     responses:
 *       200:
 *         description: Aggregated billing KPIs from TB_Invoice
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

/**
 * @openapi
 * /v1/invoice/status:
 *   get:
 *     tags: [Invoice]
 *     summary: Find all invoice statuses
 *     description: Find all invoice statuses
 *     responses:
 *       200:
 *         description: A list of invoice statuses
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/InvoiceStatus'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * /v1/list-invoice-by-idCostcenterProject/{idCostCenterProject}:
 *   get:
 *     tags: [Invoice]
 *     summary: Find project items by contract
 *     description: Find project items filtered by contract
 *     parameters:
 *       - in: path
 *         name: idCostCenterProject
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the cost center project
 *     responses:
 *       200:
 *         description: A list of project items filtered by contract
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/InvoiceStatus'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * /v1/invoice:
 *   post:
 *     tags: [Invoice]
 *     summary: Create a new invoice
 *     description: Create a new invoice with optional document upload
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - invoice
 *               - idCostCenterProject
 *               - contract
 *             properties:
 *               invoice:
 *                 type: string
 *               idCostCenterProject:
 *                 type: integer
 *               contract:
 *                 type: string
 *               createdAt:
 *                 type: string
 *                 format: date
 *                 description: Invoice issue date (YYYY-MM-DD)
 *               document:
 *                 type: string
 *                 format: binary
 *                 description: Invoice document file (PDF)
 *     responses:
 *       201:
 *         description: Invoice created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * /v1/invoice:
 *   patch:
 *     tags: [Invoice]
 *     summary: Update an invoice
 *     description: Update an invoice with optional document upload
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - idInvoice
 *             properties:
 *               idInvoice:
 *                 type: integer
 *               invoice:
 *                 type: string
 *               idCostCenterProject:
 *                 type: integer
 *               contract:
 *                 type: string
 *               createdAt:
 *                 type: string
 *                 format: date
 *                 description: Invoice issue date (YYYY-MM-DD)
 *               document:
 *                 type: string
 *                 format: binary
 *                 description: Invoice document file (PDF)
 *     responses:
 *       200:
 *         description: Invoice updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * /v1/invoice/{idInvoice}:
 *   delete:
 *     tags: [Invoice]
 *     summary: Delete an invoice
 *     description: Delete an invoice
 *     parameters:
 *       - in: path
 *         name: idInvoice
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the invoice
 *     responses:
 *       200:
 *         description: Invoice deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     deleted:
 *                       type: boolean
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/failedResponse'
*/

/**
 * @openapi
 * components:
 *   schemas:
 *     Invoice:
 *       type: object
 *       properties:
 *         idInvoice:
 *           type: integer
 *         invoice:
 *           type: string
 *         idCostCenterProject:
 *           type: integer
 *         contract:
 *           type: string
 *         idInvoiceStatus:
 *           type: integer
 *         documentUrl:
 *           type: string
 *           description: URL of the invoice document
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *         totalValue:
 *           type: number
 *           description: Total value calculated from project items (unitPrice * invoicedQuantity)
 *         costCenterProject:
 *           $ref: '#/components/schemas/CostCenterProject'
 *         invoiceStatus:
 *           $ref: '#/components/schemas/InvoiceStatus'
 *     InvoiceStatus:
 *       type: object
 *       properties:
 *         idInvoiceStatus:
 *           type: integer
 *         status:
 *           type: string
*/ 