import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type {
  IObjectStorageService,
  IPresignedUploadParams,
  IPresignedUploadResult,
} from '@/modules/catalog/application/ports/IObjectStorageService.js';

export interface IMinioObjectStorageOptions {
  endpoint: string;
  publicUrl: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export class MinioObjectStorageService implements IObjectStorageService {
  private readonly internalClient: S3Client;
  private readonly presignClient: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;
  private ensureBucketPromise: Promise<void> | null = null;

  public constructor(options: IMinioObjectStorageOptions) {
    this.bucket = options.bucket;
    this.publicUrl = options.publicUrl.replace(/\/$/, '');

    const credentials = {
      accessKeyId: options.accessKeyId,
      secretAccessKey: options.secretAccessKey,
    };

    this.internalClient = new S3Client({
      endpoint: options.endpoint,
      region: options.region,
      credentials,
      forcePathStyle: true,
    });

    this.presignClient = new S3Client({
      endpoint: this.publicUrl,
      region: options.region,
      credentials,
      forcePathStyle: true,
    });
  }

  private async ensureBucket(): Promise<void> {
    if (!this.ensureBucketPromise) {
      this.ensureBucketPromise = this.initializeBucket().catch((error: unknown) => {
        this.ensureBucketPromise = null;
        throw error;
      });
    }
    return this.ensureBucketPromise;
  }

  private async initializeBucket(): Promise<void> {
    try {
      await this.internalClient.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      await this.internalClient.send(new CreateBucketCommand({ Bucket: this.bucket }));
      const policy = JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: '*',
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${this.bucket}/covers/*`],
          },
        ],
      });
      await this.internalClient.send(
        new PutBucketPolicyCommand({
          Bucket: this.bucket,
          Policy: policy,
        }),
      );
    }
  }

  public async createPresignedUpload(
    params: IPresignedUploadParams,
  ): Promise<IPresignedUploadResult> {
    await this.ensureBucket();

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: params.key,
      ContentType: params.contentType,
      ContentLength: params.contentLength,
    });

    const uploadUrl = await getSignedUrl(this.presignClient, command, {
      expiresIn: params.expiresInSeconds,
    });

    return {
      uploadUrl,
      publicUrl: this.getPublicUrl(params.key),
      key: params.key,
      expiresAt: new Date(Date.now() + params.expiresInSeconds * 1000),
    };
  }

  public getPublicUrl(key: string): string {
    return `${this.publicUrl}/${this.bucket}/${key}`;
  }

  public dispose(): void {
    this.internalClient.destroy();
    this.presignClient.destroy();
  }
}
