const { body, param } = require('express-validator');

const registerAthlete = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 255 }),
  body('dob').isISO8601().withMessage('DOB must be a valid ISO 8601 date'),
  body('gender').optional().toLowerCase().isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other'),
  body('school_id').isInt({ min: 1 }).withMessage('School ID must be a positive integer'),
  body('sport').trim().notEmpty().withMessage('Sport is required').isLength({ max: 100 }),
];

const didParam = [
  param('did').trim().notEmpty().withMessage('DID is required'),
];

module.exports = { registerAthlete, didParam };
