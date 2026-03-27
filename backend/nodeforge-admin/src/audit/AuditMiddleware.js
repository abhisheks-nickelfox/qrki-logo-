/**
 * Audit Middleware
 * Automatically logs CRUD operations
 */

class AuditMiddleware {
  constructor(auditLogger) {
    this.auditLogger = auditLogger;
  }

  /**
   * Extract request context for audit logging
   */
  extractContext(req) {
    return {
      user: req.user || null,
      ipAddress: req.ip || req.connection?.remoteAddress || null,
      userAgent: req.get('user-agent') || null
    };
  }

  /**
   * Middleware to log CREATE operations
   */
  logCreate() {
    return async (req, res, next) => {
      // Store original send function
      const originalSend = res.send;

      // Override send to capture response
      res.send = function (data) {
        // Restore original send
        res.send = originalSend;

        // Log if successful
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const context = this.extractContext(req);
          const { model } = req.params;
          
          // Parse response to get created record
          let recordId = null;
          let newValues = req.body;
          
          try {
            const responseData = JSON.parse(data);
            if (responseData.data && responseData.data.id) {
              recordId = responseData.data.id;
              newValues = responseData.data;
            }
          } catch (e) {
            // Ignore parse errors
          }

          this.auditLogger.logCreate({
            modelName: model,
            recordId,
            user: context.user,
            newValues,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent
          }).catch(err => console.error('Audit logging failed:', err));
        }

        // Send response
        return originalSend.call(res, data);
      }.bind(this);

      next();
    };
  }

  /**
   * Middleware to log UPDATE operations
   */
  logUpdate() {
    return async (req, res, next) => {
      const { model, id } = req.params;
      const context = this.extractContext(req);

      // Fetch old values before update
      try {
        const modelRegistry = req.app.get('adminCore')?.get('modelRegistry');
        if (modelRegistry) {
          const Model = modelRegistry.get(model);
          const oldRecord = await Model.findByPk(id);
          
          if (oldRecord) {
            req.auditOldValues = oldRecord.toJSON();
          }
        }
      } catch (err) {
        console.error('Failed to fetch old values for audit:', err);
      }

      // Store original send function
      const originalSend = res.send;

      // Override send to capture response
      res.send = function (data) {
        // Restore original send
        res.send = originalSend;

        // Log if successful
        if (res.statusCode >= 200 && res.statusCode < 300) {
          this.auditLogger.logUpdate({
            modelName: model,
            recordId: id,
            user: context.user,
            oldValues: req.auditOldValues || null,
            newValues: req.body,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent
          }).catch(err => console.error('Audit logging failed:', err));
        }

        // Send response
        return originalSend.call(res, data);
      }.bind(this);

      next();
    };
  }

  /**
   * Middleware to log DELETE operations
   */
  logDelete() {
    return async (req, res, next) => {
      const { model, id } = req.params;
      const context = this.extractContext(req);

      // Fetch old values before delete
      try {
        const modelRegistry = req.app.get('adminCore')?.get('modelRegistry');
        if (modelRegistry) {
          const Model = modelRegistry.get(model);
          const oldRecord = await Model.findByPk(id);
          
          if (oldRecord) {
            req.auditOldValues = oldRecord.toJSON();
          }
        }
      } catch (err) {
        console.error('Failed to fetch old values for audit:', err);
      }

      // Store original send function
      const originalSend = res.send;

      // Override send to capture response
      res.send = function (data) {
        // Restore original send
        res.send = originalSend;

        // Log if successful
        if (res.statusCode >= 200 && res.statusCode < 300) {
          this.auditLogger.logDelete({
            modelName: model,
            recordId: id,
            user: context.user,
            oldValues: req.auditOldValues || null,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent
          }).catch(err => console.error('Audit logging failed:', err));
        }

        // Send response
        return originalSend.call(res, data);
      }.bind(this);

      next();
    };
  }

  /**
   * Middleware to log BULK operations
   */
  logBulk() {
    return async (req, res, next) => {
      const { model } = req.params;
      const context = this.extractContext(req);
      const { ids, data } = req.body;

      // Store original send function
      const originalSend = res.send;

      // Override send to capture response
      res.send = function (responseData) {
        // Restore original send
        res.send = originalSend;

        // Log if successful
        if (res.statusCode >= 200 && res.statusCode < 300) {
          // Determine if it's bulk update or bulk delete
          const isBulkUpdate = data !== undefined;

          if (isBulkUpdate) {
            this.auditLogger.logBulkUpdate({
              modelName: model,
              recordIds: ids,
              user: context.user,
              changes: data,
              ipAddress: context.ipAddress,
              userAgent: context.userAgent
            }).catch(err => console.error('Audit logging failed:', err));
          } else {
            this.auditLogger.logBulkDelete({
              modelName: model,
              recordIds: ids,
              user: context.user,
              ipAddress: context.ipAddress,
              userAgent: context.userAgent
            }).catch(err => console.error('Audit logging failed:', err));
          }
        }

        // Send response
        return originalSend.call(res, responseData);
      }.bind(this);

      next();
    };
  }
}

module.exports = AuditMiddleware;
