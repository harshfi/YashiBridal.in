"use client";

import React, { useState } from "react";
import { Plus, Archive } from "lucide-react";
import { slugify } from "@repo/utils";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  _count: { products: number };
}

export function CategoriesManager({ initialItems }: { initialItems: CategoryRow[] }) {
  const [items, setItems] = useState<CategoryRow[]>(initialItems);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const reload = async () => {
    const res = await fetch("/api/categories");
    if (res.ok) {
      const json = (await res.json()) as { items: CategoryRow[] };
      setItems(json.items);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || slugify(name),
        description,
        displayOrder: items.length + 1,
      }),
    });
    if (!res.ok) {
      const json = (await res.json()) as { error?: { message?: string } };
      setError(json.error?.message || "Failed to create category");
      return;
    }
    setName("");
    setSlug("");
    setDescription("");
    await reload();
  };

  const handleArchive = async (cat: CategoryRow) => {
    setError("");
    if (!window.confirm(`Archive category "${cat.name}"?`)) return;
    const res = await fetch(`/api/categories/${cat.id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = (await res.json()) as { error?: { message?: string } };
      setError(json.error?.message || "Cannot archive category");
      return;
    }
    await reload();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Categories</h1>
        <p className="text-sm text-slate-500">
          Organize catalogue navigation. Active products prevent accidental category archival.
        </p>
      </div>

      {error ? (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 rounded-lg">
          {error}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Category Name *</label>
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
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#2C1810] text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((cat) => (
              <tr key={cat.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{cat.name}</td>
                <td className="px-4 py-3 text-slate-500">/{cat.slug}</td>
                <td className="px-4 py-3">{cat._count.products}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleArchive(cat)}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                  >
                    <Archive className="w-3.5 h-3.5" /> Archive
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
