"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { slugify } from "@repo/utils";

interface CollectionRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  isFeatured: boolean;
  isActive: boolean;
  _count: { products: number };
}

export function CollectionsManager({ initialItems }: { initialItems: CollectionRow[] }) {
  const [items, setItems] = useState<CollectionRow[]>(initialItems);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(true);

  const reload = async () => {
    const res = await fetch("/api/collections");
    if (res.ok) {
      const json = (await res.json()) as { items: CollectionRow[] };
      setItems(json.items);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || slugify(name),
        description,
        isFeatured,
        displayOrder: items.length + 1,
      }),
    });
    if (res.ok) {
      setName("");
      setSlug("");
      setDescription("");
      await reload();
    }
  };

  const toggleFeatured = async (col: CollectionRow) => {
    await fetch(`/api/collections/${col.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFeatured: !col.isFeatured }),
    });
    await reload();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Collections</h1>
        <p className="text-sm text-slate-500">
          Curate seasonal capsules and toggle featured collections on the storefront homepage.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Collection Name *</label>
          <input
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSlug(slugify(e.target.value));
            }}
            className="w-full px-3 py-2 text-sm border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Slug *</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="w-full px-3 py-2 text-sm border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border rounded-lg"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="rounded border-slate-300"
            />
            Featured
          </label>
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#2C1810] text-white text-sm font-medium rounded-lg"
          >
            <Plus className="w-4 h-4" /> Create Collection
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Featured</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((col) => (
              <tr key={col.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{col.name}</td>
                <td className="px-4 py-3 text-slate-500">/{col.slug}</td>
                <td className="px-4 py-3">{col._count.products}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(col)}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      col.isFeatured
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {col.isFeatured ? "Featured" : "Standard"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
