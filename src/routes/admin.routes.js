const express = require('express');
const { body, param } = require('express-validator');

const auth = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const AdminController = require('../controllers/admin.controller');

const router = express.Router();

router.use(auth);
router.use(requireRole('admin'));

router.get('/users', AdminController.getAllUsers);

router.patch(
  '/users/:id/role',
  [
    param('id').isString().notEmpty(),
    body('role').isIn(['user', 'admin']).withMessage('role must be user or admin'),
  ],
  validate,
  AdminController.updateUserRole
);

router.delete(
  '/users/:id',
  [param('id').isString().notEmpty()],
  validate,
  AdminController.deleteUser
);

module.exports = router;
