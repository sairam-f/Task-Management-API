const { validationResult } = require('express-validator');

module.exports = function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.param, message: e.msg }));
  return res.status(400).json({ success: false, message: 'Validation failed', errors });
};
