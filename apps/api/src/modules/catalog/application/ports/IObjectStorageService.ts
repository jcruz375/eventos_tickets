export interface IPresignedUploadParams {
  key: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds: number;
}

export interface IPresignedUploadResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  expiresAt: Date;
}

export interface IObjectStorageService {
  createPresignedUpload(params: IPresignedUploadParams): Promise<IPresignedUploadResult>;
  getPublicUrl(key: string): string;
}
