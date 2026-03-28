/**
 * Admin Auth Guard for NestJS
 *
 * JWT authentication guard for admin endpoints.
 * Verifies the admin token and attaches the admin's CASL ability to the request.
 *
 * Supports both TypeORM and Mongoose backends via factory functions.
 */

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { Model } from 'mongoose';
import type { Administrator } from '../../rbac/typeorm/administrator.entity';
import type { AdministratorDocument } from '../../rbac/mongoose/administrator.schema';
import { verifyAdminToken, type AdminAuthConfig } from '../../rbac/utils/admin-auth.utils';
import { AbilityFactory, type AdministratorWithRole } from '../../rbac/casl/ability.factory';

/**
 * Abstract admin auth guard base.
 * Subclasses provide the loadAdmin implementation for TypeORM or Mongoose.
 */
@Injectable()
export abstract class AdminAuthGuardBase implements CanActivate {
  constructor(protected readonly config: AdminAuthConfig) {}

  /**
   * Load administrator with role and permissions.
   * Implemented by TypeORM or Mongoose subclass.
   */
  protected abstract loadAdmin(adminId: string): Promise<AdministratorWithRole | null>;

  /**
   * Check if admin is active.
   * Implemented by TypeORM or Mongoose subclass.
   */
  protected abstract isAdminActive(admin: AdministratorWithRole): boolean;

  /**
   * Get admin ID string.
   * Implemented by TypeORM or Mongoose subclass.
   */
  protected abstract getAdminId(admin: AdministratorWithRole): string;

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;

    if (!headers) {
      throw new UnauthorizedException('Missing headers');
    }

    // Extract Bearer token
    const authHeader = headers['authorization'];
    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('No valid token provided');
    }

    const token = authHeader.substring(7);

    // Verify token
    let payload;
    try {
      payload = verifyAdminToken(token, this.config.jwtSecret);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Load administrator with role and permissions
    const admin = await this.loadAdmin(payload.adminId);

    if (!admin) {
      throw new UnauthorizedException('Administrator not found');
    }

    if (!this.isAdminActive(admin)) {
      throw new UnauthorizedException('Account deactivated');
    }

    // Build CASL ability and attach to request
    const ability = AbilityFactory.createForAdmin(admin);
    request['adminAbility'] = ability;
    request['adminId'] = this.getAdminId(admin);
    request['admin'] = admin;

    return true;
  }
}

/**
 * TypeORM Admin Auth Guard.
 *
 * Use createAdminAuthGuardTypeORM() factory to create an instance.
 *
 * @example
 * ```typescript
 * const AdminAuthGuard = createAdminAuthGuardTypeORM(
 *   adminRepository,
 *   { jwtSecret: process.env.JWT_SECRET! }
 * );
 *
 * @UseGuards(AdminAuthGuard)
 * @Controller('admin')
 * export class AdminController { ... }
 * ```
 */
@Injectable()
export class AdminAuthGuardTypeORM extends AdminAuthGuardBase {
  private readonly adminRepository: Repository<Administrator>;

  constructor(adminRepository: Repository<Administrator>, config: AdminAuthConfig) {
    super(config);
    this.adminRepository = adminRepository;
  }

  protected async loadAdmin(adminId: string): Promise<AdministratorWithRole | null> {
    const admin = await this.adminRepository.findOne({
      where: { id: adminId },
      relations: ['role', 'role.permissions'],
    });

    return admin as unknown as AdministratorWithRole | null;
  }

  protected isAdminActive(admin: AdministratorWithRole): boolean {
    return (admin as unknown as Administrator).isActive;
  }

  protected getAdminId(admin: AdministratorWithRole): string {
    return admin.id;
  }
}

/**
 * Mongoose Admin Auth Guard.
 *
 * Use createAdminAuthGuardMongoose() factory to create an instance.
 *
 * @example
 * ```typescript
 * const AdminAuthGuard = createAdminAuthGuardMongoose(
 *   AdministratorModel,
 *   RolePermissionModel,
 *   { jwtSecret: process.env.JWT_SECRET! }
 * );
 *
 * @UseGuards(AdminAuthGuard)
 * @Controller('admin')
 * export class AdminController { ... }
 * ```
 */
@Injectable()
export class AdminAuthGuardMongoose extends AdminAuthGuardBase {
  private readonly adminModel: Model<AdministratorDocument>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readonly rolePermissionModel: Model<any>;

  constructor(
    adminModel: Model<AdministratorDocument>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rolePermissionModel: Model<any>,
    config: AdminAuthConfig,
  ) {
    super(config);
    this.adminModel = adminModel;
    this.rolePermissionModel = rolePermissionModel;
  }

  protected async loadAdmin(adminId: string): Promise<AdministratorWithRole | null> {
    const admin = await this.adminModel.findById(adminId).populate('role').lean();

    if (!admin) return null;

    // Load permissions for role
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const roleId = (admin.role as any)?._id || admin.role;
    const rolePermissions = await this.rolePermissionModel
      .find({ role: roleId })
      .populate('permission')
      .lean();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const permissions = rolePermissions.map((rp: any) => ({
      action: rp.permission.action,
      subject: rp.permission.subject,
      conditions: rp.permission.conditions,
    }));

    return {
      id: admin._id.toString(),
      role: {
        id: roleId.toString(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        name: (admin.role as any)?.name || '',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isSystem: (admin.role as any)?.isSystem || false,
        permissions,
      },
    };
  }

  protected isAdminActive(admin: AdministratorWithRole): boolean {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (admin as any).isActive !== false;
  }

  protected getAdminId(admin: AdministratorWithRole): string {
    return admin.id;
  }
}

/**
 * Factory: create a TypeORM-based admin auth guard provider.
 *
 * Returns a class that can be used with @UseGuards().
 *
 * @example
 * ```typescript
 * const AdminAuthGuard = createAdminAuthGuardTypeORM(
 *   dataSource.getRepository(Administrator),
 *   { jwtSecret: process.env.JWT_SECRET! }
 * );
 * ```
 */
export function createAdminAuthGuardTypeORM(
  adminRepository: Repository<Administrator>,
  config: AdminAuthConfig,
): AdminAuthGuardTypeORM {
  return new AdminAuthGuardTypeORM(adminRepository, config);
}

/**
 * Factory: create a Mongoose-based admin auth guard provider.
 *
 * Returns an instance that can be used with @UseGuards().
 *
 * @example
 * ```typescript
 * const AdminAuthGuard = createAdminAuthGuardMongoose(
 *   AdministratorModel,
 *   RolePermissionModel,
 *   { jwtSecret: process.env.JWT_SECRET! }
 * );
 * ```
 */
export function createAdminAuthGuardMongoose(
  adminModel: Model<AdministratorDocument>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rolePermissionModel: Model<any>,
  config: AdminAuthConfig,
): AdminAuthGuardMongoose {
  return new AdminAuthGuardMongoose(adminModel, rolePermissionModel, config);
}
