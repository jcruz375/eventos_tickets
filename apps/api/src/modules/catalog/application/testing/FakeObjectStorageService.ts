import type {
  IObjectStorageService,
  IPresignedUploadParams,
  IPresignedUploadResult,
} from '@/modules/catalog/application/ports/IObjectStorageService.js';

export class FakeObjectStorageService implements IObjectStorageService {
  public readonly baseUrl = 'http://localhost:9000/eventos-media';

  public async createPresignedUpload(
    params: IPresignedUploadParams,
  ): Promise<IPresignedUploadResult> {
    return {
      uploadUrl: `${this.baseUrl}/${params.key}?X-Amz-Signature=fake`,
      publicUrl: this.getPublicUrl(params.key),
      key: params.key,
      expiresAt: new Date(Date.now() + params.expiresInSeconds * 1000),
    };
  }

  public getPublicUrl(key: string): string {
    return `${this.baseUrl}/${key}`;
  }
}
