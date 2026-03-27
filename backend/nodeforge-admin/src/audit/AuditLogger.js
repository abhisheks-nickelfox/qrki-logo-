/**
 * Audit Logger
 * Tracks all CRUD operations with who/when/what information
 */

class AuditLogger {
  constructor(auditModel) {
    this.auditModel = auditModel;
    this.enabled = true;
  }

  /**
   * Log a CRUD operation
   * @param {Object} options - Audit log options
   * @param {string} options.action - Action performed (CREATE, READ, UPDATE, DELETE, BULK_UPDATE, BULK_DELETE)
   * @param {string} options.modelName - Name of the model
   * @param {number|string} options.recordId - ID of the record
   * @param {Object} options.user - User who performed the action
   * @param {Object} options.oldValues - Previous values (for UPDATE)
   * @param {Object} options.newValues - New values (for CREATE/UPDATE)
   * @param {string} options.ipAddress - IP address of the request
   * @param {string} options.userAgent - User agent string
   * @param {Object} options.metadata - Additional metadata
   */
  async log({
    action,
    modelName,
    recordId,
    user,
    oldValues = null,
    newValues = null,
    ipAddress = null,
    userAgent = null,
    metadata = {}
  }) {
    if (!this.enabled) {
      return;
    }

    try {
      await this.auditModel.create({
        action,
        modelName,
        recordId: recordId ? String(recordId) : null,
        userId: user?.id || null,
        username: user?.username || 'system',
        userRole: user?.role || null,
        oldValues: oldValues ? JSON.stringify(oldValues) : null,
        newValues: newValues ? JSON.stringify(newValues) : null,
        ipAddress,
        userAgent,
        metadata: Object.keys(metadata).length > 0 ? JSON.stringify(metadata) : null,
        timestamp: new Date()
      });
    } catch (error) {
      // Don't throw errors from audit logging - just log them
      console.error('Audit logging failed:', error);
    }
  }

  /**
   * Log a CREATE operation
   */
  async logCreate({ modelName, recordId, user, newValues, ipAddress, userAgent, metadata }) {
    return this.log({
      action: 'CREATE',
      modelName,
      recordId,
      user,
      newValues,
      ipAddress,
      userAgent,
      metadata
    });
  }

  /**
   * Log a READ operation
   */
  async logRead({ modelName, recordId, user, ipAddress, userAgent, metadata }) {
    return this.log({
      action: 'READ',
      modelName,
      recordId,
      user,
      ipAddress,
      userAgent,
      metadata
    });
  }

  /**
   * Log an UPDATE operation
   */
  async logUpdate({ modelName, recordId, user, oldValues, newValues, ipAddress, userAgent, metadata }) {
    return this.log({
      action: 'UPDATE',
      modelName,
      recordId,
      user,
      oldValues,
      newValues,
      ipAddress,
      userAgent,
      metadata
    });
  }

  /**
   * Log a DELETE operation
   */
  async logDelete({ modelName, recordId, user, oldValues, ipAddress, userAgent, metadata }) {
    return this.log({
      action: 'DELETE',
      modelName,
      recordId,
      user,
      oldValues,
      ipAddress,
      userAgent,
      metadata
    });
  }

  /**
   * Log a BULK_UPDATE operation
   */
  async logBulkUpdate({ modelName, recordIds, user, changes, ipAddress, userAgent, metadata }) {
    return this.log({
      action: 'BULK_UPDATE',
      modelName,
      recordId: null,
      user,
      newValues: changes,
      ipAddress,
      userAgent,
      metadata: { ...metadata, recordIds, count: recordIds.length }
    });
  }

  /**
   * Log a BULK_DELETE operation
   */
  async logBulkDelete({ modelName, recordIds, user, ipAddress, userAgent, metadata }) {
    return this.log({
      action: 'BULK_DELETE',
      modelName,
      recordId: null,
      user,
      ipAddress,
      userAgent,
      metadata: { ...metadata, recordIds, count: recordIds.length }
    });
  }

  /**
   * Get audit logs for a specific record
   */
  async getRecordHistory(modelName, recordId, options = {}) {
    const { limit = 50, offset = 0 } = options;

    return this.auditModel.findAll({
      where: {
        modelName,
        recordId: String(recordId)
      },
      order: [['timestamp', 'DESC']],
      limit,
      offset
    });
  }

  /**
   * Get audit logs for a user
   */
  async getUserActivity(userId, options = {}) {
    const { limit = 50, offset = 0, modelName = null } = options;

    const where = { userId };
    if (modelName) {
      where.modelName = modelName;
    }

    return this.auditModel.findAll({
      where,
      order: [['timestamp', 'DESC']],
      limit,
      offset
    });
  }

  /**
   * Get recent audit logs
   */
  async getRecentLogs(options = {}) {
    const { limit = 100, offset = 0, modelName = null, action = null } = options;

    const where = {};
    if (modelName) {
      where.modelName = modelName;
    }
    if (action) {
      where.action = action;
    }

    return this.auditModel.findAll({
      where,
      order: [['timestamp', 'DESC']],
      limit,
      offset
    });
  }

  /**
   * Enable audit logging
   */
  enable() {
    this.enabled = true;
  }

  /**
   * Disable audit logging
   */
  disable() {
    this.enabled = false;
  }

  /**
   * Check if audit logging is enabled
   */
  isEnabled() {
    return this.enabled;
  }
}

module.exports = AuditLogger;
