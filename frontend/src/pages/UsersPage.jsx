import { useState, useEffect } from 'react';
import { userAPI } from '../api/index';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Badge from '../components/common/Badge';
import Avatar from '../components/common/Avatar';
import ConfirmModal from '../components/common/ConfirmModal';
import { getRoleBadge, formatDateRelative } from '../utils/helpers';
import toast from 'react-hot-toast';

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const fetch = async (q = '') => {
    setLoading(true);
    try {
      const res = await userAPI.getAll({ search: q, limit: 50 });
      setUsers(res.data.data.users);
    } catch { } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleDeactivate = async () => {
    setDeactivating(true);
    try {
      await userAPI.deactivate(deactivateTarget._id);
      toast.success('User deactivated');
      setDeactivateTarget(null);
      fetch();
    } catch (err) {
      toast.error(err.message || 'Failed');
    } finally { setDeactivating(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="text-sm text-slate-400 mt-0.5">{users.length} active users</p>
        </div>
      </div>

      <input className="input max-w-xs mb-6" placeholder="Search users…" value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && fetch(search)} />

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : users.length === 0 ? (
        <EmptyState icon="⬡" title="No users found" />
      ) : (
        <div className="card divide-y divide-slate-100">
          {users.map((u) => {
            const r = getRoleBadge(u.role);
            return (
              <div key={u._id} className="flex items-center gap-4 p-4">
                <Avatar user={u} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </div>
                <Badge className={r.class}>{r.label}</Badge>
                <span className="text-xs text-slate-400 hidden sm:block">
                  Joined {formatDateRelative(u.createdAt)}
                </span>
                <button onClick={() => setDeactivateTarget(u)}
                  className="btn-ghost btn-sm text-red-400 hover:bg-red-50">
                  Deactivate
                </button>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        loading={deactivating}
        title="Deactivate User"
        message={`Deactivate "${deactivateTarget?.name}"? They will lose access immediately.`}
        confirmLabel="Deactivate"
      />
    </div>
  );
};

export default UsersPage;
