import { Request, Response } from "express";
import { StatusCode, StatusValue } from "../../utils/general.interfase";
import { formatZodError } from "../employee/utils";
import * as schemas from "./collection-account.schema";
import { CollectionAccountService } from "./collection-account.service";

export class CollectionAccountController {
  private readonly service: CollectionAccountService;

  constructor(service: CollectionAccountService) {
    this.service = service;
  }

  findAll = async (req: Request, res: Response): Promise<void> => {
    const request = schemas.findAllCollectionAccount.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest).json({
        status: StatusValue.Failed,
        data: { error: formatZodError(request.error) },
      });
      return;
    }

    const response = await this.service.findAll(request.data);
    res.status(response.code).json({ status: response.status, data: response.data });
  };

  getNextConsecutive = async (_req: Request, res: Response): Promise<void> => {
    const response = await this.service.getNextConsecutive();
    res.status(response.code).json({ status: response.status, data: response.data });
  };

  listByProject = async (req: Request, res: Response): Promise<void> => {
    const request = schemas.listCollectionAccountsByProject.safeParse(req.params);
    if (!request.success) {
      res.status(StatusCode.BadRequest).json({
        status: StatusValue.Failed,
        data: { error: formatZodError(request.error) },
      });
      return;
    }

    const response = await this.service.listProjectCollectionAccounts(
      request.data.idCostCenterProject
    );
    res.status(response.code).json({ status: response.status, data: response.data });
  };

  findById = async (req: Request, res: Response): Promise<void> => {
    const request = schemas.idCollectionAccount.safeParse(req.params);
    if (!request.success) {
      res.status(StatusCode.BadRequest).json({
        status: StatusValue.Failed,
        data: { error: formatZodError(request.error) },
      });
      return;
    }

    const response = await this.service.findById(request.data.idCollectionAccount);
    res.status(response.code).json({ status: response.status, data: response.data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const request = schemas.createCollectionAccount.safeParse(req.body);
    if (!request.success) {
      res.status(StatusCode.BadRequest).json({
        status: StatusValue.Failed,
        data: { error: formatZodError(request.error) },
      });
      return;
    }

    const rawLoggedId = req.body?.userLogged?.idUser;
    const loggedUserId =
      rawLoggedId !== undefined && rawLoggedId !== null && Number.isFinite(Number(rawLoggedId))
        ? Number(rawLoggedId)
        : undefined;

    const response = await this.service.create(request.data, loggedUserId);
    res.status(response.code).json({ status: response.status, data: response.data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const request = schemas.updateCollectionAccount.safeParse(req.body);
    if (!request.success) {
      res.status(StatusCode.BadRequest).json({
        status: StatusValue.Failed,
        data: { error: formatZodError(request.error) },
      });
      return;
    }

    const response = await this.service.update(request.data);
    res.status(response.code).json({ status: response.status, data: response.data });
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const request = schemas.idCollectionAccount.safeParse(req.params);
    if (!request.success) {
      res.status(StatusCode.BadRequest).json({
        status: StatusValue.Failed,
        data: { error: formatZodError(request.error) },
      });
      return;
    }

    const response = await this.service.delete(request.data.idCollectionAccount);
    res.status(response.code).json({ status: response.status, data: response.data });
  };
}
