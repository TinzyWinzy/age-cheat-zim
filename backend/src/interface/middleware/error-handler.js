const { DomainError } = require('../../domain/errors');

const errorHandler = (err, req, res, _next) => {
  const log = req.log || console;

  if (err instanceof DomainError) {
    const body = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.details) {
      body.error.details = err.details;
    }
    if (err.matchedAthlete) {
      body.match_score = err.matchScore;
      body.matched_athlete = err.matchedAthlete;
    }
    return res.status(err.status).json(body);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Invalid JSON in request body' },
    });
  }

  log.error(err, 'Unhandled error');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
};

module.exports = { errorHandler };
