import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dashboardAPI } from '../api/index';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Badge from '../components/common/Badge';
import Avatar from '../components/common/Avatar';
import { formatDate, formatDateRelative, getStatusBadge, getPriorityBadge, isOverdue } from '../utils/helpers';

const StatCard = ({ label, value, sub, color = 'indigo', icon }) => {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green:  'bg-green-50 text-green-600',
    blue:   'bg-blue-50 text-blue-600',
    red:    'bg-red-50 text-red-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-800">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${colors[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

const PIE_COLORS = { pending: '#94a3b8', 'in-progress': '#60a5fa', completed: '#34d399' };

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await dashboardAPI.getStats();
        setData(res.data.data.stats);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <LoadingSpinner size="lg" />
    </div>
  );

  const { tasks, projects, tasksByPriority = [], recentTasks = [], upcomingTasks = [], taskCompletionTrend = [] } = data || {};

  const statusPieData = [
    { name: 'Pending', value: tasks?.pending || 0 },
    { name: 'In Progress', value: tasks?.inProgress || 0 },
    { name: 'Completed', value: tasks?.completed || 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="page-title">Good {getTimeOfDay()}, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-sm text-slate-400 mt-0.5">Here's what's happening across your projects.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Tasks"     value={tasks?.total || 0}     icon="📋" color="indigo" />
        <StatCard label="Completed"        value={tasks?.completed || 0} icon="✅" color="green"
          sub={`${tasks?.completionRate || 0}% completion rate`} />
        <StatCard label="In Progress"      value={tasks?.inProgress || 0} icon="⚡" color="blue" />
        <StatCard label="Overdue"          value={tasks?.overdue || 0}   icon="🔴" color="red" />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Task Status Pie */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Tasks by Status</h2>
          {statusPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {statusPieData.map((entry) => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name.toLowerCase().replace(' ', '-')] || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No tasks yet</div>
          )}
          <div className="flex justify-center gap-4 mt-2">
            {statusPieData.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[d.name.toLowerCase().replace(' ', '-')] }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </div>

        {/* Completion trend */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Completions (Last 7 days)</h2>
          {taskCompletionTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={taskCompletionTrend}>
                <XAxis dataKey="_id" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip labelFormatter={(l) => `Date: ${l}`} />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No completions this week</div>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent tasks */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700">Recent Tasks</h2>
            <Link to="/tasks" className="text-xs text-indigo-500 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recentTasks.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No tasks yet</p>}
            {recentTasks.map((task) => {
              const s = getStatusBadge(task.status);
              return (
                <Link key={task._id} to={`/tasks/${task._id}`} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{task.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{task.project?.title}</p>
                  </div>
                  <Badge className={s.class}>{s.label}</Badge>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Upcoming tasks */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700">Due Soon</h2>
            <Link to="/tasks?overdue=true" className="text-xs text-indigo-500 hover:underline">Overdue</Link>
          </div>
          <div className="space-y-3">
            {upcomingTasks.length === 0 && <p className="text-sm text-slate-400 text-center py-4">Nothing due in 7 days 🎉</p>}
            {upcomingTasks.map((task) => {
              const p = getPriorityBadge(task.priority);
              return (
                <Link key={task._id} to={`/tasks/${task._id}`} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{task.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{task.project?.title}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <Badge className={p.class} dot={p.dot}>{p.label}</Badge>
                    <p className="text-xs text-slate-400 mt-1">{formatDate(task.dueDate)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const getTimeOfDay = () => {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
};

export default DashboardPage;
