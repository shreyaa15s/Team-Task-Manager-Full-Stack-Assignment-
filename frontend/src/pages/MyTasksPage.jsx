import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { taskAPI } from '../api/index';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Badge from '../components/common/Badge';
import { getStatusBadge, getPriorityBadge, formatDate, isOverdue, isDueSoon } from '../utils/helpers';

const MyTasksPage = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    taskAPI.getMyTasks({ limit: 100 })
      .then((r) => setTasks(r.data.data.tasks))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (taskId, status) => {
    try {
      await taskAPI.update(taskId, { status });
      setTasks((prev) => prev.map((t) => t._id === taskId ? { ...t, status } : t));
      toast.success('Status updated');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    }
  };

  const filtered = tasks.filter((t) => {
    if (filter === 'active') return t.status !== 'completed';
    if (filter === 'completed') return t.status === 'completed';
    if (filter === 'overdue') return isOverdue(t.dueDate, t.status);
    return true;
  });

  const counts = {
    all: tasks.length,
    active: tasks.filter((t) => t.status !== 'completed').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
    overdue: tasks.filter((t) => isOverdue(t.dueDate, t.status)).length,
  };

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="text-sm text-slate-400 mt-0.5">Tasks assigned to you</p>
        </div>
        <Link to="/tasks/new" className="btn-primary">+ New Task</Link>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-6 border-b border-slate-200">
        {Object.entries(counts).map(([key, count]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`pb-3 px-3 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              filter === key
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {key} <span className="ml-1 text-xs rounded-full bg-slate-100 px-1.5 py-0.5">{count}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={filter === 'completed' ? '🎉' : '✓'}
          title={filter === 'completed' ? 'No completed tasks yet' : 'No tasks here'}
          description={filter === 'overdue' ? 'You are all caught up!' : 'Tasks assigned to you will appear here.'}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((task) => {
            const s = getStatusBadge(task.status);
            const p = getPriorityBadge(task.priority);
            const overdue = isOverdue(task.dueDate, task.status);
            const dueSoon = isDueSoon(task.dueDate, task.status);

            return (
              <div key={task._id} className={`card p-4 flex items-center gap-4 ${overdue ? 'border-red-200' : ''}`}>
                {/* Status checkbox-like toggle */}
                <button
                  onClick={() => updateStatus(task._id, task.status === 'completed' ? 'pending' : 'completed')}
                  className={`flex-shrink-0 h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    task.status === 'completed'
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {task.status === 'completed' && <span className="text-xs">✓</span>}
                </button>

                <div className="flex-1 min-w-0">
                  <Link to={`/tasks/${task._id}`}
                    className={`text-sm font-medium hover:text-indigo-600 ${task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    {task.title}
                  </Link>
                  {task.project && (
                    <Link to={`/projects/${task.project._id}`} className="block text-xs text-indigo-400 hover:underline mt-0.5">
                      {task.project.title}
                    </Link>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {task.dueDate && (
                    <span className={`text-xs font-medium ${overdue ? 'text-red-500' : dueSoon ? 'text-orange-500' : 'text-slate-400'}`}>
                      {overdue ? '⚠ ' : dueSoon ? '⏰ ' : ''}{formatDate(task.dueDate)}
                    </span>
                  )}
                  <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
                  <Badge className={s.class}>{s.label}</Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyTasksPage;
