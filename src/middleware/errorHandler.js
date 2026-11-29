/**
 * Catch-all middleware for unmatched routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

/**
 * Global Express error-handling middleware.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON payload.',
    });
  }

  console.error('Unexpected error:', err);
  return res.status(500).json({
    error: 'Internal server error.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
