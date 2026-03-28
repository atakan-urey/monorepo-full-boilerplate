/**
 * Upload Interceptor Helpers (NestJS)
 *
 * NestJS port of the Express upload middleware. Provides factory functions
 * that create configured Multer interceptors using NestJS built-in support.
 *
 * NestJS already integrates Multer via @nestjs/platform-express, so this
 * module provides configuration wrappers and presets that mirror the Express
 * upload middleware's file filter, storage, and size limits.
 *
 * @example
 * ```typescript
 * import {
 *   createUploadInterceptor,
 *   imageUploadOptions,
 * } from '@boilerplate/shared-backend/nestjs';
 *
 * @Controller('files')
 * export class FilesController {
 *   @Post('avatar')
 *   @UseInterceptors(FileInterceptor('avatar', avatarUploadOptions()))
 *   uploadAvatar(@UploadedFile() file: MulterFile) { ... }
 *
 *   @Post('documents')
 *   @UseInterceptors(FilesInterceptor('documents', 5, documentUploadOptions()))
 *   uploadDocuments(@UploadedFiles() files: MulterFile[]) { ... }
 * }
 * ```
 */

import * as path from 'path';
import * as crypto from 'crypto';

// ============================================
// Multer types (framework-agnostic, no Express dependency)
// ============================================

/**
 * Multer file object — framework-agnostic representation.
 * Compatible with both Express.Multer.File and NestJS UploadedFile.
 */
export interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
  destination?: string;
  filename?: string;
  path?: string;
}

/** Multer file filter callback */
type FileFilterCallback = (error: Error | null, acceptFile?: boolean) => void;

/** Multer storage engine interface */
interface StorageEngine {
  _handleFile(
    req: unknown,
    file: MulterFile,
    callback: (error: Error | null, info?: Partial<MulterFile>) => void,
  ): void;
  _removeFile(req: unknown, file: MulterFile, callback: (error: Error | null) => void): void;
}

/**
 * Multer options compatible with @nestjs/platform-express interceptors.
 * Defined locally to avoid a hard dependency on @nestjs/platform-express.
 */
export interface MulterOptions {
  storage?: StorageEngine;
  limits?: {
    fieldNameSize?: number;
    fieldSize?: number;
    fields?: number;
    fileSize?: number;
    files?: number;
    parts?: number;
    headerPairs?: number;
  };
  fileFilter?: (req: unknown, file: MulterFile, callback: FileFilterCallback) => void;
  dest?: string;
  preservePath?: boolean;
}

// ============================================
// Types (mirroring Express upload middleware)
// ============================================

export interface NestUploadConfig {
  /** Maximum file size in bytes (default: 10MB) */
  maxFileSize?: number;
  /** Maximum number of files (default: 10) */
  maxFiles?: number;
  /** Allowed MIME types */
  allowedMimeTypes?: string[];
  /** Allowed file extensions (without dot) */
  allowedExtensions?: string[];
  /** Storage type */
  storage?: 'memory' | 'disk';
  /** Destination directory for disk storage */
  destination?: string;
  /** Whether to preserve original filename */
  preserveFilename?: boolean;
}

// ============================================
// MIME type presets (same as Express version)
// ============================================

export const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
];

export const VIDEO_MIME_TYPES = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/webm'];

export const AUDIO_MIME_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'];

// ============================================
// Default configuration
// ============================================

const DEFAULT_CONFIG: Required<NestUploadConfig> = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxFiles: 10,
  allowedMimeTypes: [...IMAGE_MIME_TYPES, ...DOCUMENT_MIME_TYPES],
  allowedExtensions: [],
  storage: 'memory',
  destination: '/tmp/uploads',
  preserveFilename: false,
};

// ============================================
// Internal helpers
// ============================================

/**
 * Create Multer file filter from config
 */
