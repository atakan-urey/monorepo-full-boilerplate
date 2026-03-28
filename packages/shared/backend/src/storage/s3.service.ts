import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
  HeadObjectCommand,
  GetObjectCommandOutput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Upload } from '@aws-sdk/lib-storage';
import { Readable } from 'stream';
import * as crypto from 'crypto';
import * as path from 'path';
import * as mime from 'mime-types';

export interface S3Config {
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint?: string; // For S3-compatible services (MinIO, DigitalOcean Spaces, etc.)
  forcePathStyle?: boolean;
  cdnUrl?: string; // CloudFront or CDN URL
}

export interface UploadOptions {
  folder?: string;
  filename?: string;
  contentType?: string;
  isPublic?: boolean;
  metadata?: Record<string, string>;
  cacheControl?: string;
  maxSizeBytes?: number;
  allowedMimeTypes?: string[];
}

export interface UploadResult {
  key: string;
  url: string;
  cdnUrl?: string;
  bucket: string;
  contentType: string;
  size: number;
  etag?: string;
}

export interface SignedUrlOptions {
  expiresIn?: number; // seconds, default 3600 (1 hour)
  contentType?: string;
  contentDisposition?: string;
}

export interface ListOptions {
  prefix?: string;
  maxKeys?: number;
  continuationToken?: string;
}

export interface ListResult {
  files: Array<{
    key: string;
    size: number;
    lastModified: Date;
    etag?: string;
  }>;
  isTruncated: boolean;
  nextContinuationToken?: string;
}

export class S3Service {
  private client: S3Client;
  private bucket: string;
  private cdnUrl?: string;
  private region: string;

  constructor(config: S3Config) {
    const clientConfig: ConstructorParameters<typeof S3Client>[0] = {
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      forcePathStyle: config.forcePathStyle ?? false,
    };

    if (config.endpoint) {
      clientConfig.endpoint = config.endpoint;
    }

    this.client = new S3Client(clientConfig);
    this.bucket = config.bucket;
    if (config.cdnUrl) {
      this.cdnUrl = config.cdnUrl;
    }
    this.region = config.region;
  }

