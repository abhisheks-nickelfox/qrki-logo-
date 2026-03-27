/**
 * RequestParser - Parse HTTP requests into core format
 * Framework-agnostic request parsing
 */

class RequestParser {
  /**
   * Parse list/findAll request
   * @param {Object} req - HTTP request object
   * @returns {Object} Parsed options for core engine
   */
  parseListRequest(req) {
    const query = req.query || {};
    
    const limit = parseInt(query.limit) || 20;
    
    const options = {
      limit
    };

    // Handle both offset-based and page-based pagination
    if (query.offset !== undefined) {
      // Offset-based pagination (used by UI)
      const offset = parseInt(query.offset) || 0;
      options.offset = offset;
      options.page = Math.floor(offset / limit) + 1;
    } else {
      // Page-based pagination (fallback)
      options.page = parseInt(query.page) || 1;
      options.offset = (options.page - 1) * limit;
    }

    // Parse filters
    if (query.filters) {
      try {
        options.filters = typeof query.filters === 'string' 
          ? JSON.parse(query.filters)
          : query.filters;
      } catch (e) {
        options.filters = {};
      }
    }

    // Parse search
    if (query.search) {
      options.search = query.search;
    }

    // Parse sort (supports: "field", "-field", "field,-otherField")
    if (query.sort) {
      options.sort = query.sort;
    }

    return options;
  }

  /**
   * Parse create request
   * @param {Object} req - HTTP request object
   * @returns {Object} Data for creation
   */
  parseCreateRequest(req) {
    return req.body || {};
  }

  /**
   * Parse update request
   * @param {Object} req - HTTP request object
   * @returns {Object} Data for update
   */
  parseUpdateRequest(req) {
    return req.body || {};
  }

  /**
   * Parse bulk delete request
   * @param {Object} req - HTTP request object
   * @returns {Array} Array of IDs
   */
  parseBulkDeleteRequest(req) {
    const body = req.body || {};
    return body.ids || [];
  }

  /**
   * Parse bulk update request
   * @param {Object} req - HTTP request object
   * @returns {Object} { ids, data }
   */
  parseBulkUpdateRequest(req) {
    const body = req.body || {};
    return {
      ids: body.ids || [],
      data: body.data || {}
    };
  }

  /**
   * Parse custom action request
   * @param {Object} req - HTTP request object
   * @returns {Object} { ids, params }
   */
  parseCustomActionRequest(req) {
    const body = req.body || {};
    return {
      ids: body.ids || [],
      params: body.params || {}
    };
  }

  /**
   * Extract user context from request
   * @param {Object} req - HTTP request object
   * @returns {Object} User context
   */
  extractUser(req) {
    // Try common locations for user data
    return req.user || req.session?.user || { id: null, role: 'guest' };
  }

  /**
   * Extract model name from request
   * @param {Object} req - HTTP request object
   * @returns {string} Model name
   */
  extractModelName(req) {
    // From route params (e.g., /api/products -> Product)
    const modelName = req.params.model || req.params.resource;
    
    if (!modelName) {
      throw new Error('Model name not found in request');
    }

    // Capitalize first letter
    return modelName.charAt(0).toUpperCase() + modelName.slice(1);
  }

  /**
   * Extract record ID from request
   * @param {Object} req - HTTP request object
   * @returns {number|string} Record ID
   */
  extractId(req) {
    return req.params.id;
  }

  /**
   * Extract action name from request
   * @param {Object} req - HTTP request object
   * @returns {string} Action name
   */
  extractActionName(req) {
    return req.params.action;
  }
}

module.exports = RequestParser;
