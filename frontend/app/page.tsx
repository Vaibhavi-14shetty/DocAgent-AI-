"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type DocumentItem = {
  document_id: string;
  filename: string;
  category: string;
  document_type: string;
  organized_path: string;
};

type View =
  | "overview"
  | "documents"
  | "search"
  | "upload"
  | "categories"
  | "settings";

export default function Home() {
  const router = useRouter();

  const [activeView, setActiveView] = useState<View>("overview");

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<DocumentItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState("");

  const fetchCustomCategories = async () => {
  try {
    const response = await fetch(
      "http://127.0.0.1:8000/categories"
    );

    if (!response.ok) {
      throw new Error("Failed to fetch categories");
    }

    const data = await response.json();

    setCustomCategories(data.categories);
  } catch (err) {
    console.error("Failed to fetch categories:", err);
  }
};

  const [uploadResult, setUploadResult] = useState<{
    category: string;
    document_type: string;
    extraction_method: string;
  } | null>(null);

  const filteredDocuments =
    selectedCategory === "All"
      ? documents
      : documents.filter(
          (document) => document.category === selectedCategory
        );

  const uniqueCategories = new Set(
    documents.map((document) => document.category)
  ).size;

  const recentDocuments = [...documents].slice(-5).reverse();

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setMessage("");
    setError("");
    setUploadResult(null);
  };

  const fetchDocuments = async () => {
    try {
      setLoadingDocuments(true);

      const response = await fetch(
        "http://127.0.0.1:8000/documents"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }

      const data = await response.json();

      setDocuments(data.documents);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    } finally {
      setLoadingDocuments(false);
    }
  };

  const downloadDocument = (documentId: string) => {
    window.open(
      `http://127.0.0.1:8000/documents/${documentId}/download`,
      "_blank"
    );
  };

  const deleteDocument = async (documentId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/documents/${documentId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete document");
      }

      await fetchDocuments();
    } catch (err) {
      console.error("Delete failed:", err);
      setError("Could not delete the document.");
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchCustomCategories();
  }, []);

  const searchForDocuments = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setSearching(true);
      setError("");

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
      setError("Could not search documents.");
    } finally {
      setSearching(false);
    }
  };

  const uploadDocument = async () => {
  if (!file) {
    setError("Please select a document first.");
    return;
  }

  console.log("1. Starting upload");

  setUploading(true);
  setMessage("");
  setError("");
  setUploadResult(null);

  try {
    const formData = new FormData();
    formData.append("file", file);

    console.log("2. Sending request to backend");

    const response = await fetch(
      "http://127.0.0.1:8000/documents/upload",
      {
        method: "POST",
        body: formData,
      }
    );

    console.log("3. Response received:", response.status);

    if (!response.ok) {
      throw new Error("Upload failed");
    }

    console.log("4. Reading JSON response");

    const data = await response.json();

    console.log("5. Backend response:", data);

    setMessage(`✓ ${data.filename} uploaded successfully.`);

    setUploadResult({
      category: data.classification.category,
      document_type: data.classification.document_type,
      extraction_method: data.extraction_method,
    });

    console.log("6. Upload result state updated");

    setFile(null);

    console.log("7. Fetching updated documents");

    await fetchDocuments();

    console.log("8. Documents fetched");
  } catch (err) {
    console.error("Upload failed:", err);
    setError("Could not upload the document.");
  } finally {
    console.log("9. Upload finished");
    setUploading(false);
  }
};

