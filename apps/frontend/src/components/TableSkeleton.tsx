export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="divide-y divide-slate-100 bg-white">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="flex items-center gap-4 px-2 py-4">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <div
              key={colIdx}
              className="h-3.5 animate-pulse rounded-full bg-slate-100"
              style={{ width: colIdx === 0 ? '160px' : colIdx === 1 ? '100px' : '100%' }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
