const FieldNameNormalizer = require('../src/utils/FieldNameNormalizer');
const { DataNormalizer } = require('../src/validation/DataNormalizer');

describe('FieldNameNormalizer Integration', () => {
  test('should normalize field names in DataNormalizer', () => {
    const rawFields = {
      'user_id': { type: 'INTEGER', primaryKey: true },
      'first_name': { type: 'STRING' },
      'created_at': { type: 'DATE' },
      'email': { type: 'STRING' }
    };

    const options = {
      fieldNaming: {
        enabled: true,
        preserveOriginal: true,
        customMappings: {}
      }
    };

    const normalizedFields = DataNormalizer.normalizeFields(rawFields, 'SequelizeAdapter', options);

    // Check that field names are normalized
    expect(normalizedFields).toHaveProperty('userId');
    expect(normalizedFields).toHaveProperty('firstName');
    expect(normalizedFields).toHaveProperty('createdAt');
    expect(normalizedFields).toHaveProperty('email');

    // Check that original names are preserved
    expect(normalizedFields.userId.originalName).toBe('user_id');
    expect(normalizedFields.firstName.originalName).toBe('first_name');
    expect(normalizedFields.createdAt.originalName).toBe('created_at');
    expect(normalizedFields.email.originalName).toBe('email');

    // Check that normalized names are correct
    expect(normalizedFields.userId.name).toBe('userId');
    expect(normalizedFields.firstName.name).toBe('firstName');
    expect(normalizedFields.createdAt.name).toBe('createdAt');
    expect(normalizedFields.email.name).toBe('email');
  });

  test('should work when field naming is disabled', () => {
    const rawFields = {
      'user_id': { type: 'INTEGER', primaryKey: true },
      'first_name': { type: 'STRING' }
    };

    const options = {
      fieldNaming: {
        enabled: false
      }
    };

    const normalizedFields = DataNormalizer.normalizeFields(rawFields, 'SequelizeAdapter', options);

    // Field names should remain unchanged
    expect(normalizedFields).toHaveProperty('user_id');
    expect(normalizedFields).toHaveProperty('first_name');
    expect(normalizedFields.user_id.name).toBe('user_id');
    expect(normalizedFields.first_name.name).toBe('first_name');
  });

  test('should use custom mappings', () => {
    const rawFields = {
      'user_id': { type: 'INTEGER', primaryKey: true }
    };

    const options = {
      fieldNaming: {
        enabled: true,
        customMappings: {
          'user_id': 'customUserId'
        }
      }
    };

    const normalizedFields = DataNormalizer.normalizeFields(rawFields, 'SequelizeAdapter', options);

    expect(normalizedFields).toHaveProperty('customUserId');
    expect(normalizedFields.customUserId.name).toBe('customUserId');
    expect(normalizedFields.customUserId.originalName).toBe('user_id');
  });
});