const createCustomCategory = async () => {
  const categoryName = newCategory.trim();

  if (!categoryName) {
    return;
  }

  try {
    setError("");

    const response = await fetch(
      "http://127.0.0.1:8000/categories",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: categoryName,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || "Failed to create category"
      );
    }

    setCustomCategories((previous) => [
      ...previous,
      data.category,
    ]);

    setNewCategory("");
  } catch (err) {
    console.error("Category creation failed:", err);

    setError(
      err instanceof Error
        ? err.message
        : "Could not create category."
    );
  }
};

  const switchView = (view: View) => {
    setActiveView(view);
    setError("");
  };

  const renderDocumentCard = (document: DocumentItem) => (
    <div
      key={document.document_id}
      className="group rounded-3xl border border-white/10 bg-slate-900/60 p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-950/20"
    >
      <div className="mb-6 flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/15 bg-blue-500/10 text-xl text-blue-300">
          ▤
        </div>

        <span className="rounded-full border border-emerald-500/15 bg-emerald-500/5 px-2.5 py-1 text-xs text-emerald-300">
          Organized
        </span>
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
            .replace(/\b\w/g, (letter) => letter.toUpperCase())}
        </span>
      </div>

      <div className="mt-7 flex gap-2 border-t border-white/5 pt-5">
        <button
          onClick={() => downloadDocument(document.document_id)}
          className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium transition hover:bg-blue-500"
        >
          Download
        </button>

        <button
          onClick={() => deleteDocument(document.document_id)}
          className="rounded-xl border border-red-500/15 bg-red-500/[0.04] px-4 text-sm text-red-300 transition hover:bg-red-500/10"
        >
          Delete
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-violet-600/10 blur-[140px]" />
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
        {/* Dynamic Navigation for this single-page version */}
        <div className="mb-8 flex flex-wrap gap-2 rounded-2xl border border-white/5 bg-slate-900/50 p-2">
          {[
            ["overview", "Overview"],
            ["documents", "My Documents"],
            ["search", "AI Search"],
            ["upload", "Upload Document"],
            ["categories", "Categories"],
            ["settings", "Settings"],
          ].map(([view, label]) => (
            <button
              key={view}
              onClick={() => switchView(view as View)}
              className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                activeView === view
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeView === "overview" && (
          <div className="animate-in fade-in duration-500">
            <section className="mb-10">
              <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
               <div className="w-full">
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/5 px-3 py-1.5 text-sm text-blue-300">
                    <span>✦</span>
                    IntelliDoc Workspace
                  </div>

                  <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
                    Your documents,
                    <span className="block bg-gradient-to-r from-blue-400 via-blue-300 to-violet-400 bg-clip-text text-transparent">
                      intelligently organized.
                    </span>
                  </h1>

                  <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
                    Upload, understand, organize, and retrieve everything
                    from one intelligent workspace.
                  </p>
                </div>

                <button
                  onClick={() => switchView("upload")}
                  className="rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-4 font-semibold shadow-lg shadow-blue-600/20 transition hover:scale-[1.02]"
                >
                  + Upload Document
                </button>
              </div>

              {/* Statistics */}
              <div className="mt-10 grid gap-4 md:grid-cols-3">
                <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
                  <p className="text-sm text-slate-400">
                    Total Documents
                  </p>

                  <p className="mt-5 text-4xl font-semibold">
                    {documents.length}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Stored in your workspace
                  </p>
                </div>

                <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
                  <p className="text-sm text-slate-400">
                    Categories
                  </p>

                  <p className="mt-5 text-4xl font-semibold">
                    {uniqueCategories}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Automatically organized
                  </p>
                </div>

                <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
                  <p className="text-sm text-slate-400">
                    Intelligence Status
                  </p>

                  <p className="mt-5 text-2xl font-semibold text-emerald-300">
                    Search Ready
                  </p>

                  <p className="mt-3 text-sm text-slate-500">
                    Semantic retrieval enabled
                  </p>
                </div>
              </div>
            </section>

            {/* Quick Actions */}
            <section className="mb-8">
              <div className="mb-5">
                <p className="text-xs font-semibold tracking-widest text-slate-600">
                  QUICK ACTIONS
                </p>

                <h2 className="mt-2 text-2xl font-semibold">
                  Continue working
                </h2>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <button
                  onClick={() => switchView("upload")}
                  className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 text-left transition hover:-translate-y-1 hover:border-blue-500/30"
                >
                  <div className="text-2xl text-blue-300">↑</div>

                  <h3 className="mt-5 font-semibold">
                    Upload Document
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Add and process a new document with AI.
                  </p>
                </button>

                <button
                  onClick={() => switchView("search")}
                  className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 text-left transition hover:-translate-y-1 hover:border-violet-500/30"
                >
                  <div className="text-2xl text-violet-300">⌕</div>

                  <h3 className="mt-5 font-semibold">
                    AI Search
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Find documents using natural language.
                  </p>
                </button>

                <button
                  onClick={() => switchView("documents")}
                  className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 text-left transition hover:-translate-y-1 hover:border-blue-500/30"
                >
                  <div className="text-2xl text-emerald-300">▤</div>

                  <h3 className="mt-5 font-semibold">
                    My Documents
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Browse and manage your complete library.
                  </p>
                </button>
              </div>
            </section>

            {/* Recent Documents */}
            <section className="rounded-3xl border border-white/10 bg-slate-900/60 p-8">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-slate-600">
                    RECENT ACTIVITY
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold">
                    Recent Documents
                  </h2>
                </div>

                <button
                  onClick={() => switchView("documents")}
                  className="text-sm text-blue-300 transition hover:text-blue-200"
                >
                  View all →
                </button>
              </div>

              {loadingDocuments ? (
                <p className="text-slate-400">
                  Loading documents...
                </p>
              ) : recentDocuments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">
                  <h3 className="font-semibold">
                    No documents yet
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Upload your first document to get started.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {recentDocuments.slice(0, 3).map(renderDocumentCard)}
                </div>
              )}
            </section>
          </div>
        )}

        {/* UPLOAD */}
        {activeView === "upload" && (
          <section className="mx-auto max-w-4xl animate-in fade-in duration-500">
            <div className="mb-10 text-center">
              <div className="mb-4 inline-flex rounded-full border border-blue-500/20 bg-blue-500/5 px-3 py-1.5 text-sm text-blue-300">
                DOCUMENT PROCESSING
              </div>

              <h1 className="text-4xl font-bold">
                Upload a document
              </h1>

              <p className="mt-4 text-slate-400">
                IntelliDoc will extract, understand, classify, and organize it.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-8">
              <label
                htmlFor="document-upload"
                className="block cursor-pointer"
              >
                <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950/60 p-14 text-center transition hover:border-blue-400/60 hover:bg-blue-500/[0.03]">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-500/10 text-4xl text-blue-300">
                    ↑
                  </div>

                  <h2 className="mt-6 text-xl font-semibold">
                    {file
                      ? file.name
                      : "Choose a document to upload"}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    PDF, JPG and PNG supported
                  </p>
                </div>
              </label>

              <input
                id="document-upload"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                onClick={uploadDocument}
                disabled={!file || uploading}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-4 font-semibold transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading
                  ? "Processing document..."
                  : "Upload & Process Document"}
              </button>

              {message && (
                <div className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-emerald-300">
                  {message}
                </div>
              )}

              {error && (
                <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-red-300">
                  {error}
                </div>
              )}

              {uploadResult && (
                <div className="mt-6 rounded-2xl border border-blue-500/20 bg-blue-500/[0.04] p-6">
                  <h3 className="font-semibold text-blue-200">
                    AI Processing Result
                  </h3>

                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl bg-slate-950/70 p-4">
                      <p className="text-xs text-slate-500">
                        Category
                      </p>

                      <p className="mt-2 font-medium">
                        {uploadResult.category}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-950/70 p-4">
                      <p className="text-xs text-slate-500">
                        Document Type
                      </p>

                      <p className="mt-2 font-medium">
                        {uploadResult.document_type}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-950/70 p-4">
                      <p className="text-xs text-slate-500">
                        Extraction
                      </p>

                      <p className="mt-2 font-medium">
                        {uploadResult.extraction_method}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SEARCH */}
        {activeView === "search" && (
          <section className="mx-auto max-w-5xl animate-in fade-in duration-500">
            <div className="mb-10 text-center">
              <div className="mb-4 inline-flex rounded-full border border-violet-500/20 bg-violet-500/5 px-3 py-1.5 text-sm text-violet-300">
                INTELLIDOC AI SEARCH
              </div>

              <h1 className="text-4xl font-bold">
                Find documents naturally.
              </h1>

              <p className="mt-4 text-slate-400">
                Describe what you are looking for instead of remembering file names.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    searchForDocuments();
                  }
                }}
                placeholder='Try "Find my resume"'
                className="flex-1 rounded-2xl border border-white/10 bg-slate-900/70 px-6 py-5 outline-none transition placeholder:text-slate-600 focus:border-blue-500/60"
              />

              <button
                onClick={searchForDocuments}
                disabled={searching}
                className="rounded-2xl bg-white px-8 py-5 font-semibold text-slate-950 transition hover:bg-slate-200 disabled:opacity-50"
              >
                {searching ? "Searching..." : "Search"}
              </button>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {[
                "Find my Aadhaar card",
                "Show my resume",
                "Find financial documents",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setSearchQuery(suggestion)}
                  className="rounded-full border border-white/5 bg-white/[0.03] px-4 py-2 text-sm text-slate-400 transition hover:border-blue-500/20 hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {searchQuery && (
              <div className="mt-10">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">
                    Search Results
                  </h2>

                  {searchResults.length > 0 && (
                    <span className="text-sm text-slate-500">
                      {searchResults.length} results
                    </span>
                  )}
                </div>

                {searching ? (
                  <div className="rounded-3xl border border-white/5 bg-slate-900/50 p-10 text-center text-slate-400">
                    Searching your document workspace...
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="rounded-3xl border border-white/5 bg-slate-900/50 p-12 text-center">
                    <div className="text-4xl text-slate-600">
                      ⌕
                    </div>

                    <h3 className="mt-4 font-semibold">
                      No matching documents found
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      Try describing the document differently.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {searchResults.map(renderDocumentCard)}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* DOCUMENTS */}
        {activeView === "documents" && (
          <section className="animate-in fade-in duration-500">
            <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold tracking-widest text-slate-600">
                  DOCUMENT LIBRARY
                </p>

                <h1 className="mt-3 text-4xl font-bold">
                  My Documents
                </h1>

                <p className="mt-3 text-slate-400">
                  Browse and manage everything in your workspace.
                </p>
              </div>

              <div className="rounded-xl border border-white/5 bg-slate-900/60 px-4 py-2 text-sm text-slate-400">
                {filteredDocuments.length} documents
              </div>
            </div>

            <div className="mb-8 flex flex-wrap gap-2">
              {[
                "All",
                "Identity",
                "Employment",
                "Financial",
              ].map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                    selectedCategory === category
                      ? "bg-blue-600 text-white"
                      : "border border-white/5 bg-slate-900/50 text-slate-400 hover:text-white"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {loadingDocuments ? (
              <div className="rounded-3xl border border-white/5 bg-slate-900/50 p-12 text-center text-slate-400">
                Loading your documents...
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
                <h3 className="text-lg font-semibold">
                  No documents found
                </h3>

                <p className="mt-2 text-slate-500">
                  Upload a document to start building your workspace.
                </p>

                <button
                  onClick={() => switchView("upload")}
                  className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium transition hover:bg-blue-500"
                >
                  Upload Document
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredDocuments.map(renderDocumentCard)}
              </div>
            )}
          </section>
        )}

        {/* CATEGORIES */}
{activeView === "categories" && (
  <section className="animate-in fade-in duration-500">
    <div className="mb-10">
      <p className="text-xs font-semibold tracking-widest text-slate-600">
        ORGANIZATION
      </p>

      <h1 className="mt-3 text-4xl font-bold">
        Document Categories
      </h1>

      <p className="mt-3 text-slate-400">
        Your documents are automatically organized by IntelliDoc AI.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={newCategory}
          onChange={(event) => setNewCategory(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              createCustomCategory();
            }
          }}
          placeholder="Create your own category..."
          className="flex-1 rounded-xl border border-white/10 bg-slate-900/70 px-5 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-blue-500/60"
        />

        <button
          onClick={createCustomCategory}
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold transition hover:bg-blue-500"
        >
          + Create Category
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
          {error}
        </div>
      )}
    </div>

    {(() => {
      const documentCategories = documents.map(
        (document) => document.category
      );

      const allCategories = [
        ...new Set([
          ...documentCategories,
          ...customCategories,
        ]),
      ];

      return allCategories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
          <h3 className="font-semibold">
            No categories yet
          </h3>

          <p className="mt-2 text-slate-500">
            Create a category or upload a document to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {allCategories.map((category) => {
            const count = documents.filter(
              (document) => document.category === category
            ).length;

            return (
              <button
                key={category}
                onClick={() => {
                  setSelectedCategory(category);
                  switchView("documents");
                }}
                className="rounded-3xl border border-white/10 bg-slate-900/60 p-7 text-left transition hover:-translate-y-1 hover:border-blue-500/30"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-xl text-blue-300">
                  ◈
                </div>

                <h2 className="mt-6 text-xl font-semibold">
                  {category}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {count}{" "}
                  {count === 1 ? "document" : "documents"}
                </p>
              </button>
            );
          })}
        </div>
      );
    })()}
  </section>
)}

        {/* SETTINGS */}
        {activeView === "settings" && (
          <section className="mx-auto max-w-4xl animate-in fade-in duration-500">
            <div className="mb-10">
              <p className="text-xs font-semibold tracking-widest text-slate-600">
                WORKSPACE
              </p>

              <h1 className="mt-3 text-4xl font-bold">
                Settings
              </h1>

              <p className="mt-3 text-slate-400">
                Manage your IntelliDoc AI workspace.
              </p>
            </div>

            <div className="space-y-5">
              <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-7">
                <h2 className="font-semibold">
                  Workspace Information
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-slate-950/60 p-4">
                    <p className="text-xs text-slate-500">
                      Workspace
                    </p>

                    <p className="mt-2 font-medium">
                      IntelliDoc AI
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950/60 p-4">
                    <p className="text-xs text-slate-500">
                      Documents
                    </p>

                    <p className="mt-2 font-medium">
                      {documents.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-7">
                <h2 className="font-semibold">
                  AI Intelligence
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Document classification and semantic search are currently
                  enabled.
                </p>

                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-2 text-sm text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  AI Services Online
                </div>
              </div>
            </div>
          </section>
        )}

        <footer className="py-12 text-center">
          <p className="text-sm text-slate-600">
            IntelliDoc AI · Understand. Organize. Retrieve.
          </p>
        </footer>
      </div>
    </div>
  );
}