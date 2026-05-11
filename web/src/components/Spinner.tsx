export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg
      className="spinner"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Yukleniyor"
      role="status"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.15" />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Skeleton({ width, height = 16 }: { width?: string | number; height?: number }) {
  return (
    <div className="skeleton" style={{ width: width ?? "100%", height }} role="presentation" />
  );
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card" role="presentation">
      <Skeleton height={18} width="70%" />
      <Skeleton height={14} width="40%" />
      <Skeleton height={14} width="60%" />
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="table-wrap">
      <table aria-hidden="true">
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i}>
                <Skeleton height={12} width={60 + (i % 3) * 30} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}>
                  <Skeleton height={12} width={40 + (c % 4) * 35} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
