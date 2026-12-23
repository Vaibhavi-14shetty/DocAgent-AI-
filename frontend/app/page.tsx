"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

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
  const searchParams = useSearchParams();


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
  const [movingDocumentId, setMovingDocumentId] = useState<string | null>(null);
  
  useEffect(() => {
  const token = localStorage.getItem("access_token");

  if (!token) {
    router.push("/login");
  }
}, [router]);



  const fetchCustomCategories = async () => {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/categories`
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

      const token = localStorage.getItem("access_token");

const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/documents`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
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

  const openDocument = async (documentId: string) => {
  try {
    const token = localStorage.getItem("access_token");

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}/download`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Could not open document");
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);

    window.open(url, "_blank");

  } catch (err) {
    console.error("Open document failed:", err);
    setError("Could not open the document.");
  }
};

  const downloadDocument = async (documentId: string) => {
  try {
    const token = localStorage.getItem("access_token");

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}/download`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Could not download document");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = documents.find((item) => item.document_id === documentId)?.filename ?? "document";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Download failed:", err);
    setError("Could not download the document.");
  }
};

  const deleteDocument = async (documentId: string) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this document?"
  );

  if (!confirmed) {
    return;
  }

  try {
    const token = localStorage.getItem("access_token");

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to delete document");
    }

    setMessage("Document deleted successfully!");
    setError("");

    await fetchDocuments();
  } catch (err) {
    console.error("Delete failed:", err);
    setError("Could not delete the document.");
  }
};

