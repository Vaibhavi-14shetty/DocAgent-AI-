"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Topbar() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = () => {
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
    } else {
      router.push("/search");
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-slate-950/70 backdrop-blur-xl">
      <div className="flex h-20 items-center justify-between gap-6 px-6 lg:px-10">

        {/* Global Search */}
        <div className="flex flex-1 items-center">
          <div className="flex w-full max-w-2xl items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition focus-within:border-blue-400/50 focus-within:bg-white/[0.05]">
            <span className="text-slate-500">⌕</span>

            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleSearch();
                }
              }}
              placeholder="Search your documents with AI..."
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"
            />

            <button
              onClick={handleSearch}
              className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-300 transition hover:bg-blue-500/20"
            >
              Search
            </button>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-4">
          <button
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400 transition hover:text-white"
            aria-label="Notifications"
          >
            ♧
          </button>

          <div className="hidden items-center gap-3 sm:flex">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 text-sm font-semibold">
              V
            </div>

            <div className="hidden xl:block">
              <p className="text-sm font-medium">Vaibhavi</p>
              <p className="text-xs text-slate-500">Workspace</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}