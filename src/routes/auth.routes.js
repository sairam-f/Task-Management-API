const express = require('express');
const { body } = require('express-validator');

const auth = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const AuthController = require('../controllers/auth.controller');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').isString().trim().notEmpty().withMessage('name is required'),
    body('email').isEmail().normalizeEmail().withMessage('valid email required'),
    body('password').isString().notEmpty().withMessage('password is required'),
    body('role').optional().isIn(['user', 'admin']).withMessage('role must be user or admin'),
  ],
  validate,
  AuthController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('valid email required'),
    body('password').isString().notEmpty().withMessage('password is required'),
  ],
  validate,
  AuthController.login
);

router.get('/me', auth, AuthController.me);
router.post('/logout', auth, AuthController.logout);

router.post(
  '/refresh',
  [body('refreshToken').isString().notEmpty().withMessage('refreshToken is required')],
  validate,
  AuthController.refresh
);

module.exports = router;
