import { BlobServiceClient, BlobUploadCommonResponse, BlockBlobParallelUploadOptions } from "@azure/storage-blob";
import { CustomError } from "./custom-error";
import { EnvConfig } from "../config";

export async function uploadFile(
  filePath: string,
  identifier: string,
  contentType: string,
  containerClientName: string,
  downloadFileName?: string
): Promise<CustomError | BlobUploadCommonResponse> {
  try {
    const blobServiceClient = BlobServiceClient.fromConnectionString(
      EnvConfig.AZURE_STORAGE_CONNECTION_STRING,
    );
    const containerClient =
      blobServiceClient.getContainerClient(containerClientName);
    
    // Crear el contenedor si no existe
    await containerClient.createIfNotExists({
      access: 'blob' // 'blob' para acceso público a blobs, 'container' para listar también, o undefined para privado
    });
    
    const blobName = contentType === "application/pdf" ?
      `${identifier}.pdf` :
      `${identifier}.png`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    const blobHTTPHeaders: { blobContentType: string; blobContentDisposition?: string } = {
      blobContentType: contentType,
    };
    if (downloadFileName) {
      const safeName = downloadFileName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9 ._-]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (safeName) {
        blobHTTPHeaders.blobContentDisposition = `inline; filename="${safeName}"`;
      }
    }
    const blobOptions: BlockBlobParallelUploadOptions = { blobHTTPHeaders };
    const uploadBlobResponse = await blockBlobClient.uploadFile(filePath, blobOptions);
    return uploadBlobResponse;
  } catch (err: any) {
    console.error(err);
    return CustomError.internalServer(err);
  }
}

export async function deleteFile(
  blobName: string,
  containerClientName: string
): Promise<CustomError | BlobUploadCommonResponse> {
  try {
    const blobServiceClient = BlobServiceClient.fromConnectionString(
      EnvConfig.AZURE_STORAGE_CONNECTION_STRING,
    );
    const containerClient = blobServiceClient.getContainerClient(containerClientName);
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    const uploadBlobResponse = await blockBlobClient.delete();
    return uploadBlobResponse;
  } catch (err: any) {
    console.error(err);
    return CustomError.internalServer(err);
  }
}