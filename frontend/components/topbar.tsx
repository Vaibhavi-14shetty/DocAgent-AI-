"use client";

export default function Topbar() {
  return (
    <header className="fixed top-0 right-0 left-0 z-50 border-b border-white/5 bg-slate-950/95 backdrop-blur-xl lg:left-72">
      <div className="flex h-20 items-center justify-end gap-4 px-6 lg:px-10">
        {/* Notifications */}
        <button
          type="button"
          className="relative rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
          aria-label="Notifications"
        >
          <span className="text-lg">🔔</span>
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-400" />
        </button>

        {/* Profile */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/20 text-sm font-semibold text-blue-300">
            V
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-medium text-white">Vaibhavi</p>
            <p className="text-xs text-slate-500">Workspace</p>
          </div>
        </div>
      </div>
    </header>
  );
}