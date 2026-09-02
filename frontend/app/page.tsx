"use client";

import { useEffect, useState } from "react";

type DocumentItem = {
  document_id: string;
  filename: string;
  category: string;
  document_type: string;
  organized_path: string;
};

export default function Home() {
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
  const filteredDocuments =
  selectedCategory === "All"
    ? documents
    : documents.filter(
        (document) => document.category === selectedCategory
      );
  const [uploadResult, setUploadResult] = useState<{
  category: string;
  document_type: string;
  extraction_method: string;
} | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setMessage("");
    setError("");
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
}, []);

  const searchForDocuments = async () => {
  if (!searchQuery.trim()) {
    setSearchResults([]);
    return;
  }

  try {
    setSearching(true);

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

    setUploading(true);
    setMessage("");
    setError("");
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "http://127.0.0.1:8000/documents/upload",
        {
          method: "POST",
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

fetchDocuments();
    } catch (err) {
      console.error(err);
      setError("Could not upload the document.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 py-12">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 mb-5">
            <span className="text-3xl">📄</span>
          </div>

          <h1 className="text-5xl font-bold tracking-tight">
            DocAgent AI
          </h1>

          <p className="mt-4 text-lg text-slate-400">
            Intelligent Document Collection & Processing Agent
          </p>
        </div>

        {/* Upload Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl">

          <h2 className="text-2xl font-semibold mb-2">
            Upload your document
          </h2>

          <p className="text-slate-400 mb-6">
            Upload a document and DocAgent will analyze and organize it.
          </p>

          {/* File input */}
          <label
            htmlFor="document-upload"
            className="block cursor-pointer"
          >
            <div className="border-2 border-dashed border-slate-700 hover:border-blue-500 rounded-2xl p-12 text-center transition">

              <div className="text-4xl mb-4">
                📁
              </div>

              <p className="text-lg font-medium">
                Click to select a document
              </p>

              <p className="text-sm text-slate-500 mt-2">
                PDF, JPG or PNG
              </p>

              {file && (
                <div className="mt-6 text-blue-400 font-medium">
                  Selected: {file.name}
                </div>
              )}

            </div>
          </label>

          <input
            id="document-upload"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Upload button */}
          <button
            onClick={uploadDocument}
            disabled={!file || uploading}
            className="w-full mt-6 py-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:text-slate-500 font-semibold transition"
          >
            {uploading ? "Uploading..." : "Upload Document"}
          </button>

          {/* Success */}
          {message && (
            <div className="mt-5 rounded-xl border border-green-800 bg-green-950/40 p-4 text-green-400">
              {message}
            </div>
          )}

          {/* Upload Processing Details */}
{uploadResult && (
  <div className="mt-4 rounded-xl border border-blue-800 bg-blue-950/30 p-5">
    <h3 className="font-semibold text-blue-300 mb-3">
      AI Processing Result
    </h3>

    <div className="grid md:grid-cols-3 gap-3 text-sm">
      <div className="bg-slate-950 rounded-lg p-3">
        <p className="text-slate-500">Category</p>
        <p className="text-white font-medium mt-1">
          {uploadResult.category}
        </p>
      </div>

      <div className="bg-slate-950 rounded-lg p-3">
        <p className="text-slate-500">Document Type</p>
        <p className="text-white font-medium mt-1">
          {uploadResult.document_type}
        </p>
      </div>

      <div className="bg-slate-950 rounded-lg p-3">
        <p className="text-slate-500">Extraction Method</p>
        <p className="text-white font-medium mt-1">
          {uploadResult.extraction_method}
        </p>
      </div>
    </div>
  </div>
)}

          {/* Error */}
          {error && (
            <div className="mt-5 rounded-xl border border-red-800 bg-red-950/40 p-4 text-red-400">
              {error}
            </div>
          )}

        </div>

        </div>


        {/* Search Documents */}
<div className="mt-8 bg-slate-900 border border-slate-800 rounded-3xl p-8">
  <h2 className="text-2xl font-semibold">
    Search Documents
  </h2>

  <p className="text-slate-400 mt-1 mb-6">
    Search your documents using natural language.
  </p>

  <div className="flex gap-3">
    <input
      type="text"
      value={searchQuery}
      onChange={(event) => setSearchQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          searchForDocuments();
        }
      }}
      placeholder="Example: Find my Aadhaar card"
      className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-blue-500"
    />

    <button
      onClick={searchForDocuments}
      disabled={searching}
      className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 font-medium transition"
    >
      {searching ? "Searching..." : "Search"}
    </button>
  </div>

  {/* Search Results */}
  {searchQuery && (
    <div className="mt-6">
      <h3 className="font-semibold mb-3">
        Search Results
      </h3>

      {searching ? (
        <p className="text-slate-400">
          Searching...
        </p>
      ) : searchResults.length === 0 ? (
        <div className="text-center py-8 bg-slate-950 border border-slate-800 rounded-2xl">
  <div className="text-3xl mb-3">🔍</div>

  <h3 className="font-semibold">
    No matching documents found
  </h3>

  <p className="text-sm text-slate-500 mt-2">
    Try using a different search query.
  </p>
</div>
      ) : (
        <div className="space-y-3">
          {searchResults.map((document) => (
            <div
              key={document.document_id}
              className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-2xl p-5"
            >
              <div>
                <h4 className="font-medium">
                  {document.filename}
                </h4>

                <div className="flex gap-2 mt-2">
                  <span className="text-xs px-3 py-1 rounded-full bg-blue-500/10 text-blue-400">
                    {document.category}
                  </span>

                  <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-400">
                    {document.document_type
  .replace(/_/g, " ")
  .replace(/\b\w/g, (letter) => letter.toUpperCase())}
                  </span>
                </div>
              </div>

              <button
                onClick={() => downloadDocument(document.document_id)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-medium transition"
              >
                Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )}
</div>

{/* Document Library */}
        <div className="mt-8 bg-slate-900 border border-slate-800 rounded-3xl p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              {/* Category Filters */}
<div className="flex flex-wrap gap-2 mb-6">
  {["All", "Identity", "Employment", "Financial"].map((category) => (
    <button
      key={category}
      onClick={() => setSelectedCategory(category)}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
        selectedCategory === category
          ? "bg-blue-600 text-white"
          : "bg-slate-800 text-slate-400 hover:bg-slate-700"
      }`}
    >
      {category}
    </button>
  ))}
</div>
              <h2 className="text-2xl font-semibold">
                My Documents
              </h2>

              <p className="text-slate-400 mt-1">
                View and manage your organized documents.
              </p>
            </div>

            <div className="text-sm text-slate-500">
              {selectedCategory === "All"
  ? `${documents.length} ${
      documents.length === 1 ? "document" : "documents"
    }`
  : `${filteredDocuments.length} ${
      filteredDocuments.length === 1 ? "document" : "documents"
    }`}
            </div>
          </div>

          {loadingDocuments ? (
            <div className="text-slate-400">
              Loading documents...
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="text-center py-12 bg-slate-950 border border-slate-800 rounded-2xl">
  <div className="text-4xl mb-4">📂</div>

  <h3 className="text-lg font-semibold">
    {selectedCategory === "All"
      ? "No documents uploaded yet"
      : `No ${selectedCategory} documents found`}
  </h3>

  <p className="text-slate-500 mt-2">
    {selectedCategory === "All"
      ? "Upload your first document to start organizing your files."
      : "Try selecting another category or upload a new document."}
  </p>
</div>
          ) : (
            <div className="space-y-3">
              {filteredDocuments.map((document) => (
                <div
                  key={document.document_id}
                  className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-2xl p-5"
                >
                  <div>
                    <h3 className="font-medium">
                      {document.filename}
                    </h3>

                    <div className="flex gap-2 mt-2">
                      <span className="text-xs px-3 py-1 rounded-full bg-blue-500/10 text-blue-400">
                        {document.category}
                      </span>

                      <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-400">
                        {document.document_type}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
  <span className="text-sm text-slate-500">
    Organized
  </span>

  <button
    onClick={() => downloadDocument(document.document_id)}
    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-medium transition"
  >
    Download
  </button>

  <button
    onClick={() => deleteDocument(document.document_id)}
    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-medium transition"
  >
    Delete
  </button>
</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Future capabilities */}
        <div className="grid md:grid-cols-3 gap-4 mt-8">



        {/* Future capabilities */}
        <div className="grid md:grid-cols-3 gap-4 mt-8">

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-2xl mb-3">🔍</div>
            <h3 className="font-semibold">Analyze</h3>
            <p className="text-sm text-slate-500 mt-1">
              Understand document content
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-2xl mb-3">🏷️</div>
            <h3 className="font-semibold">Classify</h3>
            <p className="text-sm text-slate-500 mt-1">
              Identify document types
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="text-2xl mb-3">🤖</div>
            <h3 className="font-semibold">Automate</h3>
            <p className="text-sm text-slate-500 mt-1">
              Let the AI agent organize them
            </p>
          </div>

        </div>

      </div>
    </main>
  );
}