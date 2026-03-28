/**
 * Super Admin Seed Script
 *
 * Creates initial SuperAdmin account with all permissions.
 * Run once during project setup.
 */

import bcrypt from 'bcrypt';
import type { DataSource, Repository } from 'typeorm';
import type { Model } from 'mongoose';
import type { Permission } from '../typeorm/permission.entity';
import type { Role } from '../typeorm/role.entity';
import type { Administrator } from '../typeorm/administrator.entity';
import type { PermissionDocument } from '../mongoose/permission.schema';
import type { RoleDocument } from '../mongoose/role.schema';
import type { RolePermissionDocument } from '../mongoose/role-permission.schema';
import type { AdministratorDocument } from '../mongoose/administrator.schema';
import { generatePermissionsSeed, DEFAULT_ROLES } from './permissions.seed';

const SALT_ROUNDS = 12;

/**
 * Super Admin configuration
 */
export interface SuperAdminConfig {
  email: string;
  password: string;
  displayName: string;
  phone?: string;
}

/**
 * Seed result
 */
export interface SeedResult {
  permissions: number;
  roles: number;
  administrators: number;
}

/**
 * Seed database using TypeORM
 */
export async function seedRBACTypeORM(
  dataSource: DataSource,
  superAdminConfig: SuperAdminConfig,
): Promise<SeedResult> {
  const permissionRepo = dataSource.getRepository('Permission') as Repository<Permission>;
  const roleRepo = dataSource.getRepository('Role') as Repository<Role>;
  const adminRepo = dataSource.getRepository('Administrator') as Repository<Administrator>;

  let permissionsCreated = 0;
  let rolesCreated = 0;
  let adminsCreated = 0;

  // 1. Create permissions
  console.log('📋 Creating permissions...');
  const permissionSeeds = generatePermissionsSeed();

  for (const seed of permissionSeeds) {
    const existing = await permissionRepo.findOne({
      where: { action: seed.action, subject: seed.subject },
    });

    if (!existing) {
      await permissionRepo.save(permissionRepo.create(seed));
      permissionsCreated++;
    }
  }
  console.log(`   Created ${permissionsCreated} permissions`);

  // 2. Create roles
  console.log('🎭 Creating roles...');
  for (const roleDef of DEFAULT_ROLES) {
    let role = await roleRepo.findOne({ where: { key: roleDef.key } });

    if (!role) {
      // Find permissions for this role
      const permissions: Permission[] = [];

      for (const permDef of roleDef.permissions) {
        const perm = await permissionRepo.findOne({
          where: { action: permDef.action, subject: permDef.subject },
        });
        if (perm) {
          permissions.push(perm);
        }
      }

      role = roleRepo.create({
        key: roleDef.key,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: roleDef.isSystem,
        group: roleDef.group,
        permissions,
      });

      await roleRepo.save(role);
      rolesCreated++;
    }
  }
  console.log(`   Created ${rolesCreated} roles`);

  // 3. Create SuperAdmin account
  console.log('👤 Creating SuperAdmin account...');
  const existingAdmin = await adminRepo.findOne({
    where: { email: superAdminConfig.email.toLowerCase() },
  });

  if (!existingAdmin) {
    const superAdminRole = await roleRepo.findOne({ where: { key: 'super_admin' } });

    if (!superAdminRole) {
      throw new Error('SuperAdmin role not found. Please create roles first.');
    }

    const passwordHash = await bcrypt.hash(superAdminConfig.password, SALT_ROUNDS);

    const adminData: Record<string, unknown> = {
      email: superAdminConfig.email.toLowerCase(),
      passwordHash,
      displayName: superAdminConfig.displayName,
      roleId: superAdminRole.id,
      isActive: true,
    };

    if (superAdminConfig.phone !== undefined) {
      adminData['phone'] = superAdminConfig.phone;
    }

    const admin = adminRepo.create(adminData as any);

    await adminRepo.save(admin);
    adminsCreated++;
    console.log(`   Created SuperAdmin: ${superAdminConfig.email}`);
  } else {
    console.log(`   SuperAdmin already exists: ${superAdminConfig.email}`);
  }

  return {
    permissions: permissionsCreated,
    roles: rolesCreated,
    administrators: adminsCreated,
  };
}

