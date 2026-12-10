const { param, body } = require('express-validator');

const flagAthlete = [
  param('did').trim().notEmpty().withMessage('DID is required'),
  body('reason').trim().notEmpty().withMessage('Reason is required'),
  body('actor_id').trim().notEmpty().withMessage('Actor ID is required'),
];

module.exports = { flagAthlete };
