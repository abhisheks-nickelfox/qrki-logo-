/**
 * CRUD Controller - Generic controller for all CRUD operations
 * Uses OperationPipeline for standardized execution
 */
class CRUDController {
  constructor(adminCore) {
    this.adminCore = adminCore;
  }

  /**
   * List all records (GET /admin/:model)
   */
  async list(req, res, next) {
    try {
      const { model } = req.params;
      const params = {
        limit: req.query.limit,
        offset: req.query.offset,
        sort: req.query.sort,
        filter: req.query.filter,
        search: req.query.search,
        include: req.query.include
      };

      console.log('=== CRUDController.list ===');
      console.log('Model:', model);
      console.log('Params:', params);

      const result = await this.adminCore.execute('findAll', model, {
        params,
        user: req.user,
        req
      });

      console.log('Result from adminCore.execute:');
      console.log('- result.response type:', typeof result.response);
      console.log('- result.response.data length:', result.response?.data?.length);
      console.log('- result.response.meta:', JSON.stringify(result.response?.meta));
      console.log('- Sending to client...');

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get single record (GET /admin/:model/:id)
   */
  async show(req, res, next) {
    try {
      const { model, id } = req.params;
      const params = {
        id,
        include: req.query.include
      };

      const result = await this.adminCore.execute('findOne', model, {
        params,
        user: req.user,
        req
      });

      if (!result.result) {
        return res.status(404).json({
          success: false,
          error: 'Record not found'
        });
      }

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create new record (POST /admin/:model)
   */
  async create(req, res, next) {
    try {
      const { model } = req.params;
      const data = req.body;

      const result = await this.adminCore.execute('create', model, {
        data,
        user: req.user,
        req
      });

      res.status(201).json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update record (PUT /admin/:model/:id)
   */
  async update(req, res, next) {
    try {
      const { model, id } = req.params;
      const data = req.body;

      const result = await this.adminCore.execute('update', model, {
        params: { id },
        data,
        user: req.user,
        req
      });

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete record (DELETE /admin/:model/:id)
   */
  async delete(req, res, next) {
    try {
      const { model, id } = req.params;

      const result = await this.adminCore.execute('delete', model, {
        params: { id },
        user: req.user,
        req
      });

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Count records (GET /admin/:model/count)
   */
  async count(req, res, next) {
    try {
      const { model } = req.params;
      const params = {
        filter: req.query.filter,
        search: req.query.search
      };

      const result = await this.adminCore.execute('count', model, {
        params,
        user: req.user,
        req
      });

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk delete records (POST /admin/:model/bulk-delete)
   * Body: { ids: [1, 2, 3] }
   */
  async bulkDelete(req, res, next) {
    try {
      const { model } = req.params;
      const { ids } = req.body;

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid request: ids array is required'
        });
      }

      const result = await this.adminCore.execute('bulkDelete', model, {
        params: { ids },
        user: req.user,
        req
      });

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk update records (POST /admin/:model/bulk-update)
   * Body: { ids: [1, 2, 3], data: { field: value } }
   */
  async bulkUpdate(req, res, next) {
    try {
      const { model } = req.params;
      const { ids, data } = req.body;

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid request: ids array is required'
        });
      }

      if (!data || typeof data !== 'object') {
        return res.status(400).json({
          success: false,
          error: 'Invalid request: data object is required'
        });
      }

      const result = await this.adminCore.execute('bulkUpdate', model, {
        params: { ids },
        data,
        user: req.user,
        req
      });

      res.json(result.response);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = CRUDController;
