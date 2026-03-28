/**
 * Admin Auth Utilities
 *
 * Framework-agnostic JWT utilities for admin authentication.
 * Used by both Express middleware and NestJS guards.
 */

import jwt from 'jsonwebtoken';

export interface AdminJwtPayload {
  adminId: string;
  email: string;
  roleId: string;
  iat?: number;
  exp?: number;
}

export interface AdminAuthConfig {
  jwtSecret: string;
  jwtExpiresIn?: string;
}

/**
 * Generate a JWT token for an administrator.
 */
export function generateAdminToken(
  admin: { id: string; email: string; roleId: string },
  config: AdminAuthConfig,
): string {
  const payload: AdminJwtPayload = {
    adminId: admin.id,
    email: admin.email,
    roleId: admin.roleId,
  };
  const expiresIn = config.jwtExpiresIn || '8h';
  return jwt.sign(payload, config.jwtSecret, { expiresIn } as jwt.SignOptions);
}

/**
 * Verify an admin JWT token and return the decoded payload.
 */
export function verifyAdminToken(token: string, jwtSecret: string): AdminJwtPayload {
  return jwt.verify(token, jwtSecret) as AdminJwtPayload;
}
