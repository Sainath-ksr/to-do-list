const mongoose = require('mongoose');
const { TASK_CATEGORIES, MAX_TITLE_LENGTH, MAX_DESC_LENGTH } = require('../config/constants');

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
      index: true,
    },

    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [MAX_TITLE_LENGTH, `Title cannot exceed ${MAX_TITLE_LENGTH} characters`],
    },

    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [MAX_DESC_LENGTH, `Description cannot exceed ${MAX_DESC_LENGTH} characters`],
    },

    completed: {
      type: Boolean,
      default: false,
    },

    dueDate: {
      type: Date,
      default: null,
    },

    category: {
      type: String,
      trim: true,
      default: 'General',
      enum: {
        values: TASK_CATEGORIES,
        message: '{VALUE} is not a valid category',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to quickly fetch tasks for a specific user ordered by createdAt
taskSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
