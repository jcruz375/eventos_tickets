import { randomUUID } from 'node:crypto';
import type {
  ICoverUploadPresignOutput,
  ICreateCoverUploadPresignInput,
} from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { InvalidUploadFileError } from '@/modules/catalog/domain/errors/InvalidUploadFileError.js';

const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024;
const PRESIGN_EXPIRES_IN_SECONDS = 300;

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export class CreateCoverUploadPresignUseCase {
  public constructor(private readonly objectStorage: IObjectStorageService) {}

  public async execute(input: ICreateCoverUploadPresignInput): Promise<ICoverUploadPresignOutput> {
    const extension = ALLOWED_MIME_EXTENSIONS[input.contentType];
    if (!extension) {
      throw new InvalidUploadFileError(
        'Formato de imagem não suportado. Envie JPEG, PNG ou WebP.',
        { contentType: input.contentType },
      );
    }

    if (
      !Number.isInteger(input.sizeBytes) ||
      input.sizeBytes < 1 ||
      input.sizeBytes > MAX_COVER_SIZE_BYTES
    ) {
      throw new InvalidUploadFileError('O tamanho da imagem deve estar entre 1 byte e 5 MB.', {
        sizeBytes: input.sizeBytes,
      });
    }

    const key = `covers/${input.organizerId}/${randomUUID()}.${extension}`;
    const result = await this.objectStorage.createPresignedUpload({
      key,
      contentType: input.contentType,
      contentLength: input.sizeBytes,
      expiresInSeconds: PRESIGN_EXPIRES_IN_SECONDS,
    });

    return {
      uploadUrl: result.uploadUrl,
      publicUrl: result.publicUrl,
      key: result.key,
      expiresAt: result.expiresAt.toISOString(),
    };
  }
}