useEffect(() => {
  const token = localStorage.getItem("access_token");

  if (!token) {
    return;
  }

  fetchDocuments();
  fetchCustomCategories();
}, []);
  const searchDocuments = async (queryOverride?: string) => {
  const query = (queryOverride ?? searchQuery).trim();

  if (!query) {
    setSearchResults([]);
    return;
  }

  try {
    setSearching(true);
    setError("");

    const token = localStorage.getItem("access_token");
const response = await fetch(
  `${process.env.NEXT_PUBLIC_API_URL}/documents/search?query=${encodeURIComponent(
    query
  )}`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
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
setUploading(true);
  setMessage("");
  setError("");
  setUploadResult(null);

  try {
    const formData = new FormData();
    formData.append("file", file);
const token = localStorage.getItem("access_token");
const response = await fetch(
  `${process.env.NEXT_PUBLIC_API_URL}/documents/upload`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  }
);
if (!response.ok) {
      throw new Error("Upload failed");
    }
const data = await response.json();
setMessage(`✓ ${data.filename} uploaded successfully.`);

    setUploadResult({
      category: data.classification.category,
      document_type: data.classification.document_type,
      extraction_method: data.extraction_method,
    });
setFile(null);
await fetchDocuments();
} catch (err) {
    console.error("Upload failed:", err);
    setError("Could not upload the document.");
  } finally {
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
      `${process.env.NEXT_PUBLIC_API_URL}/categories`,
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

  const moveDocument = async (documentId: string) => {
    if (!newCategory) {
      setError("Please select a category.");
      return;
    }

    try {
      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}/category`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            new_category: newCategory,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Move failed");
      }

      setMovingDocumentId(null);
      setNewCategory("");
      setError("");
      setMessage("Document moved successfully!");

      await fetchDocuments();
    } catch (err) {
      console.error("Move failed:", err);
      setError("Could not move the document.");
    }
  };

  const renderDocumentCard = (document: DocumentItem) => (
    <div
      key={document.document_id}
      className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 transition hover:-translate-y-1 hover:border-blue-400/30"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold" title={document.filename}>
            {document.filename}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {document.document_type} · {document.category}
          </p>
        </div>
        <span className="text-2xl text-blue-300">▤</span>
      </div>

      {/* Move controls */}
      {movingDocumentId === document.document_id && (
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <p className="mb-2 text-xs text-slate-400">Move document to:</p>

          <select
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="">Select category</option>

            {[
              "Finance",
              "Employment",
              "Education",
              "Legal",
              "Personal",
              "Other",
            ].map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <div className="mt-3 flex gap-2">
            <button
              onClick={() => moveDocument(document.document_id)}
              className="flex-1 rounded-xl bg-blue-600 py-2 text-sm font-medium transition hover:bg-blue-500"
            >
              Move
            </button>

            <button
              onClick={() => {
                setMovingDocumentId(null);
                setNewCategory("");
              }}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-2">
        <button
          onClick={() => openDocument(document.document_id)}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium transition hover:bg-white/10"
        >
          Open
        </button>

        <button
          onClick={() => downloadDocument(document.document_id)}
          className="flex-1 rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium transition hover:bg-blue-500"
        >
          Download
        </button>

        <button
          onClick={() => {
            setMovingDocumentId(document.document_id);
            setNewCategory("");
          }}
          className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/5"
        >
          Move
        </button>

        <button
          onClick={() => deleteDocument(document.document_id)}
          className="rounded-xl border border-red-500/20 px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/10"
        >
          Delete
        </button>
      </div>
    </div>
  );

  const searchForDocuments = async (queryOverride?: string) => {
  const query = (queryOverride ?? searchQuery).trim();

  if (!query) {
    setSearchResults([]);
    return;
  }

  try {
    setSearching(true);
    setError("");

    const token = localStorage.getItem("access_token");
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/documents/search?query=${encodeURIComponent(
        query
      )}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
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
  return (
    <div className="min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Premium Animated Background */}
<div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
  <motion.div
    animate={{
      x: [0, 80, 0],
      y: [0, 40, 0],
      scale: [1, 1.15, 1],
    }}
    transition={{
      duration: 18,
      repeat: Infinity,
      ease: "easeInOut",
    }}
    className="absolute left-[10%] top-[-10%] h-[420px] w-[420px] rounded-full bg-blue-600/10 blur-[140px]"
  />

  <motion.div
    animate={{
      x: [0, -70, 0],
      y: [0, 60, 0],
      scale: [1, 1.2, 1],
    }}
    transition={{
      duration: 22,
      repeat: Infinity,
      ease: "easeInOut",
    }}
    className="absolute right-[-5%] top-[25%] h-[460px] w-[460px] rounded-full bg-violet-600/10 blur-[150px]"
  />

  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.06),transparent_40%)]" />
</div>

<div className="relative mx-auto max-w-7xl px-6 py-4 lg:px-10">
        
        {/* Premium Navigation */}
  <div className="sticky top-0 z-50 mb-10 flex flex-col gap-5 rounded-3xl border border-white/10 bg-slate-900/95 p-4 shadow-2xl shadow-black/20 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
  <div className="flex items-center gap-3 px-2">
    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-xl font-bold shadow-lg shadow-blue-500/20">
      I
    </div>

    <div>
      <p className="font-semibold tracking-tight">IntelliDoc AI</p>
      <p className="text-xs text-slate-500">Intelligent document workspace</p>
    </div>
  </div>

  <div className="flex flex-wrap gap-2">
    {[
      ["overview", "Overview"],
      ["documents", "Documents"],
      ["search", "AI Search"],
      ["upload", "Upload"],
      ["categories", "Categories"],
      ["settings", "Settings"],
    ].map(([view, label]) => (
      <button
        key={view}
        onClick={() => switchView(view as View)}
        className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
          activeView === view
            ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-600/20"
            : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
        }`}
      >
        {label}
      </button>
    ))}
  </div>
</div>

{message && (
  <div className="mx-auto mb-8 flex max-w-2xl items-center justify-center rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-500/15 via-emerald-400/10 to-teal-500/15 px-6 py-5 text-center text-emerald-200 shadow-[0_0_30px_rgba(16,185,129,0.15)] ring-1 ring-emerald-400/10">
    <span className="text-sm font-semibold tracking-wide">
      {message}
    </span>
  </div>
)}

