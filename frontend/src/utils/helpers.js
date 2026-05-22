import { format, formatDistanceToNow, isPast, isToday, addDays } from 'date-fns';

// ── Date Formatting ──────────────────────────────────────────────────────────
export const formatDate = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM d, yyyy');
};

export const formatDateRelative = (date) => {
  if (!date) return '—';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const isOverdue = (dueDate, status) => {
  if (!dueDate || status === 'completed') return false;
  return isPast(new Date(dueDate));
};

export const isDueSoon = (dueDate, status) => {
  if (!dueDate || status === 'completed') return false;
  const soon = addDays(new Date(), 3);
  const due = new Date(dueDate);
  return !isPast(due) && due <= soon;
};

// ── Status Styles ────────────────────────────────────────────────────────────
export const getStatusBadge = (status) => {
  const map = {
    pending:      { label: 'Pending',     class: 'bg-slate-100 text-slate-600' },
    'in-progress':{ label: 'In Progress', class: 'bg-blue-100 text-blue-700' },
    completed:    { label: 'Completed',   class: 'bg-green-100 text-green-700' },
    active:       { label: 'Active',      class: 'bg-emerald-100 text-emerald-700' },
    'on-hold':    { label: 'On Hold',     class: 'bg-yellow-100 text-yellow-700' },
    archived:     { label: 'Archived',    class: 'bg-gray-100 text-gray-500' },
  };
  return map[status] || { label: status, class: 'bg-gray-100 text-gray-600' };
};

export const getPriorityBadge = (priority) => {
  const map = {
    low:      { label: 'Low',      class: 'bg-slate-100 text-slate-600',  dot: 'bg-slate-400' },
    medium:   { label: 'Medium',   class: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-500' },
    high:     { label: 'High',     class: 'bg-orange-100 text-orange-700',dot: 'bg-orange-500' },
    critical: { label: 'Critical', class: 'bg-red-100 text-red-700',      dot: 'bg-red-500' },
  };
  return map[priority] || { label: priority, class: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' };
};

// ── Role Styles ──────────────────────────────────────────────────────────────
export const getRoleBadge = (role) => {
  const map = {
    admin:  { label: 'Admin',  class: 'bg-purple-100 text-purple-700' },
    member: { label: 'Member', class: 'bg-sky-100 text-sky-700' },
  };
  return map[role] || { label: role, class: 'bg-gray-100 text-gray-600' };
};

// ── Misc ─────────────────────────────────────────────────────────────────────
export const truncate = (str, n = 80) =>
  str?.length > n ? `${str.slice(0, n)}…` : str;

export const getInitials = (name = '') =>
  name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

export const pluralize = (count, singular, plural) =>
  `${count} ${count === 1 ? singular : (plural || singular + 's')}`;
