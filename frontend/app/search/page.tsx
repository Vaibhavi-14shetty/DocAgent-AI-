"use client";

import { useState } from "react";

type DocumentItem = {
  document_id: string;
  filename: string;
  category: string;
  document_type: string;
  organized_path: string;
  distance?: number;
};

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<DocumentItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");

  const searchForDocuments = async () => {
    if (!searchQuery.trim()) {
      return;
    }

    try {
      setSearching(true);
      setError("");
      setHasSearched(true);

      const response = await fetch(
        `http://127.0.0.1:8000/documents/search?query=${encodeURIComponent(
          searchQuery
        )}`
      );

      if (!response.ok) {
        throw new Error("Search failed");
      }

      const data = await response.json();

      setSearchResults(data.results);
    } catch (err) {
      console.error("Search failed:", err);
      setError("Could not search your documents.");
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const downloadDocument = (documentId: string) => {
    window.open(
      `http://127.0.0.1:8000/documents/${documentId}/download`,
      "_blank"
    );
  };

  const handleSuggestionClick = (query: string) => {
    setSearchQuery(query);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Background effects */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-violet-600/10 blur-[140px]" />
      </div>

      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Header */}
        <section className="mb-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/5 px-3 py-1.5 text-sm text-blue-300">
            <span>✦</span>
            IntelliDoc Intelligence
          </div>

          <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
            Find what you need,
            <span className="block bg-gradient-to-r from-blue-400 via-blue-300 to-violet-400 bg-clip-text text-transparent">
              naturally.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-400">
            Search your document workspace using natural language instead of
            remembering exact file names.
          </p>
        </section>

        {/* Search box */}
        <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur-xl md:p-8">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <div className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-xl text-slate-500">
                ⌕
              </div>

              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    searchForDocuments();
                  }
                }}
                placeholder='Try "Find my resume"'
                className="w-full rounded-2xl border border-white/10 bg-slate-950/80 py-4 pl-14 pr-5 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/10"
              />
            </div>

            <button
              onClick={searchForDocuments}
              disabled={searching || !searchQuery.trim()}
              className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-8 py-4 font-semibold shadow-lg shadow-blue-600/20 transition hover:scale-[1.02] hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 disabled:shadow-none"
            >
              {searching ? "Searching..." : "Search Documents"}
            </button>
          </div>

          {/* Suggestions */}
          <div className="mt-6">
            <p className="mb-3 text-sm text-slate-500">
              Try asking IntelliDoc
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                "Find my resume",
                "Show my identity documents",
                "Find my Aadhaar card",
                "Show employment documents",
              ].map((query) => (
                <button
                  key={query}
                  onClick={() => handleSuggestionClick(query)}
                  className="rounded-full border border-white/5 bg-white/[0.03] px-4 py-2 text-sm text-slate-400 transition hover:border-blue-500/20 hover:bg-blue-500/10 hover:text-blue-300"
                >
                  {query}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/5 p-5 text-red-300">
            {error}
          </div>
        )}

        {/* Results */}
        {hasSearched && (
          <section className="mt-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-slate-500">
                  SEARCH RESULTS
                </p>

                <h2 className="mt-2 text-3xl font-semibold">
                  {searching
                    ? "Searching your workspace..."
                    : searchResults.length > 0
                    ? "Documents found"
                    : "No documents found"}
                </h2>
              </div>

              {!searching && searchResults.length > 0 && (
                <div className="rounded-xl border border-white/5 bg-slate-900 px-4 py-2 text-sm text-slate-400">
                  {searchResults.length}{" "}
                  {searchResults.length === 1 ? "result" : "results"}
                </div>
              )}
            </div>

            {/* Loading */}
            {searching ? (
              <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-12 text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-blue-500/10 text-xl text-blue-300">
                  ✦
                </div>

                <h3 className="font-semibold">
                  IntelliDoc is searching by meaning
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Looking through your indexed document workspace...
                </p>
              </div>
            ) : searchResults.length === 0 ? (
              /* Empty state */
              <div className="rounded-3xl border border-dashed border-white/10 bg-slate-900/40 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-2xl text-blue-300">
                  ⌕
                </div>

                <h3 className="mt-5 text-lg font-semibold">
                  No matching documents found
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                  Try describing your document differently or using a broader
                  search query.
                </p>
              </div>
            ) : (
              /* Result cards */
              <div className="grid gap-4 md:grid-cols-2">
                {searchResults.map((document, index) => (
                  <div
                    key={document.document_id}
                    className="group relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-950/20"
                  >
                    <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-blue-500/[0.03] blur-2xl transition group-hover:bg-blue-500/[0.08]" />

                    <div className="relative">
                      <div className="mb-6 flex items-start justify-between">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/15 bg-blue-500/10 text-xl text-blue-300">
                          ▤
                        </div>

                        {index === 0 && (
                          <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                            Best match
                          </span>
                        )}
                      </div>

                      <h3
                        className="truncate text-lg font-semibold"
                        title={document.filename}
                      >
                        {document.filename}
                      </h3>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                          {document.category}
                        </span>

                        <span className="rounded-full bg-white/[0.05] px-3 py-1 text-xs text-slate-400">
                          {document.document_type
                            .replace(/_/g, " ")
                            .replace(/\b\w/g, (letter) =>
                              letter.toUpperCase()
                            )}
                        </span>
                      </div>

                      <div className="mt-7 border-t border-white/5 pt-5">
                        <button
                          onClick={() =>
                            downloadDocument(document.document_id)
                          }
                          className="w-full rounded-xl bg-blue-600 py-3 text-sm font-medium transition hover:bg-blue-500"
                        >
                          Download Document
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Before searching */}
        {!hasSearched && (
          <section className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/5 bg-slate-900/40 p-6">
              <div className="mb-4 text-xl text-blue-300">01</div>
              <h3 className="font-semibold">Ask naturally</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Describe the document without needing its exact filename.
              </p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-slate-900/40 p-6">
              <div className="mb-4 text-xl text-violet-300">02</div>
              <h3 className="font-semibold">Semantic search</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                IntelliDoc searches documents based on meaning and context.
              </p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-slate-900/40 p-6">
              <div className="mb-4 text-xl text-emerald-300">03</div>
              <h3 className="font-semibold">Retrieve instantly</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Find the relevant document and download it directly.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}