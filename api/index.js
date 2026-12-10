// Vercel serverless entry point. Delegates to the backend Express app.
const { app } = require('../backend/src/app');
module.exports = app;