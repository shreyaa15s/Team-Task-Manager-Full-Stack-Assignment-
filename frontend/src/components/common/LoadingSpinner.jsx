const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-2',
    lg: 'h-12 w-12 border-3',
  };

  return (
    <div className={`animate-spin rounded-full border-indigo-500 border-t-transparent ${sizes[size]} ${className}`} />
  );
};

export const FullPageLoader = () => (
  <div className="flex h-screen w-full items-center justify-center bg-slate-50">
    <div className="text-center">
      <LoadingSpinner size="lg" className="mx-auto mb-3" />
      <p className="text-sm text-slate-500">Loading…</p>
    </div>
  </div>
);

export default LoadingSpinner;
