const express = require('express');
const controller = require('../controllers/applicationController');
const { validateBody, validateObjectId } = require('../middleware/validate');

const router = express.Router();

router
  .route('/')
  .get(controller.listApplications)
  .post(validateBody({ partial: false }), controller.createApplication);

// Must be registered before '/:id' so "stats" isn't treated as an id.
router.get('/stats', controller.getStats);

router
  .route('/:id')
  .all(validateObjectId)
  .get(controller.getApplication)
  .patch(validateBody({ partial: true }), controller.updateApplication)
  .delete(controller.deleteApplication);

module.exports = router;