  /**
   * Upload a file buffer to S3
   */
  async uploadBuffer(buffer: Buffer, options: UploadOptions = {}): Promise<UploadResult> {
    const {
      folder = '',
      filename,
      contentType,
      isPublic = false,
      metadata = {},
      cacheControl = 'max-age=31536000', // 1 year
      maxSizeBytes,
      allowedMimeTypes,
    } = options;

    // Validate size
    if (maxSizeBytes && buffer.length > maxSizeBytes) {
      throw new Error(`File size ${buffer.length} exceeds maximum allowed size ${maxSizeBytes}`);
    }

    // Determine content type
    const mimeType = contentType || 'application/octet-stream';

    // Validate mime type
    if (allowedMimeTypes && !allowedMimeTypes.includes(mimeType)) {
      throw new Error(
        `File type ${mimeType} is not allowed. Allowed types: ${allowedMimeTypes.join(', ')}`,
      );
    }

    // Generate unique filename if not provided
    const key = this.generateKey(folder, filename, mimeType);

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      CacheControl: cacheControl,
      ACL: isPublic ? 'public-read' : 'private',
      Metadata: metadata,
    });

    const response = await this.client.send(command);

    const etagValue = response.ETag?.replace(/"/g, '');

    const result: UploadResult = {
      key,
      url: this.getUrl(key),
      bucket: this.bucket,
      contentType: mimeType,
      size: buffer.length,
    };
    if (this.cdnUrl) {
      result.cdnUrl = this.getCdnUrl(key)!;
    }
    if (etagValue) {
      result.etag = etagValue;
    }
    return result;
  }

  /**
   * Upload a stream to S3 (for large files)
   */
  async uploadStream(
    stream: Readable,
    options: UploadOptions & { filename: string },
  ): Promise<UploadResult> {
    const {
      folder = '',
      filename,
      contentType,
      isPublic = false,
      metadata = {},
      cacheControl = 'max-age=31536000',
    } = options;

    const mimeType = contentType || mime.lookup(filename) || 'application/octet-stream';
    const key = this.generateKey(folder, filename, mimeType);

    const upload = new Upload({
      client: this.client,
      params: {
        Bucket: this.bucket,
        Key: key,
        Body: stream,
        ContentType: mimeType,
        CacheControl: cacheControl,
        ACL: isPublic ? 'public-read' : 'private',
        Metadata: metadata,
      },
    });

    // Track progress if needed
    upload.on('httpUploadProgress', (progress) => {
      console.log(`Upload progress: ${progress.loaded}/${progress.total} bytes`);
    });

    const result = await upload.done();

    const etagValue = result.ETag?.replace(/"/g, '');

    const uploadResult: UploadResult = {
      key,
      url: this.getUrl(key),
      bucket: this.bucket,
      contentType: mimeType,
      size: 0, // Size unknown for streams
    };
    if (this.cdnUrl) {
      uploadResult.cdnUrl = this.getCdnUrl(key)!;
    }
    if (etagValue) {
      uploadResult.etag = etagValue;
    }
    return uploadResult;
  }

  /**
   * Upload from multer file object
   */
  async uploadMulterFile(
    file: { buffer: Buffer; originalname: string; mimetype: string },
    options: UploadOptions = {},
  ): Promise<UploadResult> {
    return this.uploadBuffer(file.buffer, {
      ...options,
      filename: options.filename || file.originalname,
      contentType: options.contentType || file.mimetype,
    });
  }

  /**
   * Get a file from S3
   */
  async getObject(key: string): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    return this.client.send(command);
  }

  /**
   * Get file as buffer
   */
  async getBuffer(key: string): Promise<Buffer> {
    const response = await this.getObject(key);
    const stream = response.Body as Readable;

    const chunks: Uint8Array[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    return Buffer.concat(chunks);
  }

  /**
   * Check if file exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });
      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get file metadata
   */
  async getMetadata(key: string): Promise<{
    contentType: string;
    contentLength: number;
    lastModified: Date;
    metadata: Record<string, string>;
  } | null> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });
      const response = await this.client.send(command);

      return {
        contentType: response.ContentType || 'application/octet-stream',
        contentLength: response.ContentLength || 0,
        lastModified: response.LastModified || new Date(),
        metadata: response.Metadata || {},
      };
    } catch {
      return null;
    }
  }

  /**
   * Delete a file from S3
   */
  async delete(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    await this.client.send(command);
  }

  /**
   * Delete multiple files
   */
  async deleteMany(keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    // S3 allows max 1000 objects per delete request
    const chunks = this.chunkArray(keys, 1000);

    for (const chunk of chunks) {
      const command = new DeleteObjectsCommand({
        Bucket: this.bucket,
        Delete: {
          Objects: chunk.map((key) => ({ Key: key })),
          Quiet: true,
        },
      });

      await this.client.send(command);
    }
  }

  /**
   * Copy a file within S3
   */
  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const command = new CopyObjectCommand({
      Bucket: this.bucket,
      CopySource: `${this.bucket}/${sourceKey}`,
      Key: destinationKey,
    });

    await this.client.send(command);
  }

  /**
   * Move a file (copy + delete)
   */
  async move(sourceKey: string, destinationKey: string): Promise<void> {
    await this.copy(sourceKey, destinationKey);
    await this.delete(sourceKey);
  }

  /**
   * List files in a folder
   */
  async list(options: ListOptions = {}): Promise<ListResult> {
    const command = new ListObjectsV2Command({
      Bucket: this.bucket,
      Prefix: options.prefix,
      MaxKeys: options.maxKeys || 1000,
      ContinuationToken: options.continuationToken,
    });

    const response = await this.client.send(command);

    const files = (response.Contents || []).map((item) => {
      const etagValue = item.ETag?.replace(/"/g, '');
      const file: { key: string; size: number; lastModified: Date; etag?: string } = {
        key: item.Key || '',
        size: item.Size || 0,
        lastModified: item.LastModified || new Date(),
      };
      if (etagValue) {
        file.etag = etagValue;
      }
      return file;
    });

    const listResult: ListResult = {
      files,
      isTruncated: response.IsTruncated || false,
    };
    if (response.NextContinuationToken) {
      listResult.nextContinuationToken = response.NextContinuationToken;
    }
    return listResult;
  }

  /**
   * Delete all files in a folder
   */
  async deleteFolder(prefix: string): Promise<number> {
    let deletedCount = 0;
    let continuationToken: string | undefined;

    do {
      const listOptions: ListOptions = { prefix };
      if (continuationToken) {
        listOptions.continuationToken = continuationToken;
      }
      const result = await this.list(listOptions);
      const keys = result.files.map((f) => f.key);

      if (keys.length > 0) {
        await this.deleteMany(keys);
        deletedCount += keys.length;
      }

      continuationToken = result.nextContinuationToken;
    } while (continuationToken);

    return deletedCount;
  }

  /**
   * Generate a pre-signed URL for download
   */
  async getSignedDownloadUrl(key: string, options: SignedUrlOptions = {}): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ResponseContentDisposition: options.contentDisposition,
    });

    return getSignedUrl(this.client, command, {
      expiresIn: options.expiresIn || 3600,
    });
  }

  /**
   * Generate a pre-signed URL for upload
   */
  async getSignedUploadUrl(key: string, options: SignedUrlOptions = {}): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: options.contentType,
    });

    return getSignedUrl(this.client, command, {
      expiresIn: options.expiresIn || 3600,
    });
  }

  /**
   * Get the public URL for a file
   */
  getUrl(key: string): string {
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  /**
   * Get the CDN URL for a file
   */
  getCdnUrl(key: string): string | undefined {
    if (!this.cdnUrl) return undefined;
    return `${this.cdnUrl}/${key}`;
  }

  /**
   * Generate a unique key for the file
   */
  private generateKey(folder: string, filename?: string, contentType?: string): string {
    const ext = filename ? path.extname(filename) : mime.extension(contentType || '') || '';

    const uniqueName = filename
      ? `${Date.now()}-${this.sanitizeFilename(filename)}`
      : `${Date.now()}-${crypto.randomUUID()}${ext ? `.${ext}` : ''}`;

    return folder ? `${folder}/${uniqueName}` : uniqueName;
  }

  /**
   * Sanitize filename for S3
   */
  private sanitizeFilename(filename: string): string {
    return filename
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Chunk array into smaller arrays
   */
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

/**
 * Create S3 service from environment variables
 */
export function createS3ServiceFromEnv(): S3Service {
  const config: S3Config = {
    region: process.env['AWS_REGION'] || process.env['AWS_DEFAULT_REGION'] || 'eu-central-1',
    accessKeyId: process.env['AWS_ACCESS_KEY_ID'] || '',
    secretAccessKey: process.env['AWS_SECRET_ACCESS_KEY'] || '',
    bucket: process.env['AWS_S3_BUCKET'] || '',
    forcePathStyle: process.env['AWS_S3_FORCE_PATH_STYLE'] === 'true',
  };

  if (process.env['AWS_S3_ENDPOINT']) {
    config.endpoint = process.env['AWS_S3_ENDPOINT'];
  }
  if (process.env['CDN_URL']) {
    config.cdnUrl = process.env['CDN_URL'];
  }

  if (!config.accessKeyId || !config.secretAccessKey || !config.bucket) {
    throw new Error('Missing required AWS S3 configuration');
  }

  return new S3Service(config);
}
