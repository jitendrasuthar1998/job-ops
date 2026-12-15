"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import { useJobOSStore } from "@/store/useJobOSStore";
import { KnowledgeDoc, KnowledgeDocType } from "@/types/job-os";

const DOC_TYPES: Array<{ value: KnowledgeDocType; label: string }> = [
  { value: "car_statement", label: "CAR Statement" },
  { value: "project_notes", label: "Project Deep-Dive" },
  { value: "achievement", label: "Key Achievement" },
  { value: "other", label: "Other Doc" },
];

function KnowledgeDocModal({
  initialDoc,
  onClose,
  onUploaded,
}: {
  initialDoc?: KnowledgeDoc | null;
  onClose: () => void;
  onUploaded: () => Promise<void>;
}) {
  const updateKnowledgeDoc = useJobOSStore((s) => s.updateKnowledgeDoc);

  const [title, setTitle] = useState(initialDoc?.title ?? "");
  const [docType, setDocType] = useState<KnowledgeDocType>(
    initialDoc?.docType ?? "car_statement"
  );
  const [company, setCompany] = useState(initialDoc?.company ?? "");
  const [tagsText, setTagsText] = useState(
    initialDoc?.tags.join(", ") ?? ""
  );
  const [content, setContent] = useState(initialDoc?.content ?? "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!title.trim()) {
      setTitle(file.name.replace(/\.(pdf|txt|md)$/i, ""));
    }

    if (file.name.toLowerCase().endsWith(".pdf")) {
      setSelectedFile(file);
    } else {
      setSelectedFile(null);
      const reader = new FileReader();
      reader.onload = () => {
        setContent(String(reader.result ?? ""));
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Document title is required.");
      return;
    }

    if (!initialDoc && !selectedFile && content.trim().length < 10) {
      setError("Please upload a file or paste document content.");
      return;
    }

    setSaving(true);
    try {
      if (initialDoc) {
        await updateKnowledgeDoc(initialDoc.id, {
          title: title.trim(),
          docType,
          company: company.trim(),
          tags: tagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          content: content.trim(),
        });
      } else if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("title", title.trim());
        formData.append("docType", docType);
        formData.append("company", company.trim());
        formData.append("tags", tagsText);

        const res = await fetch("/api/knowledge", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error || "Failed to parse and embed PDF.");
          setSaving(false);
          return;
        }
        await onUploaded();
      } else {
        const res = await fetch("/api/knowledge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            docType,
            company: company.trim(),
            tags: tagsText
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
            content: content.trim(),
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error || "Failed to save and embed document.");
          setSaving(false);
          return;
        }
        await onUploaded();
      }
      onClose();
    } catch {
      setError("Network error while saving document.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              {initialDoc
                ? "Edit & Re-Embed Document"
                : "Upload Document to Vector Knowledge Base"}
            </h2>
            <p className="text-[11px] text-slate-400">
              Automatically parses, chunks, and stores vector embeddings for AI
              Email &amp; Resume Tailoring.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 overflow-y-auto flex-1"
        >
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {!initialDoc && (
            <div>
              <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700 hover:border-indigo-500/60 bg-slate-950/70 p-4 cursor-pointer transition-colors">
                <Upload className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-medium text-slate-200">
                  {selectedFile
                    ? `Selected: ${selectedFile.name} (${Math.round(
                      selectedFile.size / 1024
                    )} KB)`
                    : "Click to upload a PDF, TXT, or MD file (or paste text below)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Document Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CAR Statements 2025"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Document Type
              </label>
              <select
                value={docType}
                onChange={(e) =>
                  setDocType(e.target.value as KnowledgeDocType)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Company / Role Context (optional)
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Dreamcast (Frontend Developer)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Skill / Keyword Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Next.js, TypeScript, Performance"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {!selectedFile && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Document Content {initialDoc ? "*" : "(if not uploading a PDF)"}
              </label>
              <textarea
                rows={9}
                required={Boolean(initialDoc)}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste your CAR statements, project notes, or achievements here..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {saving
                ? "Parsing & Embedding..."
                : initialDoc
                  ? "Save & Re-Embed"
                  : "Upload & Index"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function KnowledgeBasePage() {
  const knowledgeDocs = useJobOSStore((s) => s.knowledgeDocs);
  const knowledgeDocOrder = useJobOSStore((s) => s.knowledgeDocOrder);
  const bootstrap = useJobOSStore((s) => s.bootstrap);
  const deleteKnowledgeDoc = useJobOSStore((s) => s.deleteKnowledgeDoc);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<KnowledgeDocType | "all">("all");
  const [showUpload, setShowUpload] = useState(false);
  const [editingDoc, setEditingDoc] = useState<KnowledgeDoc | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return knowledgeDocOrder
      .map((id) => knowledgeDocs[id])
      .filter((doc): doc is KnowledgeDoc => {
        if (!doc) return false;
        if (typeFilter !== "all" && doc.docType !== typeFilter) return false;
        if (!q) return true;
        return (
          doc.title.toLowerCase().includes(q) ||
          doc.company.toLowerCase().includes(q) ||
          doc.content.toLowerCase().includes(q) ||
          doc.tags.some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [knowledgeDocOrder, knowledgeDocs, search, typeFilter]);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Career Knowledge Base (Vector Vault)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload your CAR statements or project docs (PDF / TXT / MD). They
            are parsed, chunked, and vector-embedded so AI Email Writer &amp;
            Resume Tailor retrieve exact facts without inventing anything.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, company, skills, content..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as KnowledgeDocType | "all")
          }
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All Document Types</option>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* Docs Grid */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center space-y-2">
          <BookOpen className="h-8 w-8 text-indigo-400/70 mx-auto" />
          <p className="text-sm font-medium text-slate-200">
            No Knowledge Base documents yet
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Click &ldquo;Upload Document&rdquo; to upload your CAR PDF or paste
            notes. Every document is chunked &amp; vector-embedded in
            PostgreSQL.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => {
            const typeLabel =
              DOC_TYPES.find((t) => t.value === doc.docType)?.label ??
              doc.docType;
            return (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 mb-1">
                        {typeLabel}
                      </span>
                      <h3 className="text-base font-semibold text-white truncate">
                        {doc.title}
                      </h3>
                      {doc.company && (
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <Building2 className="h-3.5 w-3.5 text-slate-500" />
                          {doc.company}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingDoc(doc)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                        title="Edit doc"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteKnowledgeDoc(doc.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                        title="Delete doc"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap line-clamp-5 bg-slate-950/60 rounded-lg p-3 border border-slate-800/80">
                    {doc.content}
                  </p>

                  {doc.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {doc.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300"
                        >
                          <Tag className="h-2.5 w-2.5 text-indigo-400" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
                  Indexed &amp; Updated {formatShortDate(doc.updatedAt)}
                </p>
              </div>
            );
          })}
        </div>
      )}

        { showUpload && (
          <KnowledgeDocModal
              onClose = {() => setShowUpload(false)}
      onUploaded={async () => {
        await bootstrap();
      }}
        />
      )}

      {editingDoc && (
        <KnowledgeDocModal
          initialDoc={editingDoc}
          onClose={() => setEditingDoc(null)}
            onUploaded = { async() => {
        await bootstrap();
          }}
        />
      )}
    </div>
  );
}
