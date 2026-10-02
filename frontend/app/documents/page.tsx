"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type DocumentItem = {
  document_id: string;
  filename: string;
  category: string;
  document_type: string;
  organized_path: string;
};

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [movingDocumentId, setMovingDocumentId] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState("");

  const fetchDocuments = async () => {
  try {
    setLoading(true);
    setError("");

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

    setDocuments(data.documents || []);
  } catch (err) {
    console.error(err);
    setError("Could not load your documents.");
  } finally {
    setLoading(false);
  }
};

  const fetchCategories = async () => {
  try {
    const token = localStorage.getItem("access_token");

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/categories`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch categories");
    }

    const data = await response.json();

    setAvailableCategories(data.categories || []);
  } catch (err) {
    console.error(err);
  }
};

  useEffect(() => {
    fetchDocuments();
    fetchCategories();
  }, []);

  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(documents.map((document) => document.category))
    );

    return ["All", ...uniqueCategories];
  }, [documents]);

  const filteredDocuments =
    selectedCategory === "All"
      ? documents
      : documents.filter(
          (document) =>
            document.category === selectedCategory
        );

  const downloadDocument = (documentId: string) => {
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}/download`,
      "_blank"
    );
  };

  const deleteDocument = async (documentId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Delete failed");
      }

      await fetchDocuments();
    } catch (err) {
      console.error(err);
      setError("Could not delete the document.");
    }
  };

  const moveDocument = async (documentId: string) => {
console.log("Document ID:", documentId);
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
    setSuccessMessage("Document moved successfully!");
    setError("");

    await fetchDocuments();
  } catch (err) {
    console.error(err);
    setError("Could not move the document.");
  }
};

    return (
     <main className="min-h-screen bg-slate-950 px-6 py-10 text-white lg:px-10">
      <div className="max-w-none">
      {/* Header */}

        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-4 inline-flex rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
              DOCUMENT LIBRARY
            </div>

            <h1 className="text-4xl font-bold tracking-tight">
              Your Documents
            </h1>

            <p className="mt-3 max-w-xl text-slate-400">
              Browse, manage, download, and organize everything
              stored in your IntelliDoc workspace.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-5 py-4">
            <p className="text-xs text-slate-500">
              Total Documents
            </p>

            <p className="mt-1 text-2xl font-semibold">
              {documents.length}
            </p>
          </div>
        </div>

        {/* Category filters */}

        <div className="mb-8 flex flex-wrap gap-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() =>
                setSelectedCategory(category)
              }
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                selectedCategory === category
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "border border-white/10 bg-slate-900/50 text-slate-400 hover:border-blue-500/30 hover:text-white"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Error */}

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
            {successMessage}
          </div>
        )}

        {/* Documents */}

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/50 py-20 text-center">
            <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-400" />

            <p className="text-slate-400">
              Loading your document library...
            </p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-slate-900/30 py-24 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-3xl text-blue-300">
              ▤
            </div>

            <h2 className="mt-6 text-xl font-semibold">
              {selectedCategory === "All"
                ? "No documents yet"
                : `No ${selectedCategory} documents found`}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm text-slate-500">
              Upload a document and IntelliDoc AI will
              automatically extract, understand, classify, and
              organize it.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredDocuments.map((document) => (
              <div
                key={document.document_id}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-950/30"
              >
                {/* Background glow */}

                <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-blue-500/[0.04] blur-3xl transition group-hover:bg-blue-500/[0.08]" />

                <div className="relative">
                  {/* Icon + status */}

                  <div className="mb-6 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-xl text-blue-300">
                      ▤
                    </div>

                    <span className="rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1 text-xs text-emerald-300">
                      Organized
                    </span>
                  </div>

                  {/* Filename */}

                  <h2
                    className="truncate text-lg font-semibold"
                    title={document.filename}
                  >
                    {document.filename}
                  </h2>

                  {/* Tags */}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                      {document.category}
                    </span>

                    <span className="rounded-full bg-white/[0.05] px-3 py-1 text-xs text-slate-400">
                      {document.document_type
                        .replace(/_/g, " ")
                        .replace(
                          /\b\w/g,
                          (letter) =>
                            letter.toUpperCase()
                        )}
                    </span>
                  </div>

{movingDocumentId === document.document_id && (
  <div className="mt-5 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4">
    <p className="mb-2 text-sm font-medium text-violet-200">
      Move to category
    </p>

    <select
      value={newCategory}
      onChange={(event) => setNewCategory(event.target.value)}
      className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white outline-none"
    >
      <option value="">Select category</option>

      {availableCategories.map((category) => (
        <option key={category} value={category}>
          {category}
        </option>
      ))}
    </select>

    <div className="mt-3 flex gap-2">
      <button
  type="button"
  onClick={() => {
console.log("Document ID:", document.document_id);
moveDocument(document.document_id);
  }}
  className="flex-1 rounded-xl bg-violet-600 py-2 text-sm font-medium hover:bg-violet-500"
>
  Confirm Move
</button>

      <button
        type="button"
        onClick={() => {
          setMovingDocumentId(null);
          setNewCategory("");
        }}
        className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300"
      >
        Cancel
      </button>
    </div>
  </div>
)}


                  {/* Actions */}

              <div className="mt-7 flex gap-2 border-t border-white/5 pt-5">
  <button
    onClick={() => downloadDocument(document.document_id)}
    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium transition hover:bg-blue-500"
  >
    Download
  </button>

  <button
    type="button"
    onClick={() => {
      setMovingDocumentId(document.document_id);
      setNewCategory(document.category);
    }}
    className="rounded-xl border border-violet-500/20 bg-violet-500/10 px-4 text-sm text-violet-300 transition hover:bg-violet-500/20"
  >
    Move
  </button>

  <button
    onClick={() => deleteDocument(document.document_id)}
    className="rounded-xl border border-red-500/15 bg-red-500/[0.04] px-4 text-sm text-red-300 transition hover:bg-red-500/10"
  >
    Delete
  </button>
</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

