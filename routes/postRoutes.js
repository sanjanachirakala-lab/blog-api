const express = require('express');
const controller = require('../controllers/postController');
const validateId = require('../middleware/validateId');
const validateListQuery = require('../middleware/validateQuery');
const { requireJson, validateCreate, validateUpdate } = require('../middleware/validatePost');

const router = express.Router();

// /posts
router
  .route('/')
  .get(validateListQuery, controller.getPosts) // read all
  .post(requireJson, validateCreate, controller.createPost); // create

// /posts/:id
router
  .route('/:id')
  .get(validateId, controller.getPost) // read one
  .put(validateId, requireJson, validateUpdate, controller.updatePost) // update
  .patch(validateId, requireJson, validateUpdate, controller.updatePost) // partial update (same behaviour)
  .delete(validateId, controller.deletePost); // delete

module.exports = router;
