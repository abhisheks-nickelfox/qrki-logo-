const express = require('express');
const CRUDController = require('../controllers/CRUDController');

/**
 * Create API routes for admin panel
 */
function createRoutes(adminCore) {
  const router = express.Router();
  const crudController = new CRUDController(adminCore);

  // Bind controller methods to preserve 'this' context
  const list = crudController.list.bind(crudController);
  const show = crudController.show.bind(crudController);
  const create = crudController.create.bind(crudController);
  const update = crudController.update.bind(crudController);
  const deleteRecord = crudController.delete.bind(crudController);
  const count = crudController.count.bind(crudController);
  const bulkDelete = crudController.bulkDelete.bind(crudController);
  const bulkUpdate = crudController.bulkUpdate.bind(crudController);

  // Bulk operation routes (must come before /:id routes)
  router.post('/:model/bulk-delete', bulkDelete);
  router.post('/:model/bulk-update', bulkUpdate);

  // Model routes
  router.get('/:model', list);
  router.get('/:model/count', count);
  router.get('/:model/:id', show);
  router.post('/:model', create);
  router.put('/:model/:id', update);
  router.patch('/:model/:id', update);
  router.delete('/:model/:id', deleteRecord);

  return router;
}

module.exports = createRoutes;
