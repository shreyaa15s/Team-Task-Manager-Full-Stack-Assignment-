import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { taskAPI, projectAPI, userAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Avatar from '../components/common/Avatar';

const TaskFormPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { id } = useParams(); // present when editing
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: '',
    description: '',
    project: searchParams.get('project') || '',
    assignedTo: '',
    status: 'pending',
    priority: 'medium',
    dueDate: '',
  });
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [errors, setErrors] = useState({});

  // Load projects and (if editing) existing task
  useEffect(() => {
    const init = async () => {
      try {
        const projRes = await projectAPI.getAll({ limit: 100 });
        setProjects(projRes.data.data.projects);

        if (isEdit) {
          const taskRes = await taskAPI.getById(id);
          const t = taskRes.data.data.task;
          setForm({
            title: t.title,
            description: t.description || '',
            project: t.project?._id || '',
            assignedTo: t.assignedTo?._id || '',
            status: t.status,
            priority: t.priority,
            dueDate: t.dueDate ? t.dueDate.split('T')[0] : '',
          });
          if (t.project) loadMembers(t.project._id);
        } else if (form.project) {
          loadMembers(form.project);
        }
      } catch {
        toast.error('Failed to load data');
      } finally {
        setInitLoading(false);
      }
    };
    init();
  }, []);

  const loadMembers = async (projectId) => {
    if (!projectId) { setMembers([]); return; }
    try {
      const res = await projectAPI.getById(projectId);
      const mems = res.data.data.project.members.map((m) => m.user).filter(Boolean);
      setMembers(mems);
    } catch { setMembers([]); }
  };

  const handleProjectChange = (projectId) => {
    setForm({ ...form, project: projectId, assignedTo: '' });
    loadMembers(projectId);
  };

  const validate = () => {
    const e = {};
    if (!form.title.trim() || form.title.length < 3) e.title = 'Title must be at least 3 characters';
    if (!form.project) e.project = 'Please select a project';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.dueDate) delete payload.dueDate;
      if (!payload.assignedTo) delete payload.assignedTo;

      if (isEdit) {
        await taskAPI.update(id, payload);
        toast.success('Task updated!');
      } else {
        await taskAPI.create(payload);
        toast.success('Task created!');
      }
      navigate(form.project ? `/projects/${form.project}` : '/tasks');
    } catch (err) {
      toast.error(err.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  if (initLoading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost btn-sm">← Back</button>
        <h1 className="page-title">{isEdit ? 'Edit Task' : 'New Task'}</h1>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div>
            <label className="label">Title *</label>
            <input
              className={`input ${errors.title ? 'input-error' : ''}`}
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            {errors.title && <p className="form-error">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="label">Description</label>
            <textarea
              className="input"
              rows={4}
              placeholder="Add more details about this task…"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          {/* Project */}
          <div>
            <label className="label">Project *</label>
            <select
              className={`input ${errors.project ? 'input-error' : ''}`}
              value={form.project}
              onChange={(e) => handleProjectChange(e.target.value)}
            >
              <option value="">Select a project</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
            {errors.project && <p className="form-error">{errors.project}</p>}
          </div>

          {/* Assigned To */}
          <div>
            <label className="label">Assign To</label>
            <select
              className="input"
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              disabled={!form.project}
            >
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
            {!form.project && <p className="text-xs text-slate-400 mt-1">Select a project first</p>}
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className="label">Due Date</label>
            <input
              type="date"
              className="input"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <><LoadingSpinner size="sm" /> Saving…</> : isEdit ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskFormPage;
