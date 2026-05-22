import { useState } from 'react';
import toast from 'react-hot-toast';
import { authAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/common/Avatar';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatDate } from '../utils/helpers';

const getRoleBadge = (role) => {
  const map = {
    admin:  { label: 'Admin',  cls: 'bg-purple-100 text-purple-700' },
    member: { label: 'Member', cls: 'bg-sky-100 text-sky-700' },
  };
  return map[role] || { label: role, cls: 'bg-gray-100 text-gray-600' };
};

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const r = getRoleBadge(user?.role);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.length < 2) return toast.error('Name must be at least 2 characters');
    setSaving(true);
    try {
      const res = await authAPI.updateProfile({ name });
      updateUser(res.data.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || !pwForm.newPassword) return toast.error('Fill all fields');
    if (pwForm.newPassword.length < 6) return toast.error('Min 6 characters');
    setPwSaving(true);
    try {
      await authAPI.changePassword(pwForm);
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.message || 'Password change failed');
    } finally { setPwSaving(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="page-title">Profile</h1>

      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6">
          <Avatar user={user} size="xl" />
          <div>
            <h2 className="text-lg font-semibold text-slate-800">{user?.name}</h2>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <Badge className={`${r.cls} mt-1`}>{r.label}</Badge>
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="label">Display Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input bg-slate-50 text-slate-400 cursor-not-allowed" value={user?.email} disabled />
            <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="label">Member Since</label>
            <p className="text-sm text-slate-600">{formatDate(user?.createdAt)}</p>
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <><LoadingSpinner size="sm" /> Saving…</> : 'Save Changes'}
          </button>
        </form>
      </div>

      <div className="card p-6">
        <h3 className="text-base font-semibold text-slate-800 mb-4">Change Password</h3>
        <form onSubmit={handlePasswordSave} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input type="password" className="input" value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" className="input" placeholder="Min. 6 chars with a number"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
          </div>
          <button type="submit" className="btn-secondary" disabled={pwSaving}>
            {pwSaving ? <><LoadingSpinner size="sm" /> Updating…</> : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
