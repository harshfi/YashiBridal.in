"use client";

import React, { useState } from "react";
import { Upload, Trash2, Copy, Check } from "lucide-react";
import { buildCloudinaryUrl, isVideoMedia } from "@repo/utils";

interface MediaRow {
  id: string;
  cloudinaryPublicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  fileSizeBytes: number;
  altText: string;
  product: { id: string; name: string } | null;
}

export function MediaLibraryManager({
  initialItems,
  cloudinaryConfigured,
}: {
  initialItems: MediaRow[];
  cloudinaryConfigured: boolean;
}) {
  const [items, setItems] = useState<MediaRow[]>(initialItems);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const reload = async () => {
    const res = await fetch("/api/media");
    if (res.ok) {
      const json = (await res.json()) as { items: MediaRow[] };
      setItems(json.items);
    }
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setMessage("");

    try {
      const sigRes = await fetch("/api/upload-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "yashibridal/products" }),
      });

      if (!sigRes.ok) {
        const err = (await sigRes.json()) as { error?: { message?: string } };
        setMessage(err.error?.message || "Cloudinary upload not configured.");
        return;
      }

      const sig = (await sigRes.json()) as {
        cloudName: string;
        apiKey: string;
        timestamp: number;
        folder: string;
        signature: string;
      };

      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("api_key", sig.apiKey);
        fd.append("timestamp", String(sig.timestamp));
        fd.append("signature", sig.signature);
        fd.append("folder", sig.folder);

        const upRes = await fetch(
          `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`,
          { method: "POST", body: fd }
        );
        if (!upRes.ok) continue;
        const data = (await upRes.json()) as {
          public_id: string;
          secure_url: string;
          width: number;
          height: number;
          format: string;
          bytes: number;
        };

        await fetch("/api/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cloudinaryPublicId: data.public_id,
            secureUrl: data.secure_url,
            width: data.width,
            height: data.height,
            format: data.format,
            fileSizeBytes: data.bytes,
            altText: file.name,
          }),
        });
      }

      await reload();
      setMessage("Uploaded asset(s) successfully.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this media asset from database and Cloudinary?")) return;
    const res = await fetch(`/api/media/${id}`, { method: "DELETE" });
    if (res.ok) await reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Media Library</h1>
          <p className="text-sm text-slate-500">
            Signed direct Cloudinary uploads using standardized responsive widths (400 / 800 / 1200).
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2C1810] text-white text-sm font-medium cursor-pointer">
          <Upload className="w-4 h-4" />
          {uploading ? "Uploading..." : "Upload Media"}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
            onChange={(e) => handleUploadFiles(e.target.files)}
            className="hidden"
          />
        </label>
      </div>

      {!cloudinaryConfigured ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl p-4">
          Cloudinary credentials (<code>CLOUDINARY_CLOUD_NAME</code>,{" "}
          <code>CLOUDINARY_API_KEY</code>, <code>CLOUDINARY_API_SECRET</code>) are not configured
          in environment variables. Existing seeded assets remain visible below.
        </div>
      ) : null}

      {message ? (
        <div className="bg-slate-900 text-white text-xs px-4 py-2.5 rounded-lg">{message}</div>
      ) : null}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/5] bg-slate-100">
              {isVideoMedia(item.secureUrl, item.format) ? (
                <video
                  src={item.secureUrl}
                  poster={buildCloudinaryUrl(item.secureUrl, 400)}
                  controls
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={buildCloudinaryUrl(item.secureUrl, 400)}
                  alt={item.altText}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-3 space-y-2 text-xs">
              <p className="font-medium text-slate-900 truncate">{item.altText || item.cloudinaryPublicId}</p>
              <p className="text-slate-500">
                {item.width}×{item.height} · {item.format.toUpperCase()}
              </p>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(item.secureUrl);
                    setCopiedId(item.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> URL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label="Delete image"
                  className="text-red-600 hover:text-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
