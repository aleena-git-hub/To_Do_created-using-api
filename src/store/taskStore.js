let tasks = [];
let nextId = 1;

/**
 * Retrieve all tasks from the in-memory store.
 * @returns {Array<object>} Copy of the stored tasks array.
 */
function getAllTasks() {
  return [...tasks];
}

/**
 * Filter, sort, and paginate stored tasks.
 * @param {object} options
 * @param {boolean} [options.completed]
 * @param {string} [options.search]
 * @param {'id'|'title'|'createdAt'|'updatedAt'|'completed'} [options.sortBy='id']
 * @param {'asc'|'desc'} [options.order='asc']
 * @param {number} [options.page=1]
 * @param {number} [options.limit=10]
 */
function queryTasks({
  completed,
  search = '',
  sortBy = 'id',
  order = 'asc',
  page = 1,
  limit = 10,
} = {}) {
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (completed !== undefined && task.completed !== completed) {
      return false;
    }
    if (normalizedSearch) {
      const matchesTitle = task.title.toLowerCase().includes(normalizedSearch);
      const matchesDesc = task.description.toLowerCase().includes(normalizedSearch);
      if (!matchesTitle && !matchesDesc) {
        return false;
      }
    }
    return true;
  });

  const direction = order === 'desc' ? -1 : 1;
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'id') {
      return (a.id - b.id) * direction;
    }
    if (sortBy === 'active') {
      return (Number(a.completed) - Number(b.completed)) * direction || (a.id - b.id);
    }
    if (sortBy === 'completed') {
      return (Number(b.completed) - Number(a.completed)) * direction || (a.id - b.id);
    }
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }) * direction || (a.id - b.id);
    }
    // createdAt / updatedAt ISO timestamps
    return a[sortBy].localeCompare(b[sortBy]) * direction || (a.id - b.id);
  });

  const total = sorted.length;
  const totalPages = total === 0 ? 1 : Math.ceil(total / limit);
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * limit;
  const paginated = sorted.slice(startIndex, startIndex + limit);

  const totalAll = tasks.length;
  const completedAll = tasks.filter((t) => t.completed).length;

  return {
    tasks: paginated,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
    stats: {
      total: totalAll,
      active: totalAll - completedAll,
      completed: completedAll,
    },
  };
}

/**
 * Find a single task by its numeric ID.
 * @param {number} id - Positive integer task ID.
 * @returns {object|null} Matching task or null if not found.
 */
function getTaskById(id) {
  return tasks.find((task) => task.id === id) || null;
}

/**
 * Create and store a new task.
 * @param {{ title: string, description: string, completed?: boolean }} data
 * @returns {object} Newly created task.
 */
function createTask({ title, description, completed = false }) {
  const now = new Date().toISOString();
  const newTask = {
    id: nextId++,
    title,
    description,
    completed,
    createdAt: now,
    updatedAt: now,
  };

  tasks.push(newTask);
  return newTask;
}

/**
 * Update an existing task by ID.
 * @param {number} id - Positive integer task ID.
 * @param {{ title: string, description: string, completed?: boolean }} data
 * @returns {object|null} Updated task or null if not found.
 */
function updateTask(id, { title, description, completed }) {
  const task = getTaskById(id);
  if (!task) {
    return null;
  }

  task.title = title;
  task.description = description;
  if (completed !== undefined) {
    task.completed = completed;
  }
  task.updatedAt = new Date().toISOString();

  return task;
}

/**
 * Delete a task by ID.
 * @param {number} id - Positive integer task ID.
 * @returns {object|null} Removed task or null if not found.
 */
function deleteTask(id) {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) {
    return null;
  }

  const [deleted] = tasks.splice(index, 1);
  return deleted;
}

/**
 * Reset the in-memory store (used by automated tests).
 */
function resetTasks() {
  tasks = [];
  nextId = 1;
}

module.exports = {
  getAllTasks,
  queryTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  resetTasks,
};
