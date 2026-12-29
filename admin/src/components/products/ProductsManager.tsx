"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import { Plus, Pencil, Archive, Check, X, Upload, Star } from "lucide-react";
import { buildCloudinaryUrl, formatINR, rupeesToPaise, paiseToRupees, slugify } from "@repo/utils";

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  basePricePaise: number;
  originalPricePaise: number | null;
  categoryId: string;
  category: { id: string; name: string };
  isActive: boolean;
  isFeatured: boolean;
  images: Array<{
    id: string;
    cloudinaryPublicId: string;
    secureUrl: string;
    width: number;
    height: number;
    format: string;
    fileSizeBytes: number;
    altText: string;
    displayOrder: number;
    isPrimary: boolean;
  }>;
  _count: { variants: number };
}

interface CategoryOption {
  id: string;
  name: string;
}

interface CollectionOption {
  id: string;
  name: string;
}

interface VariantDraft {
  name: string;
  sku: string;
  color: string;
  size: string;
  priceOverrideRupees: string;
}

interface ImageDraft {
  cloudinaryPublicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  fileSizeBytes: number;
  altText: string;
  displayOrder: number;
  isPrimary: boolean;
}

const columnHelper = createColumnHelper<ProductRow>();

export function ProductsManager({
  initialProducts,
  total,
  initialTotalPages = 1,
  categories,
  collections,
  storefrontUrl,
}: {
  initialProducts: ProductRow[];
  total: number;
  initialTotalPages?: number;
  categories: CategoryOption[];
  collections: CollectionOption[];
  storefrontUrl: string;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);
  const [totalCount, setTotalCount] = useState(total);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [basePriceRupees, setBasePriceRupees] = useState("");
  const [originalPriceRupees, setOriginalPriceRupees] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [colorAttr, setColorAttr] = useState("");
  const [fabricAttr, setFabricAttr] = useState("");
  const [modelUrl, setModelUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([
    { name: "Standard Couture Fit", sku: "", color: "", size: "Custom Bespoke", priceOverrideRupees: "" },
  ]);
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [manualImageUrl, setManualImageUrl] = useState("");

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const refreshList = async (
    q = search,
    st = statusFilter,
    catId = categoryFilter,
    targetPage = page
  ) => {
    const params = new URLSearchParams();
    if (q) params.set("search", q);
    if (st) params.set("status", st);
    if (catId) params.set("categoryId", catId);
    params.set("page", String(targetPage));
    params.set("pageSize", "20");
    const res = await fetch(`/api/products?${params.toString()}`);
    if (res.ok) {
      const json = (await res.json()) as {
        items: ProductRow[];
        total: number;
        page: number;
        totalPages: number;
      };
      setProducts(json.items);
      setTotalCount(json.total);
      setPage(json.page);
      setTotalPages(json.totalPages);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setShortDescription("");
    setFullDescription("");
    setBasePriceRupees("");
    setOriginalPriceRupees("");
    setCategoryId(categories[0]?.id ?? "");
    setSelectedCollections([]);
    setColorAttr("");
    setFabricAttr("");
    setModelUrl("");
    setIsActive(true);
    setIsFeatured(false);
    setSeoTitle("");
    setSeoDescription("");
    setVariants([
      { name: "Standard Couture Fit", sku: "", color: "", size: "Custom Bespoke", priceOverrideRupees: "" },
    ]);
    setImages([]);
    setModalOpen(true);
  };

  const openEdit = async (id: string) => {
    const res = await fetch(`/api/products/${id}`);
    if (!res.ok) return;
    const { item } = (await res.json()) as {
      item: ProductRow & {
        attributes: Record<string, string>;
        seoTitle?: string | null;
        seoDescription?: string | null;
        model3d?: { modelUrl: string } | null;
        collections: Array<{ collectionId: string }>;
        variants: Array<{
          name: string;
          sku: string | null;
          attributes: Record<string, string>;
          priceOverridePaise: number | null;
        }>;
      };
    };

    setEditingId(item.id);
    setName(item.name);
    setSlug(item.slug);
    setShortDescription(item.shortDescription);
    setFullDescription(item.fullDescription);
    setBasePriceRupees(String(paiseToRupees(item.basePricePaise)));
    setOriginalPriceRupees(
      item.originalPricePaise ? String(paiseToRupees(item.originalPricePaise)) : ""
    );
    setCategoryId(item.categoryId);
    setSelectedCollections(item.collections.map((c) => c.collectionId));
    setColorAttr(item.attributes?.Color ?? "");
    setFabricAttr(item.attributes?.Fabric ?? "");
    setModelUrl(item.model3d?.modelUrl ?? "");
    setIsActive(item.isActive);
    setIsFeatured(item.isFeatured);
    setSeoTitle(item.seoTitle ?? "");
    setSeoDescription(item.seoDescription ?? "");
    setVariants(
      item.variants.length > 0
        ? item.variants.map((v) => ({
            name: v.name,
            sku: v.sku ?? "",
            color: v.attributes?.Color ?? "",
            size: v.attributes?.Size ?? "",
            priceOverrideRupees: v.priceOverridePaise
              ? String(paiseToRupees(v.priceOverridePaise))
              : "",
          }))
        : [{ name: "Standard", sku: "", color: "", size: "", priceOverrideRupees: "" }]
    );
    setImages(item.images);
    setModalOpen(true);
  };

  const handleCloudinaryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const sigRes = await fetch("/api/upload-signature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder: "yashibridal/products" }),
    });
    if (!sigRes.ok) {
      const errJson = (await sigRes.json()) as { error?: { message?: string } };
      showToast(
        "err",
        errJson.error?.message || "Cloudinary is not configured. Use image URL entry below in dev."
      );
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

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`,
        { method: "POST", body: fd }
      );
      if (!uploadRes.ok) {
        showToast("err", `Upload failed for ${file.name}`);
        continue;
      }
      const data = (await uploadRes.json()) as {
        public_id: string;
        secure_url: string;
        width: number;
        height: number;
        format: string;
        bytes: number;
      };
      setImages((prev) => [
        ...prev,
        {
          cloudinaryPublicId: data.public_id,
          secureUrl: data.secure_url,
          width: data.width,
          height: data.height,
          format: data.format,
          fileSizeBytes: data.bytes,
          altText: name || file.name,
          displayOrder: prev.length,
          isPrimary: prev.length === 0,
        },
      ]);
    }
    showToast("ok", "Uploaded image(s) to Cloudinary");
  };

  const addManualImage = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [
      ...prev,
      {
        cloudinaryPublicId: `manual/${Date.now()}-${prev.length}`,
        secureUrl: trimmed,
        width: 1200,
        height: 1500,
        format: "png",
        fileSizeBytes: 50000,
        altText: name || "Product image",
        displayOrder: prev.length,
        isPrimary: prev.length === 0,
      },
    ]);
    setManualImageUrl("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        shortDescription,
        fullDescription,
        basePricePaise: rupeesToPaise(Number(basePriceRupees)),
        originalPricePaise: originalPriceRupees
          ? rupeesToPaise(Number(originalPriceRupees))
          : null,
        categoryId,
        collectionIds: selectedCollections,
        attributes: {
          ...(colorAttr ? { Color: colorAttr } : {}),
          ...(fabricAttr ? { Fabric: fabricAttr } : {}),
        },
        isActive,
        isFeatured,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        variants: variants.map((v, idx) => ({
          name: v.name,
          sku: v.sku || null,
          attributes: {
            ...(v.color ? { Color: v.color } : {}),
            ...(v.size ? { Size: v.size } : {}),
          },
          priceOverridePaise: v.priceOverrideRupees
            ? rupeesToPaise(Number(v.priceOverrideRupees))
            : null,
          isActive: true,
          displayOrder: idx,
        })),
        images: images.map((img, idx) => ({
          ...img,
          displayOrder: idx,
          isPrimary: idx === 0,
        })),
        model3d: modelUrl.trim()
          ? {
              modelUrl: modelUrl.trim(),
              format: "GLB" as const,
              altDescription: `${name} 3D model`,
            }
          : null,
      };

      const res = await fetch(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: { message?: string } };
        showToast("err", err.error?.message || "Failed to save product");
        return;
      }

      setModalOpen(false);
      await refreshList();
      router.refresh();
      showToast("ok", editingId ? "Product updated & storefront revalidated" : "Product created");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row: ProductRow) => {
    const res = await fetch(`/api/products/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (res.ok) {
      await refreshList();
      showToast("ok", `Product ${!row.isActive ? "activated" : "deactivated"}`);
    }
  };

  const handleArchive = async (row: ProductRow) => {
    if (!window.confirm(`Archive "${row.name}"? Historical analytics will be preserved.`)) {
      return;
    }
    const res = await fetch(`/api/products/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshList();
      showToast("ok", "Product archived");
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: "Product",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="w-10 h-12 bg-slate-100 rounded overflow-hidden shrink-0">
                {row.images[0] ? (
                  <img
                    src={buildCloudinaryUrl(row.images[0].secureUrl, 400)}
                    alt={row.name}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-slate-900 truncate">{row.name}</p>
                <p className="text-xs text-slate-500">/{row.slug}</p>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.category.name, {
        id: "category",
        header: "Category",
      }),
      columnHelper.accessor("basePricePaise", {
        header: "Price",
        cell: (info) => (
          <span className="font-medium text-slate-900">{formatINR(info.getValue())}</span>
        ),
      }),
      columnHelper.accessor((row) => row._count.variants, {
        id: "variants",
        header: "Variants",
        cell: (info) => `${info.getValue()} options`,
      }),
      columnHelper.accessor("isActive", {
        header: "Status",
        cell: (info) => {
          const row = info.row.original;
          return (
            <button
              type="button"
              onClick={() => toggleActive(row)}
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                row.isActive
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
            >
              {row.isActive ? "Active" : "Inactive"}
            </button>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <a
                href={`${storefrontUrl}/products/${row.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#A67C52] hover:underline"
              >
                Preview
              </a>
              <button
                type="button"
                onClick={() => openEdit(row.id)}
                className="p-1.5 text-slate-600 hover:text-slate-900"
                aria-label={`Edit ${row.name}`}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleArchive(row)}
                className="p-1.5 text-slate-500 hover:text-red-700"
                aria-label={`Archive ${row.name}`}
              >
                <Archive className="w-4 h-4" />
              </button>
            </div>
          );
        },
      }),
    ],
    [storefrontUrl]
  );

  const table = useReactTable({
    data: products,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      {toast ? (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg shadow-lg text-sm text-white ${
            toast.type === "ok" ? "bg-emerald-700" : "bg-red-700"
          }`}
        >
          {toast.text}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Products ({totalCount})</h1>
          <p className="text-sm text-slate-500">
            Manage catalogue items, variants, pricing, and 3D models. Inventory quantities are
            intentionally excluded.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2C1810] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            void refreshList(e.target.value, statusFilter, categoryFilter, 1);
          }}
          placeholder="Search product name or slug..."
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg w-72"
        />
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            void refreshList(search, statusFilter, e.target.value, 1);
          }}
          aria-label="Filter by category"
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            void refreshList(search, e.target.value, categoryFilter, 1);
          }}
          aria-label="Filter by status"
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
        >
          <option value="ALL">All Non-Archived</option>
          <option value="ACTIVE">Active Only</option>
          <option value="INACTIVE">Inactive Only</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th key={h.id} className="px-4 py-3 font-semibold">
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-600">
          <span>
            Page {page} of {totalPages} ({totalCount} total products)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => void refreshList(search, statusFilter, categoryFilter, page - 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => void refreshList(search, statusFilter, categoryFilter, page + 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold">
                {editingId ? "Edit Product" : "Create Product"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Product Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId) setSlug(slugify(e.target.value));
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
                <label className="block text-xs font-medium mb-1">Base Price (₹ INR) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={basePriceRupees}
                  onChange={(e) => setBasePriceRupees(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Original Price (₹ Optional)</label>
                <input
                  type="number"
                  step="0.01"
                  value={originalPriceRupees}
                  onChange={(e) => setOriginalPriceRupees(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">3D GLB/GLTF URL (Optional)</label>
                <input
                  value={modelUrl}
                  onChange={(e) => setModelUrl(e.target.value)}
                  placeholder="/models/bridal-medallion.glb"
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Color Attribute</label>
                <input
                  value={colorAttr}
                  onChange={(e) => setColorAttr(e.target.value)}
                  placeholder="Crimson"
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Fabric Attribute</label>
                <input
                  value={fabricAttr}
                  onChange={(e) => setFabricAttr(e.target.value)}
                  placeholder="Pure Raw Silk"
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Collections</label>
              <div className="flex flex-wrap gap-2">
                {collections.map((col) => {
                  const checked = selectedCollections.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() =>
                        setSelectedCollections((prev) =>
                          checked ? prev.filter((id) => id !== col.id) : [...prev, col.id]
                        )
                      }
                      className={`px-3 py-1 text-xs rounded-full border ${
                        checked
                          ? "bg-[#2C1810] text-white border-[#2C1810]"
                          : "bg-slate-50 text-slate-700 border-slate-300"
                      }`}
                    >
                      {col.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Short Description *</label>
              <input
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Full Description *</label>
              <textarea
                required
                rows={3}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>

            {/* Variants (No stock quantities) */}
            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-600">
                  Product Variants
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      { name: "", sku: "", color: "", size: "", priceOverrideRupees: "" },
                    ])
                  }
                  className="text-xs text-[#A67C52] font-medium"
                >
                  + Add Variant
                </button>
              </div>
              {variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                  <input
                    required
                    placeholder="Variant Name"
                    value={v.name}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                      )
                    }
                    className="px-2 py-1.5 text-xs border rounded"
                  />
                  <input
                    placeholder="SKU"
                    value={v.sku}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                      )
                    }
                    className="px-2 py-1.5 text-xs border rounded"
                  />
                  <input
                    placeholder="Color"
                    value={v.color}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, color: e.target.value } : x))
                      )
                    }
                    className="px-2 py-1.5 text-xs border rounded"
                  />
                  <input
                    placeholder="Price ₹ override"
                    type="number"
                    value={v.priceOverrideRupees}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, priceOverrideRupees: e.target.value } : x
                        )
                      )
                    }
                    className="px-2 py-1.5 text-xs border rounded"
                  />
                  <button
                    type="button"
                    disabled={variants.length <= 1}
                    onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-red-600 disabled:opacity-30"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Images */}
            <div className="space-y-2 border-t pt-3">
              <span className="text-xs font-semibold uppercase text-slate-600 block">
                Product Images (Cloudinary Signed Upload or URL)
              </span>
              <div className="flex flex-wrap gap-2 items-center">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 border border-slate-300 rounded-lg text-xs cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" /> Upload to Cloudinary
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => handleCloudinaryUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
                <div className="flex gap-2 flex-1 min-w-[240px]">
                  <input
                    value={manualImageUrl}
                    onChange={(e) => setManualImageUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/... or /images/products/..."
                    className="flex-1 px-2.5 py-1.5 text-xs border rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={addManualImage}
                    className="px-3 py-1.5 text-xs border rounded-lg bg-slate-50"
                  >
                    Add URL
                  </button>
                </div>
              </div>
              {images.length > 0 ? (
                <div className="flex flex-wrap gap-3 pt-2">
                  {images.map((img, idx) => (
                    <div key={img.cloudinaryPublicId} className="relative w-20 h-24 border rounded overflow-hidden">
                      <img src={buildCloudinaryUrl(img.secureUrl, 400)} alt={img.altText} className="w-full h-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute top-1 left-1 bg-[#2C1810] text-white text-[9px] px-1 rounded">
                          Primary
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 bg-white/90 rounded p-0.5 text-red-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-6 border-t pt-3 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active on Storefront
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <Star className="w-3.5 h-3.5 text-[#A67C52]" />
                Featured Piece
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm border rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm rounded-lg bg-[#2C1810] text-white disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {saving ? "Saving..." : "Save Product"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
