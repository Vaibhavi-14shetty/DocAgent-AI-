"use client";

import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [uploadResult, setUploadResult] = useState<{
    category: string;
    document_type: string;
    extraction_method: string;
  } | null>(null);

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
  "X-Test-Header": "hello",
},
    body: formData,
  }
);

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const data = await response.json();

      setMessage(`✓ ${data.filename} uploaded successfully.`);

      if (data.classification) {
  setUploadResult({
    category: data.classification.category,
    document_type: data.classification.document_type,
    extraction_method: data.extraction_method,
  });
} else {
  setError(
    data.message || "Document uploaded, but it could not be processed."
  );
}

      setFile(null);
    } catch (err) {
      console.error(err);
      setError("Could not upload the document.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-8 py-12">
      {/* Header */}
      <div className="mb-10">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/5 px-3 py-1.5 text-sm text-blue-300">
          <span>↑</span>
          Add to workspace
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-white">
          Upload a document
        </h1>

        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-400">
          Add a document to your IntelliDoc workspace. Our AI will extract,
          understand, classify, and organize it automatically.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        {/* Upload Section */}
        <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-8 backdrop-blur-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-white">
              Select your document
            </h2>

            <p className="mt-2 text-slate-400">
              Upload a PDF or image and let IntelliDoc AI process it.
            </p>
          </div>

          {/* File Upload Area */}
          <label
            htmlFor="document-upload"
            className="block cursor-pointer"
          >
            <div className="group relative overflow-hidden rounded-3xl border border-dashed border-slate-700 bg-slate-950/60 p-12 text-center transition duration-300 hover:border-blue-400/60 hover:bg-blue-500/[0.03]">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.02] to-violet-500/[0.02]" />

              <div className="relative">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-blue-500/10 bg-blue-500/10 text-4xl text-blue-300 transition duration-300 group-hover:scale-105">
                  ↑
                </div>

                <h3 className="text-xl font-semibold text-white">
                  {file
                    ? file.name
                    : "Choose a document to upload"}
                </h3>

                <p className="mt-3 text-sm text-slate-500">
                  Click here to browse your files
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <span className="rounded-full border border-white/5 bg-white/[0.03] px-3 py-1 text-xs text-slate-400">
                    PDF
                  </span>

                  <span className="rounded-full border border-white/5 bg-white/[0.03] px-3 py-1 text-xs text-slate-400">
                    JPG
                  </span>

                  <span className="rounded-full border border-white/5 bg-white/[0.03] px-3 py-1 text-xs text-slate-400">
                    PNG
                  </span>
                </div>

                {file && (
                  <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-2 text-sm text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Ready for AI processing
                  </div>
                )}
              </div>
            </div>
          </label>

          <input
            id="document-upload"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Upload Button */}
          <button
            onClick={uploadDocument}
            disabled={!file || uploading}
            className="mt-6 w-full rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition duration-300 hover:scale-[1.01] hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 disabled:shadow-none"
          >
            {uploading
              ? "AI is processing your document..."
              : "Upload & Process Document"}
          </button>

          {/* Success Message */}
          {message && (
            <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4 text-sm text-emerald-300">
              {message}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/[0.05] p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* AI Processing Result */}
          {uploadResult && (
            <div className="mt-6 overflow-hidden rounded-3xl border border-blue-500/20 bg-blue-500/[0.03]">
              <div className="flex items-center justify-between border-b border-blue-500/10 px-6 py-5">
                <div>
                  <p className="text-sm font-medium text-blue-300">
                    IntelliDoc AI
                  </p>

                  <h3 className="mt-1 text-lg font-semibold text-white">
                    Processing complete
                  </h3>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                  ✓
                </div>
              </div>

              <div className="grid gap-3 p-5 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/5 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">
                    Category
                  </p>

                  <p className="mt-2 font-medium text-white">
                    {uploadResult.category}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/5 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">
                    Document Type
                  </p>

                  <p className="mt-2 font-medium text-white">
                    {uploadResult.document_type
                      .replace(/_/g, " ")
                      .replace(
                        /\b\w/g,
                        (letter) => letter.toUpperCase()
                      )}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/5 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">
                    Extraction Method
                  </p>

                  <p className="mt-2 font-medium text-white">
                    {uploadResult.extraction_method}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Intelligence Panel */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 p-8">
          <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-violet-500/10 blur-[100px]" />

          <div className="relative">
            <div className="mb-8">
              <div className="mb-4 inline-flex rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300">
                AI PROCESSING PIPELINE
              </div>

              <h2 className="text-2xl font-semibold text-white">
                What happens after upload?
              </h2>

              <p className="mt-3 leading-relaxed text-slate-400">
                Your document goes through IntelliDoc&apos;s intelligence
                pipeline automatically.
              </p>
            </div>

            <div className="space-y-5">
              {[
                {
                  number: "01",
                  title: "Extract",
                  description:
                    "Text is extracted directly or through OCR.",
                },
                {
                  number: "02",
                  title: "Understand",
                  description:
                    "AI identifies the category and document type.",
                },
                {
                  number: "03",
                  title: "Organize",
                  description:
                    "The document is stored in the appropriate workspace.",
                },
                {
                  number: "04",
                  title: "Retrieve",
                  description:
                    "Your document becomes searchable by meaning.",
                },
              ].map((step) => (
                <div
                  key={step.number}
                  className="flex gap-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/10 bg-blue-500/10 text-sm font-semibold text-blue-300">
                    {step.number}
                  </div>

                  <div>
                    <h3 className="font-medium text-white">
                      {step.title}
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 rounded-2xl border border-white/5 bg-slate-950/40 p-5">
              <div className="flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />

                <p className="text-sm font-medium text-slate-300">
                  IntelliDoc AI is ready
                </p>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Upload your document and let the intelligence pipeline take
                care of the rest.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}