/**
 * File & Media Types - Shared across all platforms
 */

import type { ID, Timestamps } from './common';

/**
 * File/Media type
 */
export type MediaType = 'image' | 'video' | 'audio' | 'document' | 'archive' | 'other';

/**
 * Image size variants
 */
export type ImageSize = 'thumbnail' | 'small' | 'medium' | 'large' | 'original';

/**
 * Upload status
 */
export type UploadStatus = 'pending' | 'uploading' | 'processing' | 'completed' | 'failed';

/**
 * File metadata
 */
export interface FileMetadata {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  extension: string;
}

/**
 * Image metadata (extends file)
 */
export interface ImageMetadata extends FileMetadata {
  width: number;
  height: number;
  aspectRatio: number;
  blurhash?: string;
}

/**
 * Video metadata
 */
export interface VideoMetadata extends FileMetadata {
  width: number;
  height: number;
  duration: number;
  thumbnail?: string;
  codec?: string;
}

/**
 * Media entity
 */
export interface Media extends Timestamps {
  id: ID;
  userId: ID;
  type: MediaType;
  status: UploadStatus;
  url: string;
  metadata: FileMetadata | ImageMetadata | VideoMetadata;
  variants?: Record<ImageSize, string>;
  alt?: string;
  caption?: string;
  folder?: string;
  tags?: string[];
}

/**
 * Upload request (frontend/mobile)
 */
export interface UploadRequest {
  file: File | Blob;
  folder?: string;
  tags?: string[];
  generateVariants?: boolean;
}

/**
 * Upload progress
 */
export interface UploadProgress {
  id: string;
  filename: string;
  progress: number;
  status: UploadStatus;
  error?: string;
}

/**
 * Presigned URL response (for direct S3 upload)
 */
export interface PresignedUrlResponse {
  uploadUrl: string;
  fileUrl: string;
  fields?: Record<string, string>;
  expiresAt: string;
}

/**
 * Image picker result (mobile)
 */
export interface ImagePickerResult {
  uri: string;
  width: number;
  height: number;
  type: 'image' | 'video';
  fileName?: string;
  fileSize?: number;
  base64?: string;
}

/**
 * File validation rules
 */
export interface FileValidationRules {
  maxSize: number;
  allowedTypes: string[];
  allowedExtensions: string[];
  maxDimensions?: {
    width: number;
    height: number;
  };
  minDimensions?: {
    width: number;
    height: number;
  };
}
