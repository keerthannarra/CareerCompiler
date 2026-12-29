export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      style={{
        minHeight: 'calc(100vh - 72px)',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--color-text-muted)',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: '28px',
          height: '28px',
          border: '3px solid var(--color-border)',
          borderTopColor: 'var(--color-primary)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
    </div>
  );
}