/**
 * Seed database using Mongoose
 */
export async function seedRBACMongoose(
  models: {
    Permission: Model<PermissionDocument>;
    Role: Model<RoleDocument>;
    RolePermission: Model<RolePermissionDocument>;
    Administrator: Model<AdministratorDocument>;
  },
  superAdminConfig: SuperAdminConfig,
): Promise<SeedResult> {
  const { Permission, Role, RolePermission, Administrator } = models;

  let permissionsCreated = 0;
  let rolesCreated = 0;
  let adminsCreated = 0;

  // 1. Create permissions
  console.log('📋 Creating permissions...');
  const permissionSeeds = generatePermissionsSeed();

  for (const seed of permissionSeeds) {
    const existing = await Permission.findOne({
      action: seed.action,
      subject: seed.subject,
    });

    if (!existing) {
      await Permission.create(seed);
      permissionsCreated++;
    }
  }
  console.log(`   Created ${permissionsCreated} permissions`);

  // 2. Create roles and role_permissions
  console.log('🎭 Creating roles...');
  for (const roleDef of DEFAULT_ROLES) {
    let role = await Role.findOne({ key: roleDef.key });

    if (!role) {
      role = await Role.create({
        key: roleDef.key,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: roleDef.isSystem,
        group: roleDef.group,
      });

      // Create role_permissions
      for (const permDef of roleDef.permissions) {
        const permission = await Permission.findOne({
          action: permDef.action,
          subject: permDef.subject,
        });

        if (permission) {
          await RolePermission.create({
            role: role._id,
            permission: permission._id,
          });
        }
      }

      rolesCreated++;
    }
  }
  console.log(`   Created ${rolesCreated} roles`);

  // 3. Create SuperAdmin account
  console.log('👤 Creating SuperAdmin account...');
  const existingAdmin = await Administrator.findOne({
    email: superAdminConfig.email.toLowerCase(),
  });

  if (!existingAdmin) {
    const superAdminRole = await Role.findOne({ key: 'super_admin' });

    if (!superAdminRole) {
      throw new Error('SuperAdmin role not found. Please create roles first.');
    }

    const passwordHash = await bcrypt.hash(superAdminConfig.password, SALT_ROUNDS);

    await Administrator.create({
      email: superAdminConfig.email.toLowerCase(),
      passwordHash,
      displayName: superAdminConfig.displayName,
      phone: superAdminConfig.phone,
      role: superAdminRole._id,
      isActive: true,
    });

    adminsCreated++;
    console.log(`   Created SuperAdmin: ${superAdminConfig.email}`);
  } else {
    console.log(`   SuperAdmin already exists: ${superAdminConfig.email}`);
  }

  return {
    permissions: permissionsCreated,
    roles: rolesCreated,
    administrators: adminsCreated,
  };
}

/**
 * CLI-friendly seed function
 */
export async function runSeed(
  type: 'typeorm' | 'mongoose',
  connection: DataSource | { models: any },
  config: SuperAdminConfig,
): Promise<void> {
  console.log('\n🌱 Starting RBAC seed...\n');

  try {
    let result: SeedResult;

    if (type === 'typeorm') {
      result = await seedRBACTypeORM(connection as DataSource, config);
    } else {
      result = await seedRBACMongoose((connection as any).models, config);
    }

    console.log('\n✅ Seed completed successfully!');
    console.log(`   Permissions: ${result.permissions}`);
    console.log(`   Roles: ${result.roles}`);
    console.log(`   Administrators: ${result.administrators}\n`);
  } catch (error) {
    console.error('\n❌ Seed failed:', error);
    throw error;
  }
}
