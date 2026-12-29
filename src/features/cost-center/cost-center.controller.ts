import { costCenterService } from "./cost-center.service";
import * as schemas from "./cost-center.schema";
import { Request, Response } from "express";
import { StatusCode, StatusValue } from "../../utils/general.interfase";
import { UploadedFile } from "express-fileupload";
import { formatZodError } from "../employee/utils";

class CostCenterController {
  async findAll(req: Request, res: Response): Promise<void> {
    const request = schemas.findAll.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAll(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findAllCostCenterContact(req: Request, res: Response): Promise<void> {
    const request = schemas.findAllCostCenterContact.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAllCostCenterContact(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findAllProjectItem(req: Request, res: Response): Promise<void> {
    const request = schemas.findAllProjectItem.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAllProjectItem(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findProjectItemsByContract(req: Request, res: Response): Promise<void> {
    const request = schemas.findProjectItemsByContract.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findProjectItemsByContract(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async listProjectContracts(req: Request, res: Response): Promise<void> {
    const request = schemas.listProjectContracts.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.listProjectContracts(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findAllCostCenterProject(req: Request, res: Response): Promise<void> {
    const request = schemas.findAllCostCenterProject.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAllCostCenterProject(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findAllActiveCostCenterProject(req: Request, res: Response): Promise<void> {
    const request = schemas.findAllCostCenterProject.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAllActiveCostCenterProject(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findAllActiveCostCenterProjectForInvoice(req: Request, res: Response): Promise<void> {
    const request = schemas.findAllActiveProjectsForInvoice.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAllActiveCostCenterProjectForInvoice(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findAllProjectDocument(req: Request, res: Response): Promise<void> {
    const request = schemas.findAllProjectDocument.safeParse(req.query);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.findAllProjectDocument(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async findById(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idCostCenter.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.findById(request.data.idCostCenter);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async download(req: Request, res: Response): Promise<void> {
    try {
      const buffer = await costCenterService.download();
      res.setHeader("Content-Disposition", "attachment; filename=\"centro-costo.xlsx\"");
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.end(buffer, "binary");
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({
          status: StatusValue.Failed,
          data: { error: err.message },
        });
    }
  }

  async findCostCenterContactById(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idCostCenterContact.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.findCostCenterContactById(request.data.idCostCenterContact);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async findCostCenterProjectById(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idCostCenterProject.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.findCostCenterProjectById(request.data.idCostCenterProject);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idCostCenter.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.delete(request.data.idCostCenter);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async deleteProjectDocument(req: Request, res: Response): Promise<void> {
    const request = schemas.idProjectDocument.safeParse(req.params);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.deleteProjectDocument(request.data.idProjectDocument);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async deleteProjectItem(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idProjectItem.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.deleteProjectItem(request.data.idProjectItem);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async deleteCostCenterContact(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idCostCenterContact.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.deleteCostCenterContact(request.data.idCostCenterContact);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async deleteCostCenterProject(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.idCostCenterProject.safeParse(req.params);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.deleteCostCenterProject(request.data.idCostCenterProject);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async create(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.createCostCenter.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const filePath = req.files
        ? (req.files.imageUrl as UploadedFile).tempFilePath
        : undefined;
      const response = await costCenterService.create(request.data, filePath);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async createCostCenterContact(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.createCostCenterContact.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.createCostCenterContact(request.data);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async createProjectItem(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.createProjectItem.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.createProjectItem(request.data);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async createProjectDocument(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.createProjectDocument.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const uploadedDocument = req.files
        ? (req.files.document as UploadedFile).tempFilePath
        : undefined;
      const response = await costCenterService.createProjectDocument(request.data, uploadedDocument);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async createCostCenterProject(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.createCostCenterProject.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.createCostCenterProject(request.data);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.updateCostCenter.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const filePath = req.files
        ? (req.files.imageUrl as UploadedFile).tempFilePath
        : undefined;
      const response = await costCenterService.update(request.data, filePath);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async updateCostCenterContact(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.updateCostCenterContact.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.updateCostCenterContact(request.data);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async updateProjectDocument(req: Request, res: Response): Promise<void> {
    const request = schemas.updateProjectDocument.safeParse(req.body);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const uploadedDocument = req.files
      ? (req.files.document as UploadedFile).tempFilePath
      : undefined;
    const response = await costCenterService.updateProjectDocument(request.data, uploadedDocument);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }

  async updateCostCenterProject(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.updateCostCenterProject.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const uploadedDocument = req.files
        ? (req.files.document as UploadedFile).tempFilePath
        : undefined;
      const response = await costCenterService.updateCostCenterProject(request.data, uploadedDocument);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async updateProjectItem(req: Request, res: Response): Promise<void> {
    try {
      const request = schemas.updateProjectItem.safeParse(req.body);
      if (!request.success) {
        res.status(StatusCode.BadRequest)
          .json({
            status: StatusValue.Failed,
            data: { error: formatZodError(request.error) },
          });
        return;
      }
      const response = await costCenterService.updateProjectItem(request.data);
      res
        .status(response.code)
        .json({ status: response.status, data: response.data });
    } catch (err: any) {
      res
        .status(StatusCode.InternalErrorServer)
        .json({ message: err.message });
    }
  }

  async upsertInvoiceProjectItems(req: Request, res: Response): Promise<void> {
    const request = schemas.updateMultipleProjectItems.safeParse(req.body);
    if (!request.success) {
      res.status(StatusCode.BadRequest)
        .json({
          status: StatusValue.Failed,
          data: { error: formatZodError(request.error) },
        });
      return;
    }
    const response = await costCenterService.upsertInvoiceProjectItems(request.data);
    res
      .status(response.code)
      .json({ status: response.status, data: response.data });
  }
}

export const costCenterController = new CostCenterController();