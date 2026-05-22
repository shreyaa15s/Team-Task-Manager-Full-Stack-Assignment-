const Badge = ({ children, className = '', dot }) => (
  <span className={`badge ${className}`}>
    {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
    {children}
  </span>
);

export default Badge;
