import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { projectAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Badge from '../components/common/Badge';
import { AvatarGroup } from '../components/common/Avatar';
import ConfirmModal from '../components/common/ConfirmModal';
import { getStatusBadge, getPriorityBadge, formatDate } from '../utils/helpers';

const ProjectCard = ({ project, onDelete, isAdmin }) => {
  const s = getStatusBadge(project.status);
  const p = getPriorityBadge(project.priority);
  const members = project.members?.map((m) => m.user).filter(Boolean) || [];

  return (
    <div className="card-hover p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <Link to={`/projects/${project._id}`} className="text-base font-semibold text-slate-800 hover:text-indigo-600 truncate block">
            {project.title}
          </Link>
          {project.description && (
            <p className="text-sm text-slate-400 mt-1 line-clamp-2">{project.description}</p>
          )}
        </div>
        <div className="flex gap-1.5 flex-shrink-0">
          <Badge className={s.class}>{s.label}</Badge>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
        {project.dueDate && (
          <span className="text-xs text-slate-400">Due {formatDate(project.dueDate)}</span>
        )}
        {project.tags?.slice(0, 2).map((tag) => (
          <span key={tag} className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{tag}</span>
        ))}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <AvatarGroup users={members} max={4} />
          <span className="text-xs text-slate-400">{members.length} member{members.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="flex gap-1">
          <Link to={`/projects/${project._id}`} className="btn-ghost btn-sm">View</Link>
          {(isAdmin || project.createdBy?._id === project._currentUserId) && (
            <button onClick={() => onDelete(project)} className="btn-ghost btn-sm text-red-500 hover:bg-red-50">Delete</button>
          )}
        </div>
      </div>
    </div>
  );
};

const ProjectFormModal = ({ isOpen, onClose, onSuccess }) => {
  const [form, setForm] = useState({ title: '', description: '', status: 'active', priority: 'medium', dueDate: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.dueDate) delete payload.dueDate;
      await projectAPI.create(payload);
      toast.success('Project created!');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4 z-10">
        <h2 className="text-lg font-semibold text-slate-800 mb-5">New Project</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input className="input" placeholder="Project name" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={3} placeholder="What is this project about?"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="on-hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" className="input" value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <><LoadingSpinner size="sm" /> Creating…</> : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filter, setFilter] = useState({ status: '', search: '' });
  const { isAdmin } = useAuth();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.status) params.status = filter.status;
      if (filter.search) params.search = filter.search;
      const res = await projectAPI.getAll(params);
      setProjects(res.data.data.projects);
    } catch { } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProjects(); }, [filter.status]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await projectAPI.delete(deleteTarget._id);
      toast.success('Project deleted');
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="text-sm text-slate-400 mt-0.5">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <button className="btn-primary" onClick={() => setShowForm(true)}>+ New Project</button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          className="input max-w-xs"
          placeholder="Search projects…"
          value={filter.search}
          onChange={(e) => setFilter({ ...filter, search: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && fetchProjects()}
        />
        <select className="input w-40" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="on-hold">On Hold</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : projects.length === 0 ? (
        <EmptyState icon="◫" title="No projects yet"
          description={isAdmin ? 'Create your first project to get started.' : 'You have not been added to any projects yet.'}
          action={isAdmin && <button className="btn-primary" onClick={() => setShowForm(true)}>Create Project</button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p._id} project={p} onDelete={setDeleteTarget} isAdmin={isAdmin} />
          ))}
        </div>
      )}

      <ProjectFormModal isOpen={showForm} onClose={() => setShowForm(false)} onSuccess={fetchProjects} />
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All tasks inside will be permanently removed.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
};

export default ProjectsPage;
