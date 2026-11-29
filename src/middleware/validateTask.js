const ALLOWED_SORT_FIELDS = ['id', 'title', 'active', 'completed', 'createdAt', 'updatedAt'];
const ALLOWED_ORDERS = ['asc', 'desc'];

/**
 * Validate and parse the `:id` route parameter as a positive integer.
 */
function parseTaskId(req, res, next) {
  const { id } = req.params;

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return res.status(400).json({
      error: 'Invalid task ID. ID must be a positive integer.',
    });
  }

  req.taskId = Number(id);
  return next();
}

/**
 * Validate required and optional fields on task creation/update payloads.
 */
function validateTaskPayload(req, res, next) {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      error: 'Request body must be a JSON object.',
    });
  }

  const errors = [];
  const { title, description, completed } = body;

  if (typeof title !== 'string' || title.trim().length === 0) {
    errors.push('title is required and must be a non-empty string.');
  }

  if (typeof description !== 'string' || description.trim().length === 0) {
    errors.push('description is required and must be a non-empty string.');
  }

  if (completed !== undefined && typeof completed !== 'boolean') {
    errors.push('completed must be a boolean when provided.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors,
    });
  }

  req.validatedTask = {
    title: title.trim(),
    description: description.trim(),
    ...(completed !== undefined ? { completed } : {}),
  };

  return next();
}

/**
 * Validate pagination, filtering, and sorting query parameters on GET /tasks.
 */
function validateTaskQuery(req, res, next) {
  const { page = '1', limit = '10', completed, search = '', sortBy = 'id', order = 'asc' } =
    req.query;

  const errors = [];

  if (!/^\d+$/.test(String(page)) || Number(page) < 1) {
    errors.push('page must be a positive integer (>= 1).');
  }

  if (!/^\d+$/.test(String(limit)) || Number(limit) < 1 || Number(limit) > 100) {
    errors.push('limit must be an integer between 1 and 100.');
  }

  let parsedCompleted;
  if (completed !== undefined && completed !== '') {
    if (completed === 'true') {
      parsedCompleted = true;
    } else if (completed === 'false') {
      parsedCompleted = false;
    } else {
      errors.push('completed filter must be "true" or "false".');
    }
  }

  if (!ALLOWED_SORT_FIELDS.includes(String(sortBy))) {
    errors.push(`sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}.`);
  }

  const normalizedOrder = String(order).toLowerCase();
  if (!ALLOWED_ORDERS.includes(normalizedOrder)) {
    errors.push('order must be "asc" or "desc".');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Invalid query parameters',
      details: errors,
    });
  }

  req.taskQuery = {
    page: Number(page),
    limit: Number(limit),
    completed: parsedCompleted,
    search: String(search),
    sortBy: String(sortBy),
    order: normalizedOrder,
  };

  return next();
}

module.exports = {
  parseTaskId,
  validateTaskPayload,
  validateTaskQuery,
};
