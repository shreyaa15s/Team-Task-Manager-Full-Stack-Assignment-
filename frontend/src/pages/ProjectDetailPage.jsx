import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { projectAPI, taskAPI, userAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Badge from '../components/common/Badge';
import Avatar from '../components/common/Avatar';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import { getStatusBadge, getPriorityBadge, formatDate, formatDateRelative, isOverdue } from '../utils/helpers';

const TaskRow = ({ task, onStatusChange }) => {
  const s = getStatusBadge(task.status);
  const p = getPriorityBadge(task.priority);
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors">
      <div className="flex-1 min-w-0">
        <Link to={`/tasks/${task._id}`} className="text-sm font-medium text-slate-700 hover:text-indigo-600 truncate block">
          {task.title}
        </Link>
        {task.assignedTo && (
          <div className="flex items-center gap-1.5 mt-0.5">
            <Avatar user={task.assignedTo} size="xs" />
            <span className="text-xs text-slate-400">{task.assignedTo.name}</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
        <Badge className={s.class}>{s.label}</Badge>
        {task.dueDate && (
          <span className={`text-xs ${overdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
            {overdue ? '⚠ ' : ''}{formatDate(task.dueDate)}
          </span>
        )}
      </div>
    </div>
  );
};

const AddMemberModal = ({ isOpen, onClose, projectId, onSuccess }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(null);

  const search = async (q) => {
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    try {
      const res = await userAPI.search(q);
      setResults(res.data.data.users);
    } catch { }
  };

  const add = async (user) => {
    setAdding(user._id);
    try {
      await projectAPI.addMember(projectId, { userId: user._id });
      toast.success(`${user.name} added to project`);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to add member');
    } finally {
      setAdding(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4 z-10">
        <h2 className="text-lg font-semibold mb-4">Add Member</h2>
        <input
          className="input mb-3"
          placeholder="Search by name or email…"
          value={query}
          onChange={(e) => search(e.target.value)}
          autoFocus
        />
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {results.length === 0 && query.length >= 2 && (
            <p className="text-sm text-slate-400 text-center py-4">No users found</p>
          )}
          {results.map((u) => (
            <div key={u._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
              <Avatar user={u} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700">{u.name}</p>
                <p className="text-xs text-slate-400">{u.email}</p>
              </div>
              <button className="btn-primary btn-sm" onClick={() => add(u)} disabled={adding === u._id}>
                {adding === u._id ? <LoadingSpinner size="sm" /> : 'Add'}
              </button>
            </div>
          ))}
        </div>
        <button className="btn-secondary w-full mt-4" onClick={onClose}>Done</button>
      </div>
    </div>
  );
};

const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddMember, setShowAddMember] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks');

  const load = async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        projectAPI.getById(id),
        taskAPI.getAll({ project: id, limit: 50 }),
      ]);
      setProject(projRes.data.data.project);
      setTasks(taskRes.data.data.tasks);
    } catch (err) {
      toast.error('Project not found');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleRemoveMember = async () => {
    setRemoving(true);
    try {
      await projectAPI.removeMember(id, removeTarget._id);
      toast.success('Member removed');
      setRemoveTarget(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to remove member');
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>;
  if (!project) return null;

  const s = getStatusBadge(project.status);
  const p = getPriorityBadge(project.priority);
  const canManage = isAdmin || project.isAdmin?.(user?._id) || project.createdBy?._id === user?._id;
  const members = project.members || [];

  const tasksByStatus = {
    pending: tasks.filter((t) => t.status === 'pending'),
    'in-progress': tasks.filter((t) => t.status === 'in-progress'),
    completed: tasks.filter((t) => t.status === 'completed'),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button onClick={() => navigate('/projects')} className="btn-ghost btn-sm mt-0.5">← Back</button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="page-title">{project.title}</h1>
            <Badge className={s.class}>{s.label}</Badge>
            <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
          </div>
          {project.description && <p className="text-sm text-slate-500 mt-1">{project.description}</p>}
          <div className="flex gap-4 mt-2 text-xs text-slate-400">
            <span>Created by {project.createdBy?.name}</span>
            {project.dueDate && <span>Due {formatDate(project.dueDate)}</span>}
            <span>{tasks.length} tasks</span>
          </div>
        </div>
        <div className="flex gap-2">
          {canManage && (
            <Link to={`/tasks/new?project=${project._id}`} className="btn-primary btn-sm">+ Add Task</Link>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {tasks.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-600">Progress</span>
            <span className="text-sm font-semibold text-indigo-600">
              {Math.round((tasksByStatus.completed.length / tasks.length) * 100)}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-indigo-500 transition-all"
              style={{ width: `${(tasksByStatus.completed.length / tasks.length) * 100}%` }}
            />
          </div>
          <div className="flex gap-4 mt-2 text-xs text-slate-400">
            <span>{tasksByStatus.pending.length} pending</span>
            <span>{tasksByStatus['in-progress'].length} in progress</span>
            <span className="text-green-600 font-medium">{tasksByStatus.completed.length} completed</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex gap-6">
          {['tasks', 'members'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                activeTab === tab
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab} {tab === 'tasks' ? `(${tasks.length})` : `(${members.length})`}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'tasks' && (
        <div className="card p-5">
          {tasks.length === 0 ? (
            <EmptyState icon="✓" title="No tasks yet"
              description="Add tasks to track work for this project."
              action={canManage && <Link to={`/tasks/new?project=${project._id}`} className="btn-primary btn-sm">Add First Task</Link>}
            />
          ) : (
            <div>
              {tasks.map((t) => <TaskRow key={t._id} task={t} />)}
            </div>
          )}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Team Members ({members.length})</h3>
            {canManage && (
              <button className="btn-secondary btn-sm" onClick={() => setShowAddMember(true)}>+ Add Member</button>
            )}
          </div>
          <div className="space-y-3">
            {members.map(({ user: u, role, joinedAt }) => (
              <div key={u?._id} className="flex items-center gap-3">
                <Avatar user={u} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700">{u?.name}</p>
                  <p className="text-xs text-slate-400">{u?.email}</p>
                </div>
                <Badge className={role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}>
                  {role}
                </Badge>
                {canManage && project.createdBy?._id !== u?._id && (
                  <button onClick={() => setRemoveTarget(u)} className="btn-ghost btn-sm text-red-400 hover:bg-red-50">✕</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <AddMemberModal isOpen={showAddMember} onClose={() => setShowAddMember(false)} projectId={id} onSuccess={load} />
      <ConfirmModal
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemoveMember}
        loading={removing}
        title="Remove Member"
        message={`Remove ${removeTarget?.name} from this project?`}
        confirmLabel="Remove"
      />
    </div>
  );
};

export default ProjectDetailPage;
