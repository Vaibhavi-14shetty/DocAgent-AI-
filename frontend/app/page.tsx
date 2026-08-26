"use client";

import { useState } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setMessage("");
    setError("");
  };

  const uploadDocument = async () => {
    if (!file) {
      setError("Please select a document first.");
      return;
    }

    setUploading(true);
    setMessage("");
    setError("");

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

          {/* Error */}
          {error && (
            <div className="mt-5 rounded-xl border border-red-800 bg-red-950/40 p-4 text-red-400">
              {error}
            </div>
          )}

        </div>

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