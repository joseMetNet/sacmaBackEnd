import crypto from "crypto";
import fs from "fs";
import { fn, literal, Op, where } from "sequelize";
import { dbConnection } from "../../config/database";
import { CustomError, deleteFile, uploadFile } from "../../utils";
import { BuildResponse } from "../../utils/build-response";
import { StatusCode } from "../../utils/general.interfase";
import { ResponseEntity } from "../employee/interface";
import {
  buildCollectionAccountDownloadFileName,
  CollectionAccountPdfService,
} from "./collection-account-pdf.service";
import { NextConsecutiveResult } from "./collection-account.interface";
import { CollectionAccountRepository } from "./collection-account.repository";
import {
  CreateCollectionAccountDTO,
  FindAllCollectionAccountDTO,
  UpdateCollectionAccountDTO,
} from "./collection-account.schema";

const AZURE_COLLECTION_ACCOUNT_CONTAINER = "account-collection";
const AZURE_BLOB_BASE_URL = "https://sacmaback.blob.core.windows.net/account-collection";

function extractBlobLocation(documentUrl: string): { container: string; blobName: string } | null {
  try {
    const segments = new URL(documentUrl).pathname.split("/").filter(Boolean);
    if (segments.length >= 2) {
      return {
        container: segments[0],
        blobName: segments.slice(1).join("/"),
      };
    }
  } catch {
    // Fallback below if not a full URL
  }
  const blobName = documentUrl.split("/").pop();
  return blobName ? { container: AZURE_COLLECTION_ACCOUNT_CONTAINER, blobName } : null;
}

export function formatConsecutiveCode(num: number, year: number): string {
  return `${String(num).padStart(3, "0")}-${year}`;
}

export function parseConsecutiveParts(
  consecutive: string,
  fallbackYear: number
): { consecutiveNumber: number | null; consecutiveYear: number | null } {
  const match = consecutive.trim().match(/^(\d+)(?:-(\d{4}))?$/);
  if (!match) {
    return { consecutiveNumber: null, consecutiveYear: fallbackYear };
  }
  const consecutiveNumber = parseInt(match[1], 10);
  const consecutiveYear = match[2] ? parseInt(match[2], 10) : fallbackYear;
  return {
    consecutiveNumber: Number.isFinite(consecutiveNumber) ? consecutiveNumber : null,
    consecutiveYear: Number.isFinite(consecutiveYear) ? consecutiveYear : fallbackYear,
  };
}

export function joinSpanishItemNames(names: string[]): string {
  const clean = names.map((n) => n.trim()).filter((n) => n.length > 0);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0];
  const last = clean[clean.length - 1];
  const conjunction = /^(?:h)?[ií](?!e|a)/i.test(last) ? "e" : "y";
  if (clean.length === 2) return `${clean[0]} ${conjunction} ${last}`;
  return `${clean.slice(0, -1).join(", ")} ${conjunction} ${last}`;
}

