import "dotenv/config";
import { prisma } from "../src/client";

interface CloudinaryResourceItem {
  public_id: string;
  resource_type: "image" | "video";
  format: string;
  width?: number;
  height?: number;
  bytes?: number;
  secure_url: string;
}

async function fetchCloudinaryResources(
  cloudName: string,
  apiKey: string,
  apiSecret: string,
  resourceType: "image" | "video"
): Promise<CloudinaryResourceItem[]> {
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/resources/${resourceType}?type=upload&max_results=100`;
  const res = await fetch(url, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!res.ok) {
    throw new Error(`Cloudinary Admin API (${resourceType}) returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as { resources?: CloudinaryResourceItem[] };
  return (data.resources ?? []).filter(
    (item) =>
      !item.public_id.startsWith("samples/") &&
      !item.public_id.startsWith("cld-sample") &&
      item.public_id !== "sample" &&
      item.public_id !== "main-sample"
  );
}

async function main() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required to sync Cloudinary sample media."
    );
  }

  const [images, videos] = await Promise.all([
    fetchCloudinaryResources(cloudName, apiKey, apiSecret, "image"),
    fetchCloudinaryResources(cloudName, apiKey, apiSecret, "video"),
  ]);

  // Sort deterministically by public_id so assignments are reproducible across local & Neon DBs
  images.sort((a, b) => a.public_id.localeCompare(b.public_id));
  videos.sort((a, b) => a.public_id.localeCompare(b.public_id));

  if (images.length === 0) {
    throw new Error("No user-uploaded images found in Cloudinary.");
  }

  // `WhatsApp_Image_2026-12-28_at_23.02.20` (1563x1563) is the uploaded boutique logo;
  // `23.02.21*` are storefront exterior shots ideal for the Hero showcase
  const logoImage = images.find((i) => i.public_id.endsWith("23.02.20"));
  const heroStorefront = images.find((i) => i.public_id.includes("23.02.21"));
  const garmentImages = images
    .filter(
      (i) =>
        i.public_id !== logoImage?.public_id &&
        !i.public_id.includes("23.02.21")
    )
    // Prefer full-res editorial garment photos (width >= 1000) before narrow mobile strips
    .sort((a, b) => {
      const aHi = (a.width ?? 0) >= 1000 ? 0 : 1;
      const bHi = (b.width ?? 0) >= 1000 ? 0 : 1;
      if (aHi !== bHi) return aHi - bHi;
      return a.public_id.localeCompare(b.public_id);
    });

  const productPhotoPool = garmentImages.length > 0 ? garmentImages : images;

  const products = await prisma.product.findMany({
    where: { isArchived: false },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "asc" }],
    select: { id: true, slug: true, name: true },
  });

  if (products.length === 0) {
    throw new Error("No products found. Run `pnpm db:seed` first before `db:seed:cloudinary`.");
  }

  // Highlight our full flagship collection in Featured Selections so the homepage carousel has 8 rich pieces
  await prisma.product.updateMany({
    where: { isArchived: false, isActive: true },
    data: { isFeatured: true },
  });

  const extraCollections = [
    {
      name: "Banarasi Bridal Trousseau",
      slug: "banarasi-bridal-trousseau",
      description:
        "Signature Varanasi katan silks and tissue brocades curated for wedding rituals and gifting.",
      displayOrder: 4,
    },
    {
      name: "Nizam Pearl & Zari Edit",
      slug: "nizam-pearl-zari-edit",
      description:
        "Heirloom velvet and raw-silk silhouettes adorned with pearl, dabka, and gota detailing.",
      displayOrder: 5,
    },
  ];

  for (const col of extraCollections) {
    await prisma.collection.upsert({
      where: { slug: col.slug },
      update: { isFeatured: true, isActive: true, displayOrder: col.displayOrder },
      create: {
        name: col.name,
        slug: col.slug,
        description: col.description,
        isFeatured: true,
        isActive: true,
        displayOrder: col.displayOrder,
      },
    });
  }

  const allCollections = await prisma.collection.findMany({
    where: { isArchived: false },
    orderBy: { displayOrder: "asc" },
    select: { id: true, slug: true },
  });
  for (let i = 0; i < extraCollections.length; i++) {
    const colRec = allCollections.find((c) => c.slug === extraCollections[i]!.slug);
    if (colRec) {
      const targetProducts = products.slice(i * 2, i * 2 + 3);
      for (let pIdx = 0; pIdx < targetProducts.length; pIdx++) {
        await prisma.productCollection.upsert({
          where: {
            productId_collectionId: {
              productId: targetProducts[pIdx]!.id,
              collectionId: colRec.id,
            },
          },
          update: {},
          create: {
            productId: targetProducts[pIdx]!.id,
            collectionId: colRec.id,
            displayOrder: pIdx,
          },
        });
      }
    }
  }

  const heroImage = heroStorefront ?? productPhotoPool[0]!;

  await prisma.storeSettings.updateMany({
    where: { id: "default" },
    data: {
      whatsappEnquiryNumber: "+919907004089",
      businessPhone: "+91 99070 04089",
      heroImageUrl: heroImage.secure_url,
      ...(logoImage ? { logoUrl: logoImage.secure_url } : {}),
    },
  });

  const categories = await prisma.category.findMany({
    where: { isArchived: false },
    orderBy: { displayOrder: "asc" },
    select: { id: true, slug: true },
  });
  for (let i = 0; i < categories.length; i++) {
    const cover = productPhotoPool[(i * 3 + 1) % productPhotoPool.length]!;
    await prisma.category.update({
      where: { id: categories[i]!.id },
      data: { imageUrl: cover.secure_url },
    });
  }

  const collections = await prisma.collection.findMany({
    where: { isArchived: false },
    orderBy: { displayOrder: "asc" },
    select: { id: true, slug: true },
  });
  for (let i = 0; i < collections.length; i++) {
    const cover = productPhotoPool[(i * 4 + 2) % productPhotoPool.length]!;
    await prisma.collection.update({
      where: { id: collections[i]!.id },
      data: { imageUrl: cover.secure_url },
    });
  }

  // Detach placeholder `dev/*` SVGs, Cloudinary stock `cld-sample*`, logo, and storefront exterior photos from product galleries
  await prisma.productImage.deleteMany({
    where: {
      OR: [
        { cloudinaryPublicId: { startsWith: "dev/" } },
        { cloudinaryPublicId: { startsWith: "cld-sample" } },
        { cloudinaryPublicId: { contains: "23.02.21" } },
        ...(logoImage ? [{ cloudinaryPublicId: logoImage.public_id }] : []),
      ],
    },
  });

  const usedIds = new Set<string>();
  const imagesPerProduct = Math.max(1, Math.floor(productPhotoPool.length / products.length));

  for (let idx = 0; idx < products.length; idx++) {
    const prod = products[idx]!;
    const sliceStart = idx * imagesPerProduct;
    const assignedImages = productPhotoPool.slice(sliceStart, sliceStart + imagesPerProduct);
    // Include any remainder photos on the first products
    if (assignedImages.length === 0) {
      assignedImages.push(productPhotoPool[idx % productPhotoPool.length]!);
    }
    const extraRemainderIdx = products.length * imagesPerProduct + idx;
    if (extraRemainderIdx < productPhotoPool.length) {
      assignedImages.push(productPhotoPool[extraRemainderIdx]!);
    }

    const assignedVideo = idx < videos.length ? videos[idx] : undefined;
    const mediaRows = [
      ...assignedImages.map((img, mIdx) => ({
        publicId: img.public_id,
        secureUrl: img.secure_url,
        width: img.width || 1148,
        height: img.height || 1280,
        format: img.format || "jpg",
        bytes: img.bytes || 200000,
        altText: `${prod.name} — View ${mIdx + 1}`,
        displayOrder: mIdx,
        isPrimary: mIdx === 0,
      })),
      ...(assignedVideo
        ? [
            {
              publicId: assignedVideo.public_id,
              secureUrl: assignedVideo.secure_url,
              width: assignedVideo.width || 478,
              height: assignedVideo.height || 850,
              format: assignedVideo.format || "mp4",
              bytes: assignedVideo.bytes || 2500000,
              altText: `${prod.name} — Showcase Video`,
              displayOrder: assignedImages.length,
              isPrimary: false,
            },
          ]
        : []),
    ];

    for (const row of mediaRows) {
      usedIds.add(row.publicId);
      await prisma.productImage.upsert({
        where: { cloudinaryPublicId: row.publicId },
        update: {
          productId: prod.id,
          secureUrl: row.secureUrl,
          width: row.width,
          height: row.height,
          format: row.format,
          fileSizeBytes: row.bytes,
          altText: row.altText,
          displayOrder: row.displayOrder,
          isPrimary: row.isPrimary,
        },
        create: {
          productId: prod.id,
          cloudinaryPublicId: row.publicId,
          secureUrl: row.secureUrl,
          width: row.width,
          height: row.height,
          format: row.format,
          fileSizeBytes: row.bytes,
          altText: row.altText,
          displayOrder: row.displayOrder,
          isPrimary: row.isPrimary,
        },
      });
    }

    const variants = await prisma.variant.findMany({
      where: { productId: prod.id },
      orderBy: { displayOrder: "asc" },
      select: { id: true, attributes: true },
    });
    for (let vIdx = 0; vIdx < variants.length; vIdx++) {
      const variant = variants[vIdx]!;
      const existingAttrs = (variant.attributes ?? {}) as Record<string, string>;
      const variantImg = assignedImages[vIdx % assignedImages.length]!;
      await prisma.variant.update({
        where: { id: variant.id },
        data: {
          attributes: {
            ...existingAttrs,
            imageUrl: variantImg.secure_url,
          },
        },
      });
    }

    await prisma.productModel.updateMany({
      where: { productId: prod.id },
      data: { posterImageUrl: assignedImages[0]!.secure_url },
    });
  }

  console.log(
    `Attached ${usedIds.size} real Cloudinary media assets (${images.length} images, ${videos.length} videos) across ${products.length} products, ${categories.length} categories, and ${collections.length} collections.`
  );
}

main()
  .catch((err) => {
    console.error("Cloudinary sample seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
