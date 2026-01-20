const express = require('express');
const { body, param } = require('express-validator');

const auth = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const TaskController = require('../controllers/task.controller');

const router = express.Router();

router.use(auth);

router.post(
  '/',
  [
    body('title').isString().trim().notEmpty().withMessage('title is required'),
    body('description').optional().isString(),
    body('status').optional().isIn(['pending', 'completed']),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('dueDate').optional().isISO8601().toDate(),
    body('assignee').optional().isMongoId(),
  ],
  validate,
  TaskController.createTask
);

router.get('/stats', TaskController.stats);
router.get('/', TaskController.getTasks);

router.get(
  '/:id',
  [param('id').isString().notEmpty()],
  validate,
  TaskController.getTaskById
);

router.patch(
  '/:id',
  [
    param('id').isString().notEmpty(),
    body('title').optional().isString().trim(),
    body('description').optional().isString(),
    body('status').optional().isIn(['pending', 'completed']),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('dueDate').optional().isISO8601().toDate(),
    body('assignee').optional().isMongoId(),
  ],
  validate,
  TaskController.updateTask
);

router.delete(
  '/:id',
  [param('id').isString().notEmpty()],
  validate,
  TaskController.deleteTask
);

module.exports = router;