{/* OVERVIEW */}
{activeView === "overview" && (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
  >
    {/* Hero */}
    <section className="relative mb-10 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-500/[0.12] via-slate-900/80 to-violet-500/[0.12] p-8 shadow-2xl shadow-black/20 md:p-12">
      <div className="absolute right-[-80px] top-[-100px] h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="absolute bottom-[-120px] left-[-80px] h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-blue-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            AI-powered workspace
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            Your documents.
            <span className="block bg-gradient-to-r from-blue-300 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
              Smarter than ever.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-400 md:text-lg">
            Upload, understand, organize, and retrieve your documents from one
            intelligent workspace.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => switchView("upload")}
              className="rounded-2xl bg-white px-6 py-3.5 font-semibold text-slate-950 transition-all duration-300 hover:-translate-y-1 hover:bg-slate-200"
            >
              + Upload document
            </button>

            <button
              onClick={() => switchView("search")}
              className="rounded-2xl border border-white/10 bg-white/[0.05] px-6 py-3.5 font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.1]"
            >
              Explore AI Search →
            </button>
          </div>
        </div>

        <div className="hidden h-36 w-36 shrink-0 items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.04] shadow-inner lg:flex">
          <div className="text-center">
            <div className="text-5xl">✦</div>
            <p className="mt-2 text-xs uppercase tracking-widest text-slate-500">
              Intelligence
            </p>
          </div>
        </div>
      </div>
    </section>

    {/* Statistics */}
    <section className="mb-10 grid gap-4 md:grid-cols-3">
      {[
        {
          label: "Total Documents",
          value: documents.length,
          description: "Stored in your workspace",
          icon: "▤",
          color: "blue",
        },
        {
          label: "Categories",
          value: uniqueCategories,
          description: "Automatically organized",
          icon: "◈",
          color: "violet",
        },
        {
          label: "Intelligence Status",
          value: "Ready",
          description: "Semantic retrieval enabled",
          icon: "✦",
          color: "emerald",
        },
      ].map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1, duration: 0.4 }}
          className="group rounded-3xl border border-white/10 bg-slate-900/70 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:bg-slate-900"
        >
          <div className="flex items-start justify-between">
            <p className="text-sm text-slate-400">{stat.label}</p>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05] text-lg text-blue-300 transition-transform duration-300 group-hover:scale-110">
              {stat.icon}
            </div>
          </div>

          <p
            className={`mt-6 text-4xl font-bold ${
              stat.color === "emerald"
                ? "text-emerald-300"
                : "text-white"
            }`}
          >
            {stat.value}
          </p>

          <p className="mt-2 text-sm text-slate-500">{stat.description}</p>
        </motion.div>
      ))}
    </section>

    {/* Quick Actions */}
    <section className="mb-10">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-300/70">
          Workspace shortcuts
        </p>

        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          What would you like to do?
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: "Upload Document",
            description: "Add and process a new document with AI.",
            icon: "↑",
            view: "upload",
          },
          {
            title: "AI Search",
            description: "Find documents using natural language.",
            icon: "⌕",
            view: "search",
          },
          {
            title: "My Documents",
            description: "Browse and manage your complete library.",
            icon: "▤",
            view: "documents",
          },
        ].map((action, index) => (
          <motion.button
            key={action.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.1, duration: 0.4 }}
            onClick={() => switchView(action.view as View)}
            className="group rounded-3xl border border-white/10 bg-slate-900/70 p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-2xl text-blue-300 transition-transform duration-300 group-hover:scale-110">
                {action.icon}
              </div>

              <span className="text-slate-600 transition-all group-hover:translate-x-1 group-hover:text-blue-300">
                →
              </span>
            </div>

            <h3 className="mt-6 font-semibold">{action.title}</h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {action.description}
            </p>
          </motion.button>
        ))}
      </div>
    </section>

    {/* Recent Documents */}
    <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/10 md:p-8">
      <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-600">
            Recent activity
          </p>

          <h2 className="mt-2 text-2xl font-semibold">
            Recent Documents
          </h2>
        </div>

        <button
          onClick={() => switchView("documents")}
          className="text-sm font-medium text-blue-300 transition hover:text-blue-200"
        >
          View all →
        </button>
      </div>

      {loadingDocuments ? (
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-10 text-center text-slate-400">
          Loading documents...
        </div>
      ) : recentDocuments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-2xl text-blue-300">
            ↑
          </div>

          <h3 className="mt-5 font-semibold">Your workspace is empty</h3>

          <p className="mt-2 text-sm text-slate-500">
            Upload your first document to start building your library.
          </p>

          <button
            onClick={() => switchView("upload")}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
          >
            Upload your first document
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recentDocuments.slice(0, 3).map(renderDocumentCard)}
        </div>
      )}
    </section>
  </motion.div>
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
                onClick={() => searchForDocuments()}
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
              ) : (             <>

<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
  {filteredDocuments.map(renderDocumentCard)}
</div>
              </>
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