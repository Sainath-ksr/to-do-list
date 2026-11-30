import { useState, useEffect, useCallback } from 'react';
import TaskForm  from './components/TaskForm';
import TaskList  from './components/TaskList';
import FilterBar from './components/FilterBar';
import AuthModal from './components/AuthModal';
import * as api  from './api/tasks';

let toastId = 0;
function useToasts() {
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((message, type = 'error') => {
    const id = ++toastId;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return { toasts, addToast };
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await api.deleteAccount();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      setTasks([]);
      setStats({ total: 0, completed: 0, active: 0, overdue: 0 });
      setShowDeleteModal(false);
      addToast('Your account and all tasks have been permanently deleted', 'success');
    } catch (err) {
      addToast(err?.response?.data?.message || 'Failed to delete account');
    } finally {
      setDeleteLoading(false);
    }
  };
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, completed: 0, active: 0, overdue: 0 });
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState({ status: 'all', category: 'All' });
  const { toasts, addToast } = useToasts();

  // Listen for global unauthorized events to automatically logout
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setTasks([]);
      setStats({ total: 0, completed: 0, active: 0, overdue: 0 });
      addToast('Session expired. Please log in again.', 'error');
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [addToast]);

  const handleLoginSuccess = (userData, token, welcomeMessage) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    addToast(welcomeMessage, 'success');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setTasks([]);
    setStats({ total: 0, completed: 0, active: 0, overdue: 0 });
    addToast('You have been logged out', 'success');
  };

  const fetchStats = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getStats();
      setStats(res.data.data);
    } catch {
      // Supplementary info
    }
  }, [user]);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params = {};
      if (filter.status === 'active')    params.completed = false;
      if (filter.status === 'completed') params.completed = true;
      if (filter.category !== 'All')     params.category  = filter.category;

      const res = await api.getTasks(params);
      setTasks(res.data.data);
    } catch (err) {
      if (err?.response?.status !== 401) {
        addToast(err?.response?.data?.message || 'Failed to load tasks');
      }
    } finally {
      setLoading(false);
    }
  }, [filter, addToast, user]);

  useEffect(() => {
    if (user) {
      fetchTasks();
      fetchStats();
    }
  }, [fetchTasks, fetchStats, user]);

  const handleCreate = async (data) => {
    const res = await api.createTask(data);
    setTasks((prev) => [res.data.data, ...prev]);
    addToast('Task created!', 'success');
    fetchStats();
  };

  const handleUpdate = async (id, data) => {
    const res = await api.updateTask(id, data);
    setTasks((prev) => prev.map((t) => (t._id === id ? res.data.data : t)));
    addToast('Task updated!', 'success');
    fetchStats();
  };

  const handleToggleComplete = async (id, isCompleted) => {
    const res = isCompleted
      ? await api.uncompleteTask(id)
      : await api.completeTask(id);
    setTasks((prev) => prev.map((t) => (t._id === id ? res.data.data : t)));
    addToast(isCompleted ? 'Task marked incomplete' : 'Task completed! ✓', 'success');
    fetchStats();
  };

  const handleDelete = async (id) => {
    await api.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t._id !== id));
    addToast('Task deleted', 'success');
    fetchStats();
  };

  return (
    <div className="app-wrapper">
      <header className="app-header">
        <div className="header-top">
          <div className="brand-container">
            <div className="brand-icon-wrapper">
              <svg viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div className="brand-text">
              <h1>TaskFlow</h1>
              <p>Stay organized, stay ahead.</p>
            </div>
          </div>
          {user && (
            <div className="user-profile">
              <div className="user-avatar">
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="user-info">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
              <div className="user-actions-row">
                <button onClick={handleLogout} className="btn-logout" title="Log out">
                  Sign Out
                </button>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="btn-delete-account"
                  title="Permanently delete account"
                >
                  Delete Account
                </button>
              </div>
            </div>
          )}
        </div>

        {user && (
          <div className="header-stats">
            <div className="stat-card">
              <div className="stat-icon total">📋</div>
              <div className="stat-info">
                <span className="stat-number">{stats.total}</span>
                <span className="stat-label">Total</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon active">⚡</div>
              <div className="stat-info">
                <span className="stat-number">{stats.active}</span>
                <span className="stat-label">Active</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon completed">✓</div>
              <div className="stat-info">
                <span className="stat-number">{stats.completed}</span>
                <span className="stat-label">Done</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon overdue">⚠</div>
              <div className="stat-info">
                <span className="stat-number">{stats.overdue}</span>
                <span className="stat-label">Overdue</span>
              </div>
            </div>
          </div>
        )}
      </header>

      {!user ? (
        <AuthModal onLoginSuccess={handleLoginSuccess} onError={(msg) => addToast(msg)} />
      ) : (
        <>
          <TaskForm onTaskCreated={handleCreate} onError={(msg) => addToast(msg)} />

          <FilterBar filter={filter} onFilterChange={setFilter} />

          {!loading && (
            <div className="task-list-header">
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            </div>
          )}

          <TaskList
            tasks={tasks}
            loading={loading}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onToggleComplete={handleToggleComplete}
            onError={(msg) => addToast(msg)}
          />
        </>
      )}

      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'success' ? '✓' : '✕'} {t.message}
          </div>
        ))}
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="modal-content card">
            <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: '10px' }}>
              ⚠️ Delete Account Permanently?
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '20px', lineHeight: 1.5 }}>
              This action <strong>cannot be undone</strong>. All your saved tasks, categories, and account information will be permanently deleted from our servers.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleteLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  background: 'var(--accent-rose)',
                  color: '#fff',
                  boxShadow: '0 4px 14px rgba(244,63,94,0.4)',
                }}
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Deleting...' : 'Yes, Delete My Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
