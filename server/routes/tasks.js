const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const { auth } = require('../middleware/auth');
const { TASK_CATEGORIES, MAX_TITLE_LENGTH, MAX_DESC_LENGTH } = require('../config/constants');

const router = express.Router();

// Require authentication for all task routes
router.use(auth);

// Pulled validation error formatting into its own helper
const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array().map((e) => e.msg).join(', '),
    });
  }
  return null;
};

// ─────────────────────────────────────────────────────────────
// GET /api/tasks/stats
// Returns summary for the logged-in user only
// ─────────────────────────────────────────────────────────────
router.get('/stats', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const total     = await Task.countDocuments({ user: userId });
    const completed = await Task.countDocuments({ user: userId, completed: true });
    const overdue   = await Task.countDocuments({
      user: userId,
      completed: false,
      dueDate: { $lt: new Date() },
    });

    res.json({
      success: true,
      data: {
        total,
        completed,
        active: total - completed,
        overdue,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/tasks
// Supports optional query filters: ?category=Work&completed=false
// ─────────────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const filter = { user: req.user._id };

    if (req.query.category) filter.category = req.query.category;
    if (req.query.completed !== undefined) {
      filter.completed = req.query.completed === 'true';
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/tasks/:id
// ─────────────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/tasks — Create a new task
// ─────────────────────────────────────────────────────────────
router.post(
  '/',
  [
    body('title')
      .trim()
      .notEmpty().withMessage('Task title is required')
      .isLength({ max: MAX_TITLE_LENGTH }).withMessage(`Title cannot exceed ${MAX_TITLE_LENGTH} characters`),
    body('description')
      .optional()
      .trim()
      .isLength({ max: MAX_DESC_LENGTH }).withMessage(`Description cannot exceed ${MAX_DESC_LENGTH} characters`),
    body('dueDate')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601().withMessage('Due date must be a valid date'),
    body('category')
      .optional()
      .isIn(TASK_CATEGORIES).withMessage('Invalid category'),
  ],
  async (req, res, next) => {
    try {
      const validationError = handleValidation(req, res);
      if (validationError) return;

      const { title, description, dueDate, category } = req.body;
      const task = await Task.create({
        user: req.user._id,
        title,
        description,
        dueDate,
        category,
      });

      res.status(201).json({ success: true, data: task });
    } catch (err) {
      next(err);
    }
  }
);

// ─────────────────────────────────────────────────────────────
// PUT /api/tasks/:id — Update task details
// ─────────────────────────────────────────────────────────────
router.put(
  '/:id',
  [
    body('title')
      .optional()
      .trim()
      .notEmpty().withMessage('Task title cannot be empty')
      .isLength({ max: MAX_TITLE_LENGTH }).withMessage(`Title cannot exceed ${MAX_TITLE_LENGTH} characters`),
    body('description')
      .optional()
      .trim()
      .isLength({ max: MAX_DESC_LENGTH }).withMessage(`Description cannot exceed ${MAX_DESC_LENGTH} characters`),
    body('dueDate')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601().withMessage('Due date must be a valid date'),
    body('category')
      .optional()
      .isIn(TASK_CATEGORIES).withMessage('Invalid category'),
  ],
  async (req, res, next) => {
    try {
      const validationError = handleValidation(req, res);
      if (validationError) return;

      const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
      if (!task) {
        return res.status(404).json({ success: false, message: 'Task not found' });
      }

      const { title, description, dueDate, category } = req.body;
      if (title       !== undefined) task.title       = title;
      if (description !== undefined) task.description = description;
      if (dueDate     !== undefined) task.dueDate     = dueDate || null;
      if (category    !== undefined) task.category    = category;

      await task.save();
      res.json({ success: true, data: task });
    } catch (err) {
      next(err);
    }
  }
);

// ─────────────────────────────────────────────────────────────
// PATCH /api/tasks/:id/complete — Mark a task as completed
// ─────────────────────────────────────────────────────────────
router.patch('/:id/complete', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (task.completed) {
      return res.status(400).json({
        success: false,
        message: 'Task is already marked as completed',
      });
    }

    task.completed = true;
    await task.save();
    res.json({ success: true, data: task, message: 'Task marked as completed' });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────
// PATCH /api/tasks/:id/uncomplete — Revert a task to incomplete
// ─────────────────────────────────────────────────────────────
router.patch('/:id/uncomplete', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (!task.completed) {
      return res.status(400).json({
        success: false,
        message: 'Task is already marked as incomplete',
      });
    }

    task.completed = false;
    await task.save();
    res.json({ success: true, data: task, message: 'Task marked as incomplete' });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/tasks/:id
// ─────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    await task.deleteOne();
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
