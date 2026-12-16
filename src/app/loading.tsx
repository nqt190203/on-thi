export default function HomeLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="h-5 w-48 rounded-full bg-slate-200" />
        <div className="h-8 w-3/4 rounded-lg bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 h-52 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-slate-200" />
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
