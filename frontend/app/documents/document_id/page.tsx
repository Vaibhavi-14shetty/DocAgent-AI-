"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type DocumentItem = {
  document_id: string;
  filename: string;
  category: string;
  document_type: string;
  organized_path: string;
  text?: string;
};

export default function DocumentDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const documentId = params.documentId as string;

  const [document, setDocument] = useState<DocumentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDocument = async () => {
      try {
        setLoading(true);

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch document");
        }

        const data = await response.json();

        setDocument(data.document);
      } catch (err) {
        console.error(err);
        setError("Could not load this document.");
      } finally {
        setLoading(false);
      }
    };

    if (documentId) {
      fetchDocument();
    }
  }, [documentId]);

  const downloadDocument = () => {
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}/download`,
      "_blank"
    );
  };

  const deleteDocument = async () => {
    if (!document) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.filename}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeleting(true);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/documents/${documentId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete document");
      }

      router.push("/documents");
    } catch (err) {
      console.error(err);
      setError("Could not delete this document.");
      setDeleting(false);
    }
  };

  const formatDocumentType = (type: string) => {
    return type
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-10 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-10 text-center text-slate-400">
            Loading document details...
          </div>
        </div>
      </main>
    );
  }

  if (error || !document) {
    return (
      <main className="min-h-screen bg-slate-950 p-10 text-white">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/documents"
            className="text-sm text-blue-400 transition hover:text-blue-300"
          >
            ← Back to Documents
          </Link>

          <div className="mt-8 rounded-3xl border border-red-500/20 bg-red-500/[0.05] p-10 text-center">
            <h1 className="text-2xl font-semibold">
              Document not available
            </h1>

            <p className="mt-3 text-slate-400">
              {error || "This document could not be found."}
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 p-10 text-white">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-violet-600/10 blur-[140px]" />
      </div>

      <div className="mx-auto max-w-5xl">
        {/* Back button */}
        <Link
          href="/documents"
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          ← Back to Documents
        </Link>

        {/* Header */}
        <section className="mt-8 rounded-3xl border border-white/10 bg-slate-900/70 p-8 backdrop-blur-xl">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
            <div className="flex gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-3xl text-blue-300">
                ▤
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  DOCUMENT DETAILS
                </p>

                <h1 className="mt-2 break-all text-3xl font-bold">
                  {document.filename}
                </h1>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-blue-500/10 px-3 py-1.5 text-sm text-blue-300">
                    {document.category}
                  </span>

                  <span className="rounded-full bg-white/[0.05] px-3 py-1.5 text-sm text-slate-400">
                    {formatDocumentType(document.document_type)}
                  </span>

                  <span className="rounded-full border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-1.5 text-sm text-emerald-300">
                    Organized
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={downloadDocument}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
              >
                Download
              </button>

              <button
                onClick={deleteDocument}
                disabled={deleting}
                className="rounded-xl border border-red-500/20 bg-red-500/[0.05] px-5 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </section>

        {/* Information Grid */}
        <section className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Category
            </p>

            <p className="mt-3 text-xl font-semibold">
              {document.category}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              AI automatically organized this document into this category.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Document Type
            </p>

            <p className="mt-3 text-xl font-semibold">
              {formatDocumentType(document.document_type)}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Identified based on the document content.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Intelligence Status
            </p>

            <p className="mt-3 text-xl font-semibold text-emerald-300">
              Indexed & Ready
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Available for semantic document search.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Storage Status
            </p>

            <p className="mt-3 text-xl font-semibold text-blue-300">
              Organized
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Stored automatically in the document workspace.
            </p>
          </div>
        </section>

        {/* AI Insight */}
        <section className="mt-6 rounded-3xl border border-blue-500/15 bg-gradient-to-r from-blue-950/40 via-slate-900 to-violet-950/30 p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-xl text-blue-300">
              ✦
            </div>

            <div>
              <p className="text-sm font-medium text-blue-300">
                IntelliDoc Intelligence
              </p>

              <h2 className="mt-2 text-2xl font-semibold">
                This document is ready to retrieve.
              </h2>

              <p className="mt-3 max-w-2xl leading-relaxed text-slate-400">
                IntelliDoc has processed, classified, organized, and indexed
                this document. You can now find it using natural language
                search from anywhere in your workspace.
              </p>

              <button
  type="button"
  onClick={() => window.history.back()}
  className="mt-6 inline-flex rounded-xl border border-blue-500/20 bg-blue-500/10 px-5 py-3 text-sm font-medium text-blue-300 transition hover:bg-blue-500/20"
>
  Back to workspace →
</button>
            </div>
          </div>
        </section>

        {/* Storage information */}
        <section className="mt-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6">
          <p className="text-xs uppercase tracking-wider text-slate-500">
            Organized Location
          </p>

          <p className="mt-3 break-all rounded-xl border border-white/5 bg-slate-950/60 p-4 font-mono text-sm text-slate-400">
            {document.organized_path}
          </p>
        </section>
      </div>
    </main>
  );
}