function createFileFilter(config: Required<NestUploadConfig>) {
  return (_req: unknown, file: MulterFile, callback: FileFilterCallback): void => {
    // Check MIME type
    if (config.allowedMimeTypes.length > 0 && !config.allowedMimeTypes.includes(file.mimetype)) {
      const error = new Error(
        `Invalid file type: ${file.mimetype}. Allowed types: ${config.allowedMimeTypes.join(', ')}`,
      );
      (error as Error & { code: string }).code = 'INVALID_FILE_TYPE';
      return callback(error);
    }

    // Check extension
    if (config.allowedExtensions.length > 0) {
      const ext = path.extname(file.originalname).toLowerCase().slice(1);
      if (!config.allowedExtensions.includes(ext)) {
        const error = new Error(
          `Invalid file extension: ${ext}. Allowed extensions: ${config.allowedExtensions.join(', ')}`,
        );
        (error as Error & { code: string }).code = 'INVALID_FILE_TYPE';
        return callback(error);
      }
    }

    callback(null, true);
  };
}

/**
 * Create Multer storage engine from config
 */
function createStorage(config: Required<NestUploadConfig>): MulterOptions['storage'] {
  if (config.storage === 'disk') {
    return {
      _handleFile(
        _req: unknown,
        file: MulterFile,
        callback: (error: Error | null, info?: Partial<MulterFile>) => void,
      ) {
        const filename = config.preserveFilename
          ? file.originalname
          : `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname)}`;
        callback(null, {
          filename,
          destination: config.destination,
          path: path.join(config.destination, filename),
        });
      },
      _removeFile(_req: unknown, _file: MulterFile, callback: (error: Error | null) => void) {
        callback(null);
      },
    };
  }

  // Memory storage — no storage engine needed, multer uses buffer by default
  return undefined;
}

// ============================================
// Public API
// ============================================

/**
 * Create MulterOptions for NestJS FileInterceptor / FilesInterceptor.
 *
 * Returns a configuration object compatible with NestJS Multer interceptors.
 *
 * @example
 * ```typescript
 * @UseInterceptors(FileInterceptor('file', createUploadOptions({ maxFileSize: 5 * 1024 * 1024 })))
 * ```
 */
export function createUploadOptions(config: NestUploadConfig = {}): MulterOptions {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };

  const storage = createStorage(finalConfig);
  return {
    ...(storage !== undefined && { storage }),
    limits: {
      fileSize: finalConfig.maxFileSize,
      files: finalConfig.maxFiles,
    },
    fileFilter: createFileFilter(finalConfig),
  };
}

/**
 * Image upload preset options
 */
export function imageUploadOptions(maxSizeMB: number = 5): MulterOptions {
  return createUploadOptions({
    maxFileSize: maxSizeMB * 1024 * 1024,
    allowedMimeTypes: IMAGE_MIME_TYPES,
  });
}

/**
 * Document upload preset options
 */
export function documentUploadOptions(maxSizeMB: number = 10): MulterOptions {
  return createUploadOptions({
    maxFileSize: maxSizeMB * 1024 * 1024,
    allowedMimeTypes: DOCUMENT_MIME_TYPES,
  });
}

/**
 * Avatar upload preset options (stricter limits)
 */
export function avatarUploadOptions(): MulterOptions {
  return createUploadOptions({
    maxFileSize: 2 * 1024 * 1024, // 2MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxFiles: 1,
  });
}

/**
 * Video upload preset options
 */
export function videoUploadOptions(maxSizeMB: number = 100): MulterOptions {
  return createUploadOptions({
    maxFileSize: maxSizeMB * 1024 * 1024,
    allowedMimeTypes: VIDEO_MIME_TYPES,
  });
}

/**
 * Audio upload preset options
 */
export function audioUploadOptions(maxSizeMB: number = 50): MulterOptions {
  return createUploadOptions({
    maxFileSize: maxSizeMB * 1024 * 1024,
    allowedMimeTypes: AUDIO_MIME_TYPES,
  });
}
