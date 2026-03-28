/**
 * Unit tests for CASL Mongoose Integration
 *
 * Tests pure functions that don't require MongoDB connection.
 */

import { AbilityBuilder, createMongoAbility } from '@casl/ability';
import {
  buildAccessibleFilter,
  canAccessDocument,
  getAccessibleFields,
  ownershipCondition,
  organizationCondition,
  statusCondition,
} from '../casl/mongoose.integration';
import type { AppAbility } from '../casl/ability.types';

// Helper to create test abilities
function createAbility(
  define: (
    can: AbilityBuilder<AppAbility>['can'],
    cannot: AbilityBuilder<AppAbility>['cannot'],
  ) => void,
): AppAbility {
  const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility as any);
  define(can, cannot);
  return build() as unknown as AppAbility;
}

// Mock document for testing
interface MockDocument {
  _id: string;
  userId: string;
  organizationId: string;
  status: string;
  title: string;
  toObject: () => MockDocumentData;
}

interface MockDocumentData {
  _id: string;
  userId: string;
  organizationId: string;
  status: string;
  title: string;
}

function createMockDocument(data: Partial<MockDocument>): MockDocument {
  const docData: MockDocumentData = {
    _id: data._id || 'doc123',
    userId: data.userId || 'user123',
    organizationId: data.organizationId || 'org123',
    status: data.status || 'draft',
    title: data.title || 'Test Document',
  };

  return {
    ...docData,
    toObject: () => docData,
  };
}

