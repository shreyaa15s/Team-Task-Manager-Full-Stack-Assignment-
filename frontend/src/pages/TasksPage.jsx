import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { taskAPI, projectAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Badge from '../components/common/Badge';
import Avatar from '../components/common/Avatar';
import ConfirmModal from '../components/common/ConfirmModal';
import { getStatusBadge, getPriorityBadge, formatDate, isOverdue } from '../utils/helpers';

const TaskCard = ({ task, onDelete, onStatusChange }) => {
  const s = getStatusBadge(task.status);
  const p = getPriorityBadge(task.priority);
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div className="card-hover p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/tasks/${task._id}`} className="text-sm font-semibold text-slate-800 hover:text-indigo-600 flex-1">
          {task.title}
        </Link>
        <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
      </div>

      {task.project && (
        <Link to={`/projects/${task.project._id}`} className="text-xs text-indigo-500 hover:underline -mt-1">
          {task.project.title}
        </Link>
      )}

      {task.description && (
        <p className="text-xs text-slate-400 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div className="flex items-center gap-2">
          {task.assignedTo ? (
            <>
              <Avatar user={task.assignedTo} size="xs" />
              <span className="text-xs text-slate-500">{task.assignedTo.name}</span>
            </>
          ) : (
            <span className="text-xs text-slate-300">Unassigned</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span className={`text-xs ${overdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
              {overdue ? '⚠ Overdue' : formatDate(task.dueDate)}
            </span>
          )}
          <Badge className={s.class}>{s.label}</Badge>
        </div>
      </div>

      <div className="flex gap-2">
        <select
          className="input text-xs py-1 flex-1"
          value={task.status}
          onChange={(e) => onStatusChange(task._id, e.target.value)}
        >
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
        <button onClick={() => onDelete(task)} className="btn-ghost btn-sm text-red-400 hover:bg-red-50">✕</button>
      </div>
    </div>
  );
};

const TasksPage = () => {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    priority: '',
    project: searchParams.get('project') || '',
    overdue: searchParams.get('overdue') || '',
    search: '',
  });
  const { isAdmin } = useAuth();

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.project) params.project = filters.project;
      if (filters.overdue) params.overdue = filters.overdue;
      if (filters.search) params.search = filters.search;
      const res = await taskAPI.getAll(params);
      setTasks(res.data.data.tasks);
    } catch { } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    projectAPI.getAll({ limit: 100 }).then((r) => setProjects(r.data.data.projects)).catch(() => {});
  }, []);

  useEffect(() => { fetchTasks(); }, [filters.status, filters.priority, filters.project, filters.overdue]);

  const handleStatusChange = async (taskId, status) => {
    try {
      await taskAPI.update(taskId, { status });
      setTasks((prev) => prev.map((t) => t._id === taskId ? { ...t, status } : t));
      toast.success('Status updated');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await taskAPI.delete(deleteTarget._id);
      toast.success('Task deleted');
      setDeleteTarget(null);
      fetchTasks();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const FilterSelect = ({ label, field, options }) => (
    <select
      className="input w-36"
      value={filters[field]}
      onChange={(e) => setFilters({ ...filters, [field]: e.target.value })}
    >
      <option value="">{label}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="text-sm text-slate-400 mt-0.5">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
        </div>
        <Link to="/tasks/new" className="btn-primary">+ New Task</Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          className="input max-w-xs"
          placeholder="Search tasks…"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && fetchTasks()}
        />
        <FilterSelect label="All Status" field="status" options={[['pending','Pending'],['in-progress','In Progress'],['completed','Completed']]} />
        <FilterSelect label="All Priority" field="priority" options={[['low','Low'],['medium','Medium'],['high','High'],['critical','Critical']]} />
        <select className="input w-44" value={filters.project} onChange={(e) => setFilters({ ...filters, project: e.target.value })}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input type="checkbox" className="rounded" checked={filters.overdue === 'true'}
            onChange={(e) => setFilters({ ...filters, overdue: e.target.checked ? 'true' : '' })} />
          Overdue only
        </label>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : tasks.length === 0 ? (
        <EmptyState icon="✓" title="No tasks found"
          description="Try adjusting your filters or create a new task."
          action={<Link to="/tasks/new" className="btn-primary">Create Task</Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tasks.map((t) => (
            <TaskCard key={t._id} task={t} onDelete={setDeleteTarget} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Task"
        message={`Delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete Task"
      />
    </div>
  );
};

export default TasksPage;
