const EmptyState = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    {icon && (
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl">
        {icon}
      </div>
    )}
    <h3 className="mb-1 text-base font-semibold text-slate-700">{title}</h3>
    {description && <p className="mb-4 text-sm text-slate-400 max-w-xs">{description}</p>}
    {action}
  </div>
);

export default EmptyState;