describe('CASL Mongoose Integration', () => {
  describe('buildAccessibleFilter', () => {
    it("should return empty filter for 'manage all' permission", () => {
      const ability = createAbility((can) => {
        can('manage', 'all');
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({});
    });

    it('should return impossible filter when no rules exist', () => {
      const ability = createAbility(() => {
        // No permissions
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({ _id: { $exists: false } });
    });

    it('should return empty filter for unconditional permission', () => {
      const ability = createAbility((can) => {
        can('read', 'Content');
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({});
    });

    it('should return condition filter for conditional permission', () => {
      const ability = createAbility((can) => {
        can('read', 'Content', { userId: 'user123' } as any);
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({ userId: 'user123' });
    });

    it('should return $or filter for multiple conditions', () => {
      const ability = createAbility((can) => {
        can('read', 'Content', { userId: 'user123' } as any);
        can('read', 'Content', { status: 'published' } as any);
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      // Order doesn't matter for MongoDB, check that $or contains both conditions
      expect(filter).toHaveProperty('$or');
      expect((filter as any).$or).toHaveLength(2);
      expect((filter as any).$or).toContainEqual({ userId: 'user123' });
      expect((filter as any).$or).toContainEqual({ status: 'published' });
    });

    it('should return impossible filter for different subject', () => {
      const ability = createAbility((can) => {
        can('read', 'User'); // Different subject
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({ _id: { $exists: false } });
    });

    it('should return impossible filter for different action', () => {
      const ability = createAbility((can) => {
        can('create', 'Content'); // Different action
      });

      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({ _id: { $exists: false } });
    });
  });

  describe('canAccessDocument', () => {
    it('should return false for null document', () => {
      const ability = createAbility((can) => {
        can('read', 'Content');
      });

      const result = canAccessDocument(ability, 'read', 'Content', null);
      expect(result).toBe(false);
    });

    it("should return true for 'manage all' permission", () => {
      const ability = createAbility((can) => {
        can('manage', 'all');
      });

      const doc = createMockDocument({ userId: 'anyone' });
      const result = canAccessDocument(ability, 'read', 'Content', doc as any);
      expect(result).toBe(true);
    });

    it('should return true for unconditional permission', () => {
      const ability = createAbility((can) => {
        can('read', 'Content');
      });

      const doc = createMockDocument({});
      const result = canAccessDocument(ability, 'read', 'Content', doc as any);
      expect(result).toBe(true);
    });

    it('should return true when document matches condition', () => {
      const ability = createAbility((can) => {
        can('read', 'Content', { userId: 'user123' } as any);
      });

      const doc = createMockDocument({ userId: 'user123' });
      const result = canAccessDocument(ability, 'read', 'Content', doc as any);
      expect(result).toBe(true);
    });

    it('should return false when document does not match condition', () => {
      const ability = createAbility((can) => {
        can('read', 'Content', { userId: 'user123' } as any);
      });

      const doc = createMockDocument({ userId: 'different-user' });
      const result = canAccessDocument(ability, 'read', 'Content', doc as any);
      expect(result).toBe(false);
    });

    it('should return false when no permission exists', () => {
      const ability = createAbility(() => {
        // No permissions
      });

      const doc = createMockDocument({});
      const result = canAccessDocument(ability, 'read', 'Content', doc as any);
      expect(result).toBe(false);
    });

    it('should handle $in operator in conditions', () => {
      const ability = createAbility((can) => {
        can('read', 'Content', { status: { $in: ['published', 'review'] } } as any);
      });

      const publishedDoc = createMockDocument({ status: 'published' });
      const draftDoc = createMockDocument({ status: 'draft' });

      expect(canAccessDocument(ability, 'read', 'Content', publishedDoc as any)).toBe(true);
      expect(canAccessDocument(ability, 'read', 'Content', draftDoc as any)).toBe(false);
    });
  });

  describe('getAccessibleFields', () => {
    it("should return all safe fields for 'manage all' permission", () => {
      const ability = createAbility((can) => {
        can('manage', 'all');
      });

      const allFields = ['id', 'name', 'email', 'passwordHash'];
      const forbiddenFields = ['passwordHash'];

      const result = getAccessibleFields(ability, 'read', 'User', allFields, forbiddenFields);
      expect(result).toEqual(['id', 'name', 'email']);
    });

    it('should filter out forbidden fields', () => {
      const ability = createAbility((can) => {
        can('read', 'User');
      });

      const allFields = ['id', 'name', 'email', 'passwordHash', 'salary'];
      const forbiddenFields = ['passwordHash', 'salary'];

      const result = getAccessibleFields(ability, 'read', 'User', allFields, forbiddenFields);
      expect(result).toEqual(['id', 'name', 'email']);
    });
  });

  describe('Condition Helpers', () => {
    describe('ownershipCondition', () => {
      it('should create ownership condition', () => {
        const condition = ownershipCondition('authorId', 'user123');
        expect(condition).toEqual({ authorId: 'user123' });
      });

      it('should work with different field names', () => {
        const condition = ownershipCondition('createdBy', 'admin456');
        expect(condition).toEqual({ createdBy: 'admin456' });
      });
    });

    describe('organizationCondition', () => {
      it('should create organization condition', () => {
        const condition = organizationCondition('orgId', 'org123');
        expect(condition).toEqual({ orgId: 'org123' });
      });
    });

    describe('statusCondition', () => {
      it('should create single status condition', () => {
        const condition = statusCondition('status', 'published');
        expect(condition).toEqual({ status: 'published' });
      });

      it('should create multiple status condition with $in', () => {
        const condition = statusCondition('status', ['draft', 'published']);
        expect(condition).toEqual({ status: { $in: ['draft', 'published'] } });
      });
    });
  });

  describe('Integration scenarios', () => {
    it("should handle 'users can only read their own orders' scenario", () => {
      const currentUserId = 'user123';

      const ability = createAbility((can) => {
        can('read', 'Content', ownershipCondition('userId', currentUserId) as any);
        can('update', 'Content', ownershipCondition('userId', currentUserId) as any);
        can('delete', 'Content', ownershipCondition('userId', currentUserId) as any);
      });

      // User's own document
      const ownDoc = createMockDocument({ userId: currentUserId });
      expect(canAccessDocument(ability, 'read', 'Content', ownDoc as any)).toBe(true);
      expect(canAccessDocument(ability, 'update', 'Content', ownDoc as any)).toBe(true);
      expect(canAccessDocument(ability, 'delete', 'Content', ownDoc as any)).toBe(true);

      // Other user's document
      const otherDoc = createMockDocument({ userId: 'other-user' });
      expect(canAccessDocument(ability, 'read', 'Content', otherDoc as any)).toBe(false);
      expect(canAccessDocument(ability, 'update', 'Content', otherDoc as any)).toBe(false);
      expect(canAccessDocument(ability, 'delete', 'Content', otherDoc as any)).toBe(false);
    });

    it("should handle 'editors can read all but only edit own' scenario", () => {
      const editorId = 'editor123';

      const ability = createAbility((can) => {
        can('read', 'Content'); // Can read all
        can('update', 'Content', { authorId: editorId } as any); // Can only update own
      });

      const ownArticle = createMockDocument({ userId: editorId });
      // Manually add authorId to match the condition
      (ownArticle as any).authorId = editorId;
      ownArticle.toObject = () => ({ ...ownArticle, authorId: editorId });

      const otherArticle = createMockDocument({ userId: 'other' });
      (otherArticle as any).authorId = 'other-author';
      otherArticle.toObject = () => ({ ...otherArticle, authorId: 'other-author' });

      // Can read both
      expect(canAccessDocument(ability, 'read', 'Content', ownArticle as any)).toBe(true);
      expect(canAccessDocument(ability, 'read', 'Content', otherArticle as any)).toBe(true);

      // Can only update own
      expect(canAccessDocument(ability, 'update', 'Content', ownArticle as any)).toBe(true);
      expect(canAccessDocument(ability, 'update', 'Content', otherArticle as any)).toBe(false);
    });

    it("should handle 'public users can only read published content' scenario", () => {
      const ability = createAbility((can) => {
        can('read', 'Content', statusCondition('status', 'published') as any);
      });

      const publishedDoc = createMockDocument({ status: 'published' });
      const draftDoc = createMockDocument({ status: 'draft' });
      const archivedDoc = createMockDocument({ status: 'archived' });

      expect(canAccessDocument(ability, 'read', 'Content', publishedDoc as any)).toBe(true);
      expect(canAccessDocument(ability, 'read', 'Content', draftDoc as any)).toBe(false);
      expect(canAccessDocument(ability, 'read', 'Content', archivedDoc as any)).toBe(false);
    });

    it('should handle multi-tenant organization filtering', () => {
      const userOrgId = 'org-acme';

      const ability = createAbility((can) => {
        can('read', 'Content', organizationCondition('organizationId', userOrgId) as any);
        can('create', 'Content');
      });

      const sameOrgDoc = createMockDocument({ organizationId: userOrgId });
      const differentOrgDoc = createMockDocument({ organizationId: 'org-competitor' });

      expect(canAccessDocument(ability, 'read', 'Content', sameOrgDoc as any)).toBe(true);
      expect(canAccessDocument(ability, 'read', 'Content', differentOrgDoc as any)).toBe(false);

      // Filter should only return same org documents
      const filter = buildAccessibleFilter(ability, 'read', 'Content');
      expect(filter).toEqual({ organizationId: userOrgId });
    });
  });
});