export function parseIssueDateToUtcDate(
  issueDate?: string | Date | null,
  fallback: Date = new Date()
): Date {
  if (!issueDate) return fallback;
  if (issueDate instanceof Date) {
    return Number.isNaN(issueDate.getTime()) ? fallback : issueDate;
  }
  const match = String(issueDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    // 12:00 UTC = 07:00 America/Bogota so formatSpanishDate (UTC-5) preserves exact calendar date
    return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  }
  const parsed = new Date(issueDate);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export class CollectionAccountService {
  private readonly repository: CollectionAccountRepository;
  private readonly pdfService: CollectionAccountPdfService;

  constructor(
    repository: CollectionAccountRepository,
    pdfService: CollectionAccountPdfService = new CollectionAccountPdfService()
  ) {
    this.repository = repository;
    this.pdfService = pdfService;
  }

  private getCurrentBogotaYear(): number {
    const bogota = new Date(Date.now() - 5 * 60 * 60 * 1000);
    return bogota.getUTCFullYear();
  }

  private async computeNextConsecutive(): Promise<NextConsecutiveResult> {
    const year = this.getCurrentBogotaYear();
    const maxNum = await this.repository.findMaxConsecutiveNumberByYear(year);
    const nextNum = maxNum + 1;
    return {
      consecutive: formatConsecutiveCode(nextNum, year),
      consecutiveNumber: nextNum,
      consecutiveYear: year,
    };
  }

  getNextConsecutive = async (): Promise<ResponseEntity> => {
    try {
      const next = await this.computeNextConsecutive();
      return BuildResponse.buildSuccessResponse(StatusCode.Ok, next);
    } catch (err: unknown) {
      console.error("Error computing next consecutive:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  listProjectCollectionAccounts = async (
    idCostCenterProject: number
  ): Promise<ResponseEntity> => {
    try {
      const records = await this.repository.findByCostCenterProject(idCostCenterProject);
      const data = records.map((row) => {
        const plain = row.toJSON() as Record<string, unknown>;
        return {
          ...plain,
          advance: Number(plain.advance ?? 0),
        };
      });
      return BuildResponse.buildSuccessResponse(StatusCode.Ok, data);
    } catch (err: unknown) {
      console.error("Error listing project collection accounts:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  findAll = async (request: FindAllCollectionAccountDTO): Promise<ResponseEntity> => {
    try {
      const filter = this.buildFindAllFilter(request);
      const { limit, offset, page, pageSize } = this.getPagination(request);

      const data = await this.repository.findAll(
        filter,
        limit,
        offset,
        request.sortBy,
        request.sortDirection
      );
      const rows = data.rows.map((row) => {
        const plain = row.toJSON() as Record<string, unknown>;
        return {
          ...plain,
          advance: Number(plain.advance ?? 0),
        };
      });

      return BuildResponse.buildSuccessResponse(StatusCode.Ok, {
        data: rows,
        totalItems: data.count,
        currentPage: page,
        totalPages: pageSize > 0 ? Math.ceil(data.count / pageSize) : 1,
      });
    } catch (err: unknown) {
      console.error("Error listing collection accounts:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  findById = async (id: number): Promise<ResponseEntity> => {
    try {
      const record = await this.repository.findById(id);
      if (!record) {
        return BuildResponse.buildErrorResponse(StatusCode.NotFound, {
          message: "Cuenta de cobro no encontrada",
        });
      }
      const plain = record.toJSON() as Record<string, unknown>;
      return BuildResponse.buildSuccessResponse(StatusCode.Ok, {
        ...plain,
        advance: Number(plain.advance ?? 0),
      });
    } catch (err: unknown) {
      console.error("Error finding collection account by id:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  create = async (
    dto: CreateCollectionAccountDTO,
    loggedUserId?: number
  ): Promise<ResponseEntity> => {
    const transaction = await dbConnection.transaction();
    let tempPdfPath: string | null = null;

    try {
      const projectBundle = await this.repository.findProjectWithClient(dto.idCostCenterProject);
      if (!projectBundle) {
        await transaction.rollback();
        return BuildResponse.buildErrorResponse(StatusCode.NotFound, {
          message: "Proyecto no encontrado",
        });
      }

      const { project, client } = projectBundle;

      // Resolve consecutive (auto-generated by default if omitted)
      const currentYear = this.getCurrentBogotaYear();
      let consecutive: string;
      let consecutiveNumber: number | null;
      let consecutiveYear: number | null;

      if (dto.consecutive && dto.consecutive.trim().length > 0) {
        consecutive = dto.consecutive.trim();
        const parsed = parseConsecutiveParts(consecutive, currentYear);
        consecutiveNumber = parsed.consecutiveNumber;
        consecutiveYear = parsed.consecutiveYear;
      } else {
        const next = await this.computeNextConsecutive();
        consecutive = next.consecutive;
        consecutiveNumber = next.consecutiveNumber;
        consecutiveYear = next.consecutiveYear;
      }

      const duplicate = await this.repository.findByConsecutive(consecutive);
      if (duplicate) {
        await transaction.rollback();
        return BuildResponse.buildErrorResponse(StatusCode.BadRequest, {
          message: `Ya existe una cuenta de cobro con el número ${consecutive}`,
        });
      }

      // Resolve itemNames automatically from TB_ProjectItem when contract is provided
      const trimmedContract = dto.contract?.trim() || null;
      let resolvedItemNames = dto.itemNames?.trim() || "";
      if (!resolvedItemNames && trimmedContract) {
        const contractItems = await this.repository.findContractItemNames(
          dto.idCostCenterProject,
          trimmedContract
        );
        resolvedItemNames = joinSpanishItemNames(contractItems);
      }

      const clientName = dto.client?.trim() || client?.name?.trim() || "";
      const clientNit = dto.nit?.trim() || client?.nit?.trim() || "";
      const projectName = project.name?.trim() || "";
      const percentageStr =
        dto.percentage !== undefined && dto.percentage !== null ? String(dto.percentage) : null;

      let conceptType: string | null = null;
      if (dto.idExpenditureType) {
        const expType = await this.repository.findExpenditureTypeById(dto.idExpenditureType);
        conceptType = expType?.expenditureType?.trim() || null;
      }

      const now = new Date();
      const issueDateStr = dto.issueDate?.trim() || null;
      const pdfDate = parseIssueDateToUtcDate(issueDateStr, now);

      // Generate PDF and upload to Azure Blob Storage
      tempPdfPath = await this.pdfService.generatePdfToTempFile({
        consecutive,
        date: pdfDate,
        client: clientName,
        nit: clientNit,
        contract: trimmedContract,
        project: projectName,
        city: project.location,
        advance: dto.advance,
        percentage: percentageStr,
        conceptType,
        itemNames: resolvedItemNames || null,
      });

      const identifier = crypto.randomUUID();
      const downloadFileName = buildCollectionAccountDownloadFileName({
        consecutive,
        client: clientName,
        project: projectName,
        contract: trimmedContract,
      });
      const uploadResponse = await uploadFile(
        tempPdfPath,
        identifier,
        "application/pdf",
        AZURE_COLLECTION_ACCOUNT_CONTAINER,
        downloadFileName
      );

      if (uploadResponse instanceof CustomError) {
        console.error("Collection account PDF upload failed:", uploadResponse);
        await transaction.rollback();
        return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
          message: "No fue posible cargar el PDF generado de la cuenta de cobro",
        });
      }

      const documentUrl = `${AZURE_BLOB_BASE_URL}/${identifier}.pdf`;

      const created = await this.repository.create(
        {
          idExpenditureType: dto.idExpenditureType ?? null,
          consecutive,
          consecutiveNumber,
          consecutiveYear,
          issueDate: issueDateStr,
          idCostCenterProject: dto.idCostCenterProject,
          contract: trimmedContract,
          client: clientName || null,
          nit: clientNit || null,
          project: projectName || null,
          advance: dto.advance,
          percentage: percentageStr,
          itemNames: resolvedItemNames || null,
          idInvoiceStatus: dto.idInvoiceStatus ?? 2,
          idUser: loggedUserId ?? dto.idUser ?? null,
          documentUrl,
          createdAt: now,
          updatedAt: now,
        },
        transaction
      );

      await transaction.commit();

      const fullRecord = await this.repository.findById(created.idCollectionAccount);
      const plain = (fullRecord ?? created).toJSON() as Record<string, unknown>;

      return BuildResponse.buildSuccessResponse(StatusCode.ResourceCreated, {
        ...plain,
        advance: Number(plain.advance ?? 0),
      });
    } catch (err: unknown) {
      await transaction.rollback();
      console.error("Error creating collection account:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      if (tempPdfPath) {
        fs.promises.unlink(tempPdfPath).catch(() => undefined);
      }
    }
  };

  update = async (dto: UpdateCollectionAccountDTO): Promise<ResponseEntity> => {
    let tempPdfPath: string | null = null;

    try {
      const existing = await this.repository.findById(dto.idCollectionAccount);
      if (!existing) {
        return BuildResponse.buildErrorResponse(StatusCode.NotFound, {
          message: "Cuenta de cobro no encontrada",
        });
      }

      const nextConsecutive = dto.consecutive?.trim() || existing.consecutive;
      if (nextConsecutive !== existing.consecutive) {
        const duplicate = await this.repository.findByConsecutive(nextConsecutive);
        if (duplicate && duplicate.idCollectionAccount !== existing.idCollectionAccount) {
          return BuildResponse.buildErrorResponse(StatusCode.BadRequest, {
            message: `Ya existe una cuenta de cobro con el número ${nextConsecutive}`,
          });
        }
      }

      const nextExpenditureTypeId =
        dto.idExpenditureType !== undefined
          ? dto.idExpenditureType
          : existing.idExpenditureType;
      const nextIssueDate =
        dto.issueDate !== undefined
          ? dto.issueDate.trim() || null
          : existing.issueDate ?? null;
      const nextProjectId = dto.idCostCenterProject ?? existing.idCostCenterProject;
      const nextContract =
        dto.contract !== undefined ? dto.contract.trim() || null : existing.contract;
      const nextAdvance = dto.advance !== undefined ? dto.advance : Number(existing.advance);
      const nextPercentage =
        dto.percentage !== undefined ? String(dto.percentage) : existing.percentage;

      const projectOrContractChanged =
        nextProjectId !== existing.idCostCenterProject || nextContract !== existing.contract;

      const pdfFieldsChanged =
        nextExpenditureTypeId !== existing.idExpenditureType ||
        nextConsecutive !== existing.consecutive ||
        nextIssueDate !== (existing.issueDate ?? null) ||
        projectOrContractChanged ||
        (dto.client !== undefined && dto.client.trim() !== (existing.client ?? "")) ||
        (dto.nit !== undefined && dto.nit.trim() !== (existing.nit ?? "")) ||
        nextAdvance !== Number(existing.advance) ||
        nextPercentage !== existing.percentage ||
        (dto.itemNames !== undefined && dto.itemNames.trim() !== (existing.itemNames ?? ""));

      let clientName = dto.client !== undefined ? dto.client.trim() : existing.client ?? "";
      let clientNit = dto.nit !== undefined ? dto.nit.trim() : existing.nit ?? "";
      let projectName = existing.project ?? "";
      let projectCity: string | null = null;
      let conceptType: string | null = existing.ExpenditureType?.expenditureType?.trim() || null;
      let resolvedItemNames =
        dto.itemNames !== undefined ? dto.itemNames.trim() : existing.itemNames ?? "";

      if (pdfFieldsChanged) {
        const projectBundle = await this.repository.findProjectWithClient(nextProjectId);
        if (!projectBundle) {
          return BuildResponse.buildErrorResponse(StatusCode.NotFound, {
            message: "Proyecto no encontrado",
          });
        }
        clientName =
          dto.client?.trim() || projectBundle.client?.name?.trim() || existing.client || "";
        clientNit = dto.nit?.trim() || projectBundle.client?.nit?.trim() || existing.nit || "";
        projectName = projectBundle.project.name?.trim() || "";
        projectCity = projectBundle.project.location ?? null;

        if (nextExpenditureTypeId) {
          const expType = await this.repository.findExpenditureTypeById(nextExpenditureTypeId);
          conceptType = expType?.expenditureType?.trim() || null;
        } else {
          conceptType = null;
        }

        if (dto.itemNames === undefined && projectOrContractChanged) {
          if (nextContract) {
            const contractItems = await this.repository.findContractItemNames(
              nextProjectId,
              nextContract
            );
            resolvedItemNames = joinSpanishItemNames(contractItems);
          } else {
            resolvedItemNames = "";
          }
        }
      }

      let documentUrl = existing.documentUrl;
      if (pdfFieldsChanged) {
        const pdfDate = parseIssueDateToUtcDate(
          nextIssueDate,
          existing.createdAt ? new Date(existing.createdAt) : new Date()
        );
        tempPdfPath = await this.pdfService.generatePdfToTempFile({
          consecutive: nextConsecutive,
          date: pdfDate,
          client: clientName,
          nit: clientNit,
          contract: nextContract,
          project: projectName,
          city: projectCity,
          advance: nextAdvance,
          percentage: nextPercentage,
          conceptType,
          itemNames: resolvedItemNames || null,
        });

        const identifier = crypto.randomUUID();
        const downloadFileName = buildCollectionAccountDownloadFileName({
          consecutive: nextConsecutive,
          client: clientName,
          project: projectName,
          contract: nextContract,
        });
        const uploadResponse = await uploadFile(
          tempPdfPath,
          identifier,
          "application/pdf",
          AZURE_COLLECTION_ACCOUNT_CONTAINER,
          downloadFileName
        );

        if (uploadResponse instanceof CustomError) {
          console.error("Collection account PDF re-upload failed:", uploadResponse);
          return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
            message: "No fue posible regenerar el PDF de la cuenta de cobro",
          });
        }

        const oldUrl = existing.documentUrl;
        documentUrl = `${AZURE_BLOB_BASE_URL}/${identifier}.pdf`;

        if (oldUrl) {
          const oldLocation = extractBlobLocation(oldUrl);
          if (oldLocation) {
            await deleteFile(oldLocation.blobName, oldLocation.container).catch(() => undefined);
          }
        }
      }

      const fallbackYear = existing.consecutiveYear ?? this.getCurrentBogotaYear();
      const parsedParts = parseConsecutiveParts(nextConsecutive, fallbackYear);

      await this.repository.update(dto.idCollectionAccount, {
        idExpenditureType: nextExpenditureTypeId ?? null,
        consecutive: nextConsecutive,
        consecutiveNumber: parsedParts.consecutiveNumber,
        consecutiveYear: parsedParts.consecutiveYear,
        issueDate: nextIssueDate,
        idCostCenterProject: nextProjectId,
        contract: nextContract,
        client: clientName || null,
        nit: clientNit || null,
        project: projectName || null,
        advance: nextAdvance,
        percentage: nextPercentage,
        itemNames: resolvedItemNames || null,
        idInvoiceStatus: dto.idInvoiceStatus ?? existing.idInvoiceStatus,
        documentUrl,
        updatedAt: new Date(),
      });

      const updated = await this.repository.findById(dto.idCollectionAccount);
      const plain = (updated ?? existing).toJSON() as Record<string, unknown>;

      return BuildResponse.buildSuccessResponse(StatusCode.Ok, {
        ...plain,
        advance: Number(plain.advance ?? 0),
      });
    } catch (err: unknown) {
      console.error("Error updating collection account:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      if (tempPdfPath) {
        fs.promises.unlink(tempPdfPath).catch(() => undefined);
      }
    }
  };

  delete = async (id: number): Promise<ResponseEntity> => {
    try {
      const existing = await this.repository.findById(id);
      if (!existing) {
        return BuildResponse.buildErrorResponse(StatusCode.NotFound, {
          message: "Cuenta de cobro no encontrada",
        });
      }

      const deletedRows = await this.repository.delete(id);

      if (deletedRows > 0 && existing.documentUrl) {
        const blobLocation = extractBlobLocation(existing.documentUrl);
        if (blobLocation) {
          await deleteFile(blobLocation.blobName, blobLocation.container).catch(() => undefined);
        }
      }

      return BuildResponse.buildSuccessResponse(StatusCode.Ok, {
        deleted: deletedRows > 0,
      });
    } catch (err: unknown) {
      console.error("Error deleting collection account:", err);
      return BuildResponse.buildErrorResponse(StatusCode.InternalErrorServer, {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  private buildFindAllFilter(
    request: FindAllCollectionAccountDTO
  ): Record<string | symbol, unknown> {
    const filter: Record<string | symbol, unknown> = {};

    if (request.idCostCenterProject) {
      filter.idCostCenterProject = request.idCostCenterProject;
    }

    if (request.idInvoiceStatus) {
      filter.idInvoiceStatus = request.idInvoiceStatus;
    }

    if (request.idUser) {
      filter.idUser = request.idUser;
    }

    if (request.consecutive) {
      filter.consecutive = {
        [Op.like]: `%${request.consecutive}%`,
      };
    }

    const dateConditions: unknown[] = [];
    const effectiveDateExpr = literal(
      "COALESCE(CAST([CollectionAccount].[issueDate] AS DATETIME2), [CollectionAccount].[createdAt])"
    );
    if (request.year !== undefined) {
      dateConditions.push(where(fn("YEAR", effectiveDateExpr), request.year));
    }
    if (request.month !== undefined) {
      dateConditions.push(where(fn("MONTH", effectiveDateExpr), request.month));
    }
    if (dateConditions.length > 0) {
      filter[Op.and] = dateConditions;
    }

    return filter;
  }

  private getPagination = (request: { page?: number; pageSize?: number }) => {
    const page = request.page && request.page > 0 ? request.page : 1;
    const pageSize = request.pageSize !== undefined ? request.pageSize : 10;
    const limit = pageSize;
    const offset = pageSize > 0 ? (page - 1) * pageSize : 0;
    return { page, pageSize, limit, offset };
  };
}

export const collectionAccountService = new CollectionAccountService(
  new CollectionAccountRepository()
);
