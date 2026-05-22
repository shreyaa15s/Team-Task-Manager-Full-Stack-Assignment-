import { getInitials } from '../../utils/helpers';

const Avatar = ({ user, size = 'md', className = '' }) => {
  const sizes = {
    xs:  'h-6 w-6 text-xs',
    sm:  'h-7 w-7 text-xs',
    md:  'h-9 w-9 text-sm',
    lg:  'h-11 w-11 text-base',
    xl:  'h-16 w-16 text-xl',
  };

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name}
        className={`rounded-full object-cover flex-shrink-0 ${sizes[size]} ${className}`}
      />
    );
  }

  return (
    <div className={`rounded-full bg-indigo-500 text-white font-semibold flex items-center justify-center flex-shrink-0 ${sizes[size]} ${className}`}>
      {getInitials(user?.name)}
    </div>
  );
};

export const AvatarGroup = ({ users = [], max = 4, size = 'sm' }) => {
  const visible = users.slice(0, max);
  const extra = users.length - max;

  return (
    <div className="flex -space-x-2">
      {visible.map((u, i) => (
        <Avatar key={u._id || i} user={u} size={size} className="ring-2 ring-white" />
      ))}
      {extra > 0 && (
        <div className="h-7 w-7 rounded-full bg-slate-200 ring-2 ring-white flex items-center justify-center text-xs font-medium text-slate-600">
          +{extra}
        </div>
      )}
    </div>
  );
};

export default Avatar;
