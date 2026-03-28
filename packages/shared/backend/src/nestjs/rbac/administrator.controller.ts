/**
 * Administrator Controller - NestJS TypeORM
 *
 * Extends NestBaseController with authentication features.
 * Core functionality only - extend in your project for additional features.
 */

import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Req,
  HttpCode,
  HttpStatus,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { NestBaseController } from '../base/nest-base.controller';
import AdministratorService from '../../rbac/services/administrator.service';
import type { Administrator } from '../../rbac/typeorm/administrator.entity';
import { generateAdminToken, type AdminAuthConfig } from '../../rbac/utils/admin-auth.utils';
import { AbilityFactory, type AdministratorWithRole } from '../../rbac/casl/ability.factory';

/**
 * NestJS Administrator Controller for TypeORM
 *
 * Provides auth endpoints (login, logout, me, change-password)
 * and overrides deleteById to prevent self-deletion.
 *
 * Inherits full CRUD from NestBaseController:
 * list, paginate, findById, create, updateById, deleteById, etc.
 *
 * @example
 * ```typescript
 * const adminService = new AdministratorService(dataSource.getRepository(Administrator));
 * const controller = new NestAdministratorController(adminService, {
 *   jwtSecret: process.env.JWT_SECRET!,
 *   jwtExpiresIn: '8h',
 * });
 * ```
 */
@Controller('admin/administrators')
export class NestAdministratorController extends NestBaseController<Administrator> {
  protected service: AdministratorService;
  protected authConfig: AdminAuthConfig;

  constructor(service: AdministratorService, authConfig: AdminAuthConfig) {
    super();
    this.service = service;
    this.authConfig = authConfig;
  }

  /**
   * POST /admin/administrators/auth/login
   */
  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: Record<string, unknown>, @Req() req: Record<string, unknown>) {
    try {
      const email = body['email'] as string | undefined;
      const password = body['password'] as string | undefined;

      if (!email || !password) {
        throw new BadRequestException('Email and password are required');
      }

      const result = await this.service.validatePassword(email, password);

      if (!result) {
        throw new UnauthorizedException('Invalid email or password');
      }

      const { admin, abilities } = result;

      const token = generateAdminToken(
        { id: admin.id, email: admin.email, roleId: admin.roleId },
        this.authConfig,
      );

      const ip =
        (req['ip'] as string | undefined) ||
        ((req['socket'] as Record<string, unknown> | undefined)?.['remoteAddress'] as
          | string
          | undefined) ||
        'unknown';

      await this.service.updateLastLogin(admin.id, ip);

      return {
        success: true,
        data: {
          token,
          administrator: {
            id: admin.id,
            email: admin.email,
            displayName: admin.displayName,
            role: admin.role,
          },
          abilities,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      throw new InternalServerErrorException((error as any)?.message || 'Login failed');
    }
  }

  /**
   * POST /admin/administrators/auth/logout
   */
  @Post('auth/logout')
  @HttpCode(HttpStatus.OK)
  async logout() {
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  /**
   * GET /admin/administrators/auth/me
   */
  @Get('auth/me')
  async me(@Req() req: Record<string, unknown>) {
    try {
      const adminId = req['adminId'] as string | undefined;

      if (!adminId) {
        throw new UnauthorizedException('Not authenticated');
      }

      const admin = await this.service.findByIdWithRole(adminId);

      if (!admin) {
        throw new NotFoundException('Administrator not found');
      }

      const abilities = AbilityFactory.toJSON(
        AbilityFactory.createForAdmin(admin as unknown as AdministratorWithRole),
      );

      return {
        success: true,
        data: {
          administrator: {
            id: admin.id,
            email: admin.email,
            displayName: admin.displayName,
            phone: admin.phone,
            avatarUrl: admin.avatarUrl,
            role: admin.role,
          },
          abilities,
        },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (error as any)?.message || 'Failed to fetch profile',
      );
    }
  }

  /**
   * POST /admin/administrators/:id/change-password
   */
  @Post(':id/change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Record<string, unknown>,
  ) {
    try {
      const currentAdminId = req['adminId'] as string | undefined;

      if (id !== currentAdminId) {
        throw new ForbiddenException("Cannot change other user's password");
      }

      const newPassword = body['newPassword'] as string | undefined;

      if (!newPassword || newPassword.length < 8) {
        throw new BadRequestException('Password must be at least 8 characters');
      }

      await this.service.changePassword(id, newPassword);

      return {
        success: true,
        message: 'Password changed successfully',
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new InternalServerErrorException(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (error as any)?.message || 'Failed to change password',
      );
    }
  }

  /**
   * Override delete to prevent self-deletion.
   * DELETE /admin/administrators/:id
   */
  @Delete(':id')
  override async deleteById(@Param('id') id: string, @Req() req?: Record<string, unknown>) {
    try {
      const currentAdminId = req?.['adminId'] as string | undefined;

      if (id === currentAdminId) {
        throw new BadRequestException('Cannot delete your own account');
      }

      const deleted = await this.service.softDelete(id);

      if (!deleted) {
        throw new NotFoundException('Administrator not found');
      }

      return {
        success: true,
        message: 'Administrator deleted',
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (error as any)?.message || 'Failed to delete administrator',
      );
    }
  }
}
