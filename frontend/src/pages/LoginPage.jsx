import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

const LoginPage = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await login(form);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') setForm({ email: 'admin@taskmanager.com', password: 'Admin123' });
    else setForm({ email: 'bob@taskmanager.com', password: 'Member123' });
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-indigo-600 flex-col justify-between p-12">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 bg-white/20 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold">TF</span>
          </div>
          <span className="text-white font-semibold text-lg">TeamFlow</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Manage your team's work, all in one place
          </h1>
          <p className="text-indigo-200 text-lg">
            Track projects, assign tasks, and collaborate with your team effectively.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: '✓', label: 'Task Tracking' },
            { icon: '◫', label: 'Project Management' },
            { icon: '⬡', label: 'Team Collaboration' },
            { icon: '▦', label: 'Real-time Dashboard' },
          ].map((f) => (
            <div key={f.label} className="bg-white/10 rounded-xl p-4">
              <span className="text-2xl mb-2 block">{f.icon}</span>
              <p className="text-white text-sm font-medium">{f.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Sign in to TeamFlow</h2>
            <p className="mt-1 text-sm text-slate-500">
              Don't have an account?{' '}
              <Link to="/register" className="text-indigo-600 font-medium hover:underline">Create one</Link>
            </p>
          </div>

          {/* Demo buttons */}
          <div className="mb-6 grid grid-cols-2 gap-2">
            <button onClick={() => fillDemo('admin')} className="btn-secondary btn-sm">
              Demo: Admin
            </button>
            <button onClick={() => fillDemo('member')} className="btn-secondary btn-sm">
              Demo: Member
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className={`input ${errors.email ? 'input-error' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className={`input ${errors.password ? 'input-error' : ''}`}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button type="submit" className="btn-primary w-full mt-2" disabled={loading}>
              {loading ? <><LoadingSpinner size="sm" /> Signing in…</> : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
