const express = require('express');
const taskStore = require('../store/taskStore');
const {
  parseTaskId,
  validateTaskPayload,
  validateTaskQuery,
} = require('../middleware/validateTask');

const router = express.Router();

// GET /tasks - Retrieve tasks with filtering, sorting, and pagination
router.get('/', validateTaskQuery, (req, res) => {
  const result = taskStore.queryTasks(req.taskQuery);
  if (req.taskQuery.search.trim() !== '' && result.tasks.length === 0) {
    return res.status(404).json({
      error: 'Not found',
      ...result,
    });
  }

  return res.status(200).json(result);
});

// GET /tasks/:id - Retrieve a specific task by ID
router.get('/:id', parseTaskId, (req, res) => {
  const task = taskStore.getTaskById(req.taskId);
  if (!task) {
    return res.status(404).json({
      error: `Task with ID ${req.taskId} not found.`,
    });
  }

  return res.status(200).json(task);
});

// POST /tasks - Create a new task
router.post('/', validateTaskPayload, (req, res) => {
  const createdTask = taskStore.createTask(req.validatedTask);
  return res.status(201).json(createdTask);
});

// PUT /tasks/:id - Update an existing task by ID
router.put('/:id', parseTaskId, validateTaskPayload, (req, res) => {
  const updatedTask = taskStore.updateTask(req.taskId, req.validatedTask);
  if (!updatedTask) {
    return res.status(404).json({
      error: `Task with ID ${req.taskId} not found.`,
    });
  }

  return res.status(200).json(updatedTask);
});

// DELETE /tasks/:id - Delete a task by ID
router.delete('/:id', parseTaskId, (req, res) => {
  const deletedTask = taskStore.deleteTask(req.taskId);
  if (!deletedTask) {
    return res.status(404).json({
      error: `Task with ID ${req.taskId} not found.`,
    });
  }

  return res.status(200).json({
    message: 'Task deleted successfully.',
    task: deletedTask,
  });
});

module.exports = router;
