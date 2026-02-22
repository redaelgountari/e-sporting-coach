export function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 bg-muted rounded-xl" />
          <div className="flex-1">
            <div className="h-8 bg-muted rounded w-48 mb-2" />
            <div className="h-4 bg-muted rounded w-32" />
          </div>
          <div className="hidden md:flex items-center gap-4 bg-secondary/50 rounded-xl p-4">
            <div className="w-16 h-16 bg-muted rounded" />
            <div>
              <div className="h-6 bg-muted rounded w-24 mb-2" />
              <div className="h-4 bg-muted rounded w-16" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}>
              <div className="h-3 bg-muted rounded w-16 mb-2" />
              <div className="h-5 bg-muted rounded w-20" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-4">
            <div className="h-3 bg-muted rounded w-16 mb-3" />
            <div className="h-8 bg-muted rounded w-12 mb-2" />
            <div className="h-3 bg-muted rounded w-20" />
          </div>
        ))}
      </div>

      <div className="bg-secondary rounded-lg h-9 w-64" />

      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-lg p-4 h-20" />
        ))}
      </div>
    </div>
  );
}
