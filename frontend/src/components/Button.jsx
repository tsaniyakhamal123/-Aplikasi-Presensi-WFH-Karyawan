export default function Button({ variant = 'primary', loading, children, className = '', ...props }) {
  return (
    <button
      className={`btn btn-${variant} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? 'Memproses...' : children}
    </button>
  );
}