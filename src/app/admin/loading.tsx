export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 h-24" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white h-80" />
        <div className="rounded-2xl border border-slate-200 bg-white h-80" />
      </div>
    </div>
  );
}
