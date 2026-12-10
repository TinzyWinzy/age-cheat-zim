// Vercel serverless entry point for the AgeTrust Zimbabwe backend.
// Vercel calls this module and uses the exported Express app as a
// serverless function handler. We do NOT call startServer() here because
// Vercel manages the HTTP server lifecycle.
const { app } = require('./src/app');
module.exports = app;