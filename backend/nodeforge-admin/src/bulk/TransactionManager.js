/**
 * TransactionManager
 * 
 * Manages database transactions for bulk operations and ensures data consistency.
 */

class TransactionManager {
  constructor(sequelize) {
    this.sequelize = sequelize;
  }

  /**
   * Execute callback within a transaction
   * Automatically commits on success, rolls back on error
   */
  async executeInTransaction(callback) {
    const transaction = await this.sequelize.transaction();
    
    try {
      const result = await callback(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Execute multiple operations in a single transaction
   */
  async bulkOperationWithTransaction(operations) {
    return this.executeInTransaction(async (transaction) => {
      const results = [];
      
      for (const operation of operations) {
        const result = await operation(transaction);
        results.push(result);
      }
      
      return results;
    });
  }

  /**
   * Execute operations in batches with transactions
   * Each batch is a separate transaction
   */
  async batchedTransaction(items, batchSize, operationFn) {
    const results = {
      successful: [],
      failed: [],
      errors: []
    };

    // Split into batches
    const batches = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }

    // Process each batch in a transaction
    for (const batch of batches) {
      try {
        await this.executeInTransaction(async (transaction) => {
          for (const item of batch) {
            try {
              await operationFn(item, transaction);
              results.successful.push(item);
            } catch (error) {
              results.failed.push(item);
              results.errors.push({ item, error: error.message });
              throw error; // Rollback entire batch
            }
          }
        });
      } catch (error) {
        // Batch failed, items already marked as failed
        console.error('Batch transaction failed:', error);
      }
    }

    return results;
  }

  /**
   * Execute operations with savepoints for partial rollback
   */
  async withSavepoint(transaction, name, callback) {
    await transaction.query(`SAVEPOINT ${name}`);
    
    try {
      const result = await callback(transaction);
      await transaction.query(`RELEASE SAVEPOINT ${name}`);
      return result;
    } catch (error) {
      await transaction.query(`ROLLBACK TO SAVEPOINT ${name}`);
      throw error;
    }
  }

  /**
   * Check if currently in a transaction
   */
  isInTransaction(transaction) {
    return transaction && !transaction.finished;
  }

  /**
   * Get transaction isolation level
   */
  async setIsolationLevel(transaction, level) {
    // Levels: READ_UNCOMMITTED, READ_COMMITTED, REPEATABLE_READ, SERIALIZABLE
    const validLevels = [
      'READ UNCOMMITTED',
      'READ COMMITTED',
      'REPEATABLE READ',
      'SERIALIZABLE'
    ];

    if (!validLevels.includes(level)) {
      throw new Error(`Invalid isolation level: ${level}`);
    }

    await transaction.query(`SET TRANSACTION ISOLATION LEVEL ${level}`);
  }
}

module.exports = TransactionManager;
