/**
 * Unit Tests for Task & Auth API
 * Run: npm test (from /server directory)
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../index');
const { JWT_SECRET } = require('../middleware/auth');

// Mock db & models to prevent real DB connections during unit tests
jest.mock('../config/db', () => jest.fn());
jest.mock('../models/Task');
jest.mock('../models/User');

const Task = require('../models/Task');
const User = require('../models/User');

const sampleUser = {
  _id: '507f1f77bcf86cd799439011',
  name: 'John Doe',
  email: 'john@example.com',
};

const token = jwt.sign({ id: sampleUser._id }, JWT_SECRET, { expiresIn: '1h' });

const sampleTask = {
  _id: '64a7c3f2b4e1a2c3d4e5f6a7',
  user: sampleUser._id,
  title: 'Test Task',
  description: 'A test description',
  completed: false,
  category: 'Work',
  dueDate: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const completedTask = { ...sampleTask, completed: true };

beforeEach(() => {
  jest.clearAllMocks();
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(sampleUser),
  });
});

describe('Task API Authentication Protection', () => {
  it('should reject unauthenticated request to /api/tasks with 401', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('GET /api/tasks', () => {
  it('should return all tasks for authenticated user', async () => {
    Task.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([sampleTask]) });
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });
});

describe('POST /api/tasks', () => {
  it('should create a task with valid data for authenticated user', async () => {
    Task.create.mockResolvedValue(sampleTask);
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test Task', description: 'A test description', category: 'Work' });
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Test Task');
  });

  it('should reject a task with empty title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '', description: 'No title' });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('required');
  });
});

describe('PATCH /api/tasks/:id/complete', () => {
  it('should mark an incomplete task as complete', async () => {
    const mockSave = jest.fn().mockResolvedValue({ ...sampleTask, completed: true });
    Task.findOne.mockResolvedValue({ ...sampleTask, save: mockSave });

    const res = await request(app)
      .patch(`/api/tasks/${sampleTask._id}/complete`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
  });

  it('should reject completing an already-completed task', async () => {
    Task.findOne.mockResolvedValue({ ...completedTask, save: jest.fn() });

    const res = await request(app)
      .patch(`/api/tasks/${sampleTask._id}/complete`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('already marked as completed');
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('should delete an existing task', async () => {
    Task.findOne.mockResolvedValue({ ...sampleTask, deleteOne: jest.fn().mockResolvedValue({}) });

    const res = await request(app)
      .delete(`/api/tasks/${sampleTask._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return 404 for non-existent task', async () => {
    Task.findOne.mockResolvedValue(null);

    const res = await request(app)
      .delete(`/api/tasks/${sampleTask._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(404);
  });
});
