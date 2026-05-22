import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { taskAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Badge from '../components/common/Badge';
import Avatar from '../components/common/Avatar';
import ConfirmModal from '../components/common/ConfirmModal';
import { getStatusBadge, getPriorityBadge, formatDate, formatDateRelative, isOverdue } from '../utils/helpers';

const TaskDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    try {
      const res = await taskAPI.getById(id);
      setTask(res.data.data.task);
    } catch {
      toast.error('Task not found');
      navigate('/tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleStatusChange = async (status) => {
    setStatusLoading(true);
    try {
      const res = await taskAPI.update(id, { status });
      setTask(res.data.data.task);
      toast.success('Status updated');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await taskAPI.delete(id);
      toast.success('Task deleted');
      navigate('/tasks');
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>;
  if (!task) return null;

  const s = getStatusBadge(task.status);
  const p = getPriorityBadge(task.priority);
  const overdue = isOverdue(task.dueDate, task.status);
  const canEdit = isAdmin || task.createdBy?._id === user._id || task.assignedTo?._id === user._id;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">← Back</button>
        {task.project && (
          <Link to={`/projects/${task.project._id}`} className="text-sm text-indigo-500 hover:underline">
            {task.project.title}
          </Link>
        )}
      </div>

      {/* Main card */}
      <div className="card p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-bold text-slate-800 flex-1">{task.title}</h1>
          {canEdit && (
            <div className="flex gap-2 flex-shrink-0">
              <Link to={`/tasks/${id}/edit`} className="btn-secondary btn-sm">Edit</Link>
              <button onClick={() => setShowDelete(true)} className="btn-danger btn-sm">Delete</button>
            </div>
          )}
        </div>

        {/* Badges */}
        <div className="flex gap-2 flex-wrap">
          <Badge className={s.class}>{s.label}</Badge>
          <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
          {overdue && <Badge className="bg-red-100 text-red-600">⚠ Overdue</Badge>}
        </div>

        {/* Description */}
        {task.description && (
          <p className="text-sm text-slate-600 leading-relaxed">{task.description}</p>
        )}

        {/* Meta grid */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Assigned To</p>
            {task.assignedTo ? (
              <div className="flex items-center gap-2">
                <Avatar user={task.assignedTo} size="sm" />
                <span className="text-sm text-slate-700">{task.assignedTo.name}</span>
              </div>
            ) : <span className="text-sm text-slate-400">Unassigned</span>}
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Created By</p>
            <div className="flex items-center gap-2">
              <Avatar user={task.createdBy} size="sm" />
              <span className="text-sm text-slate-700">{task.createdBy?.name}</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Due Date</p>
            <span className={`text-sm ${overdue ? 'text-red-500 font-medium' : 'text-slate-700'}`}>
              {task.dueDate ? formatDate(task.dueDate) : '—'}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Created</p>
            <span className="text-sm text-slate-700">{formatDateRelative(task.createdAt)}</span>
          </div>
          {task.completedAt && (
            <div>
              <p className="text-xs font-medium text-slate-400 mb-1">Completed</p>
              <span className="text-sm text-green-600">{formatDate(task.completedAt)}</span>
            </div>
          )}
        </div>

        {/* Status change */}
        {canEdit && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-400 mb-2">Update Status</p>
            <div className="flex gap-2">
              {['pending', 'in-progress', 'completed'].map((st) => {
                const sb = getStatusBadge(st);
                return (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(st)}
                    disabled={task.status === st || statusLoading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                      task.status === st
                        ? `${sb.class} border-current`
                        : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {statusLoading && task.status !== st ? '…' : sb.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Activity Log */}
      {task.activityLog?.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Activity</h3>
          <div className="space-y-3">
            {[...task.activityLog].reverse().map((log, i) => (
              <div key={i} className="flex gap-3 text-sm">
                <Avatar user={log.performedBy} size="xs" className="mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-medium text-slate-700">{log.performedBy?.name} </span>
                  <span className="text-slate-500">{log.action}</span>
                  <p className="text-xs text-slate-400 mt-0.5">{formatDateRelative(log.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Task"
        message={`Are you sure you want to delete "${task.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
};

export default TaskDetailPage;
