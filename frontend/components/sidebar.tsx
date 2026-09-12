"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  {
    name: "Workspace",
    href: "/",
    icon: "▦",
  },
  {
    name: "Upload",
    href: "/upload",
    icon: "↑",
  },
  {
    name: "Search",
    href: "/search",
    icon: "⌕",
  },
  {
    name: "Documents",
    href: "/documents",
    icon: "▤",
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-white/10 bg-slate-950/80 px-5 py-6 backdrop-blur-xl lg:block">
      {/* Logo */}
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-blue-500/30 to-violet-500/30 shadow-lg shadow-blue-500/10">
          <div className="absolute h-6 w-6 rotate-45 rounded-md border border-blue-300/50" />
          <div className="relative h-2.5 w-2.5 rounded-full bg-white shadow-lg shadow-blue-400" />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            IntelliDoc <span className="text-blue-400">AI</span>
          </h1>

          <p className="text-xs text-slate-500">
            Document intelligence
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="space-y-2">
        <p className="mb-3 px-3 text-xs font-medium uppercase tracking-wider text-slate-600">
          Workspace
        </p>

        {navigationItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-blue-500/10 text-blue-300 shadow-lg shadow-blue-950/20"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-lg transition ${
                  isActive
                    ? "bg-blue-500/15 text-blue-300"
                    : "bg-white/[0.03] text-slate-500 group-hover:text-white"
                }`}
              >
                {item.icon}
              </span>

              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* AI Status */}
      <div className="absolute bottom-8 left-5 right-5">
        <div className="rounded-2xl border border-blue-500/15 bg-blue-500/[0.04] p-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />

            <span className="text-sm font-medium text-slate-300">
              IntelliDoc AI Ready
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Your document intelligence workspace is active.
          </p>
        </div>
      </div>
    </aside>
  );
}