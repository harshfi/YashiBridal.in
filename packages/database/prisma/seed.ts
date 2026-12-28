import "dotenv/config";
import { prisma } from "../src/client";
import { DEFAULT_STORE_SETTINGS } from "@repo/config";
import {
  ConsentStatus,
  HomepageSectionType,
  TemplateApprovalStatus,
  TemplateCategory,
  CampaignStatus,
  RecipientStatus,
  AnalyticsEventType,
} from "@prisma/client";

async function main() {
  console.log("Seeding Yashi Bridal development database...");

  // 1. Store Settings
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: DEFAULT_STORE_SETTINGS.brandName,
      brandTagline: DEFAULT_STORE_SETTINGS.brandTagline,
      primaryColor: DEFAULT_STORE_SETTINGS.primaryColor,
      accentColor: DEFAULT_STORE_SETTINGS.accentColor,
      announcementBarText: DEFAULT_STORE_SETTINGS.announcementBarText,
      announcementBarEnabled: DEFAULT_STORE_SETTINGS.announcementBarEnabled,
      heroHeadline: DEFAULT_STORE_SETTINGS.heroHeadline,
      heroDescription: DEFAULT_STORE_SETTINGS.heroDescription,
      heroImageUrl: "/images/hero-bridal-atelier.svg",
      heroModelUrl: "/models/bridal-medallion.glb",
      heroCtaLabel: DEFAULT_STORE_SETTINGS.heroCtaLabel,
      heroSecondaryCtaLabel: DEFAULT_STORE_SETTINGS.heroSecondaryCtaLabel,
      whatsappEnquiryNumber: DEFAULT_STORE_SETTINGS.whatsappEnquiryNumber,
      businessPhone: DEFAULT_STORE_SETTINGS.businessPhone,
      businessEmail: DEFAULT_STORE_SETTINGS.businessEmail,
      businessAddress: DEFAULT_STORE_SETTINGS.businessAddress,
      businessHours: DEFAULT_STORE_SETTINGS.businessHours,
      defaultEnquiryTemplate: DEFAULT_STORE_SETTINGS.defaultEnquiryTemplate,
      aboutContent: DEFAULT_STORE_SETTINGS.aboutContent,
      privacyNoticeContent: DEFAULT_STORE_SETTINGS.privacyNoticeContent,
      campaignTimezone: DEFAULT_STORE_SETTINGS.campaignTimezone,
      campaignConcurrency: DEFAULT_STORE_SETTINGS.campaignConcurrency,
      campaignDailyBudgetPaise: DEFAULT_STORE_SETTINGS.campaignDailyBudgetPaise,
      campaignMaxBudgetPaise: DEFAULT_STORE_SETTINGS.campaignMaxBudgetPaise,
      campaignMaxRecipients: DEFAULT_STORE_SETTINGS.campaignMaxRecipients,
      analyticsRetentionDays: DEFAULT_STORE_SETTINGS.analyticsRetentionDays,
      messageRetentionDays: DEFAULT_STORE_SETTINGS.messageRetentionDays,
      subscriptionEnabled: DEFAULT_STORE_SETTINGS.subscriptionEnabled,
      socialLinks: {
        instagram: "https://instagram.com",
        pinterest: "https://pinterest.com",
      },
      promotionalBanner: {
        enabled: true,
        eyebrow: "PRIVATE ATELIER APPOINTMENTS",
        title: "Bespoke Bridal Trousseau Consultations",
        subtitle:
          "Discuss custom colourways, blouse tailoring, and bridal delivery timelines directly with our stylists on WhatsApp.",
        ctaLabel: "Consult on WhatsApp",
        ctaHref: "/contact",
      },
    },
  });

  // 2. Homepage Sections
  const sections: Array<{
    sectionType: HomepageSectionType;
    title: string;
    subtitle: string;
    displayOrder: number;
    isVisible: boolean;
  }> = [
    {
      sectionType: "HERO",
      title: "Heirloom Craftsmanship",
      subtitle: "Handcrafted Bridal Couture",
      displayOrder: 1,
      isVisible: true,
    },
    {
      sectionType: "FEATURED_COLLECTIONS",
      title: "Curated Bridal Edits",
      subtitle: "Distinct seasonal capsules crafted with heritage Indian weaves.",
      displayOrder: 2,
      isVisible: true,
    },
    {
      sectionType: "SHOP_BY_CATEGORY",
      title: "Explore by Category",
      subtitle: "From ceremonial bridal lehengas to timeless handloom Banarasi drapes.",
      displayOrder: 3,
      isVisible: true,
    },
    {
      sectionType: "FEATURED_PRODUCTS",
      title: "Signature Atelier Pieces",
      subtitle: "Our most requested couture silhouettes, made to order via WhatsApp enquiry.",
      displayOrder: 4,
      isVisible: true,
    },
    {
      sectionType: "PRODUCT_SPOTLIGHT",
      title: "In the Atelier Spotlight",
      subtitle: "Inspect craftsmanship, fabric drape, and customisation options up close.",
      displayOrder: 5,
      isVisible: true,
    },
    {
      sectionType: "NEW_ARRIVALS",
      title: "Latest From the Loom",
      subtitle: "Freshly unveiled ensembles from our Jaipur & Varanasi artisan workshops.",
      displayOrder: 6,
      isVisible: true,
    },
    {
      sectionType: "PROMOTIONAL_BANNER",
      title: "Bespoke Bridal Appointments",
      subtitle: "Connect directly with our studio stylists.",
      displayOrder: 7,
      isVisible: true,
    },
    {
      sectionType: "EDITORIAL_STORY",
      title: "The Yashi Bridal Philosophy",
      subtitle: "Slow luxury rooted in karigar heritage.",
      displayOrder: 8,
      isVisible: true,
    },
    {
      sectionType: "WHATSAPP_CTA",
      title: "Direct WhatsApp Concierge",
      subtitle: "Have questions on measurements, custom hues, or timelines?",
      displayOrder: 9,
      isVisible: true,
    },
  ];

  for (const s of sections) {
    await prisma.homepageSection.upsert({
      where: { sectionType: s.sectionType },
      update: {},
      create: s,
    });
  }

  // 3. Categories
  const categoryDefs = [
    {
      name: "Bridal Lehengas",
      slug: "bridal-lehengas",
      description:
        "Hand-embroidered bridal lehengas featuring zardozi, resham, and gota patti work on pure silk and velvet.",
      imageUrl: "/images/products/crimson-zardozi-lehenga.svg",
      displayOrder: 1,
    },
    {
      name: "Banarasi Sarees",
      slug: "banarasi-sarees",
      description:
        "Authentic handloom Katan silk Banarasi sarees woven with real-feel tested zari motifs.",
      imageUrl: "/images/products/banarasi-katan-saree.svg",
      displayOrder: 2,
    },
    {
      name: "Reception Gowns",
      slug: "reception-gowns",
      description:
        "Sculpted Indo-western couture gowns with hand-beaded bodices and flowing organza trains.",
      imageUrl: "/images/products/champagne-reception-gown.svg",
      displayOrder: 3,
    },
    {
      name: "Trousseau Anarkalis",
      slug: "trousseau-anarkalis",
      description:
        "Floor-length kalidar anarkalis and sangeet silhouettes crafted for pre-wedding celebrations.",
      imageUrl: "/images/products/ivory-chikankari-anarkali.svg",
      displayOrder: 4,
    },
    {
      name: "Heritage Dupattas",
      slug: "heritage-dupattas",
      description:
        "Second bridal veils, Banarasi odhnis, and sheer organza dupattas with scalloped zardozi borders.",
      imageUrl: "/images/products/rani-organza-dupatta.svg",
      displayOrder: 5,
    },
  ];

  const categories: Record<string, string> = {};
  for (const c of categoryDefs) {
    const rec = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    categories[c.slug] = rec.id;
  }

  // 4. Collections
  const collectionDefs = [
    {
      name: "Royal Zardozi 2026",
      slug: "royal-zardozi-2026",
      description: "Regal crimson and antique gold bridal ensembles crafted over 400 artisan hours.",
      imageUrl: "/images/products/crimson-zardozi-lehenga.svg",
      isFeatured: true,
      displayOrder: 1,
    },
    {
      name: "Heritage Silk Edit",
      slug: "heritage-silk-edit",
      description: "Heirloom Katan silk sarees and weaves curated for sacred pheras and trousseau trunks.",
      imageUrl: "/images/products/banarasi-katan-saree.svg",
      isFeatured: true,
      displayOrder: 2,
    },
    {
      name: "Mehendi & Sangeet Hues",
      slug: "mehendi-sangeet-hues",
      description: "Luminous emerald, champagne, and ivory silhouettes designed for effortless movement.",
      imageUrl: "/images/products/emerald-velvet-lehenga.svg",
      isFeatured: true,
      displayOrder: 3,
    },
  ];

  const collections: Record<string, string> = {};
  for (const col of collectionDefs) {
    const rec = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: {},
      create: col,
    });
    collections[col.slug] = rec.id;
  }

  // 5. Products, Variants, Images, Optional 3D Models
  const productDefs = [
    {
      slug: "maharani-crimson-zardozi-lehenga",
      name: "Maharani Crimson Zardozi Lehenga",
      shortDescription:
        "Signature bridal crimson raw silk lehenga with antique dabka, nakshi, and pearl hand-embroidery.",
      fullDescription:
        "Crafted in our Jaipur atelier, the Maharani Crimson Zardozi Lehenga brings together 24-kali flared raw silk with intricate architectural motifs in antique gold dabka, resham, and freshwater-style seed pearls. Includes an embroidered sweetheart blouse and double dupatta pairing (sheer organza veil + bordered silk odhni).",
      basePricePaise: 14500000, // ₹1,45,000
      originalPricePaise: 16500000,
      categorySlug: "bridal-lehengas",
      collectionSlugs: ["royal-zardozi-2026"],
      isFeatured: true,
      attributes: { Color: "Crimson", Fabric: "Pure Raw Silk", Craft: "Hand Zardozi" },
      specifications: {
        Fabric: "100% Pure Mulberry Raw Silk",
        Embroidery: "Dabka, Nakshi, Resham & Sequins",
        Dupatta: "Dual Silk & Organza Bridal Veils",
        Tailoring: "Custom-fitted to measurements via WhatsApp",
      },
      imageUrl: "/images/products/crimson-zardozi-lehenga.svg",
      modelUrl: "/models/bridal-medallion.glb",
      variants: [
        {
          sku: "YB-BL-001-CRIMSON-CUSTOM",
          name: "Sindoori Crimson — Bespoke Sizing",
          attributes: { Color: "Crimson", Size: "Custom Bespoke" },
          priceOverridePaise: null,
        },
        {
          sku: "YB-BL-001-MAROON-CUSTOM",
          name: "Deep Maroon — Bespoke Sizing",
          attributes: { Color: "Deep Maroon", Size: "Custom Bespoke" },
          priceOverridePaise: 14900000,
        },
      ],
    },
    {
      slug: "kashi-gold-banarasi-katan-saree",
      name: "Kashi Gold Banarasi Katan Saree",
      shortDescription:
        "Handwoven pure Katan mulberry silk saree in vermilion and antique kadhua gold zari.",
      fullDescription:
        "Woven on traditional pit looms in Varanasi over 28 days, this Kashi Gold Banarasi Katan Saree showcases Shikargah and Jangla jaal motifs with an heirloom gold pallu. Accompanied by an unstitched brocade blouse piece.",
      basePricePaise: 5450000, // ₹54,500
      originalPricePaise: null,
      categorySlug: "banarasi-sarees",
      collectionSlugs: ["heritage-silk-edit"],
      isFeatured: true,
      attributes: { Color: "Vermilion Gold", Fabric: "Katan Silk", Craft: "Kadhua Handloom" },
      specifications: {
        Fabric: "Pure Katan Mulberry Silk",
        Length: "5.5m Saree + 0.9m Blouse Piece",
        Weave: "Authentic Kadhua Handloom",
        Care: "Dry Clean Only",
      },
      imageUrl: "/images/products/banarasi-katan-saree.svg",
      modelUrl: null,
      variants: [
        {
          sku: "YB-BS-002-VERMILION",
          name: "Vermilion Red & Antique Gold",
          attributes: { Color: "Vermilion", Size: "Free Size (6.4m)" },
          priceOverridePaise: null,
        },
        {
          sku: "YB-BS-002-RANI",
          name: "Rani Pink & Antique Gold",
          attributes: { Color: "Rani Pink", Size: "Free Size (6.4m)" },
          priceOverridePaise: 5650000,
        },
      ],
    },
    {
      slug: "noor-champagne-reception-gown",
      name: "Noor Champagne Sculpted Gown",
      shortDescription:
        "Architectural champagne tulle and silk reception gown with hand-applied crystal vine work.",
      fullDescription:
        "Designed for luminous evening receptions, Noor pairs a corseted silk-satin bodice with cascading champagne tulle and delicate silver-gold bugle beading. Subtle detachable cape sleeves complete the silhouette.",
      basePricePaise: 9200000, // ₹92,000
      originalPricePaise: 10500000,
      categorySlug: "reception-gowns",
      collectionSlugs: ["royal-zardozi-2026", "mehendi-sangeet-hues"],
      isFeatured: true,
      attributes: { Color: "Champagne", Fabric: "Silk Tulle", Craft: "Hand Beadwork" },
      specifications: {
        Fabric: "Silk Satin & French Tulle",
        Closure: "Concealed Back Zip + Corset Lace",
        Lining: "Breathable Pure Shantoon",
      },
      imageUrl: "/images/products/champagne-reception-gown.svg",
      modelUrl: "/models/bridal-medallion.glb",
      variants: [
        {
          sku: "YB-RG-003-CHAMPAGNE-S",
          name: "Champagne — Ready S / M",
          attributes: { Color: "Champagne", Size: "S / M" },
          priceOverridePaise: null,
        },
        {
          sku: "YB-RG-003-CHAMPAGNE-CUSTOM",
          name: "Champagne — Custom Couture Fit",
          attributes: { Color: "Champagne", Size: "Custom Bespoke" },
          priceOverridePaise: 9800000,
        },
      ],
    },
    {
      slug: "mehr-emerald-velvet-lehenga",
      name: "Mehr Emerald Micro-Velvet Lehenga",
      shortDescription:
        "Deep jewel-toned emerald silk-velvet sangeet lehenga accented with antique marodi embroidery.",
      fullDescription:
        "Rich emerald micro-velvet meets luminous gold marodi and gota work in an effortless 16-panel flare designed for twilight sangeet celebrations.",
      basePricePaise: 11200000, // ₹1,12,000
      originalPricePaise: null,
      categorySlug: "bridal-lehengas",
      collectionSlugs: ["mehendi-sangeet-hues"],
      isFeatured: true,
      attributes: { Color: "Emerald", Fabric: "Silk Velvet", Craft: "Marodi & Gota" },
      specifications: {
        Fabric: "Pure Silk Micro-Velvet",
        Dupatta: "Embroidered Tissue Organza",
        Weight: "Lightweight Sangeet Construction",
      },
      imageUrl: "/images/products/emerald-velvet-lehenga.svg",
      modelUrl: null,
      variants: [
        {
          sku: "YB-BL-004-EMERALD",
          name: "Forest Emerald — Bespoke Sizing",
          attributes: { Color: "Emerald", Size: "Custom Bespoke" },
          priceOverridePaise: null,
        },
      ],
    },
    {
      slug: "aanya-ivory-chikankari-anarkali",
      name: "Aanya Ivory Chikankari Anarkali",
      shortDescription:
        "32-kali ivory georgette anarkali enriched with Lucknowi shadow work and mukaish.",
      fullDescription:
        "Timeless trousseau elegance in pure viscose georgette featuring hand-worked bakhiya, phanda, and silver-gold mukaish highlights.",
      basePricePaise: 4650000, // ₹46,500
      originalPricePaise: null,
      categorySlug: "trousseau-anarkalis",
      collectionSlugs: ["mehendi-sangeet-hues"],
      isFeatured: false,
      attributes: { Color: "Ivory", Fabric: "Pure Georgette", Craft: "Chikankari & Mukaish" },
      specifications: {
        Fabric: "Pure Viscose Georgette",
        SetIncludes: "Anarkali, Churidar & Dupatta",
      },
      imageUrl: "/images/products/ivory-chikankari-anarkali.svg",
      modelUrl: null,
      variants: [
        {
          sku: "YB-TA-005-IVORY-STD",
          name: "Ivory Pearl — Custom Sizing",
          attributes: { Color: "Ivory", Size: "Custom Bespoke" },
          priceOverridePaise: null,
        },
      ],
    },
    {
      slug: "zarina-rani-organza-bridal-veil",
      name: "Zarina Rani Organza Bridal Veil",
      shortDescription:
        "Scalloped pure silk organza bridal odhni with personalized kiran edging and zardozi borders.",
      fullDescription:
        "A statement second bridal veil woven in sheer silk organza, finished with hand-scalloped borders and delicate bootis.",
      basePricePaise: 2450000, // ₹24,500
      originalPricePaise: 2800000,
      categorySlug: "heritage-dupattas",
      collectionSlugs: ["royal-zardozi-2026"],
      isFeatured: false,
      attributes: { Color: "Rani Pink", Fabric: "Silk Organza", Craft: "Scalloped Zardozi" },
      specifications: {
        Dimensions: "2.5m x 1.15m",
        Edging: "Traditional Gold Kiran",
      },
      imageUrl: "/images/products/rani-organza-dupatta.svg",
      modelUrl: null,
      variants: [
        {
          sku: "YB-HD-006-RANI",
          name: "Rani Pink — 2.5m Bridal Veil",
          attributes: { Color: "Rani Pink", Size: "2.5m" },
          priceOverridePaise: null,
        },
        {
          sku: "YB-HD-006-CRIMSON",
          name: "Bridal Crimson — 2.5m Bridal Veil",
          attributes: { Color: "Crimson", Size: "2.5m" },
          priceOverridePaise: null,
        },
      ],
    },
    {
      slug: "padmavati-rose-tissue-banarasi-saree",
      name: "Padmavati Rose Tissue Banarasi Saree",
      shortDescription:
        "Luminous rose-gold silk tissue Banarasi saree with floral meenakari weaves.",
      fullDescription:
        "Featherlight silk tissue woven with antique zari and soft pastel meenakari resham accents, ideal for daytime weddings and engagement ceremonies.",
      basePricePaise: 6200000, // ₹62,000
      originalPricePaise: null,
      categorySlug: "banarasi-sarees",
      collectionSlugs: ["heritage-silk-edit", "mehendi-sangeet-hues"],
      isFeatured: false,
      attributes: { Color: "Rose Gold", Fabric: "Silk Tissue", Craft: "Meenakari Brocade" },
      specifications: {
        Fabric: "Pure Silk Tissue Zari",
        Length: "5.5m Saree + 0.9m Blouse Piece",
      },
      imageUrl: "/images/products/rose-tissue-saree.svg",
      modelUrl: null,
      variants: [
        {
          sku: "YB-BS-007-ROSEGOLD",
          name: "Antique Rose Gold",
          attributes: { Color: "Rose Gold", Size: "Free Size" },
          priceOverridePaise: null,
        },
      ],
    },
    {
      slug: "devika-marigold-haldi-lehenga",
      name: "Devika Marigold Chanderi Lehenga",
      shortDescription:
        "Sunlit marigold Chanderi silk lehenga with hand-painted Pichwai-inspired border detailing.",
      fullDescription:
        "Designed for radiant morning haldi and mehendi festivities in airy handloom Chanderi silk with mirror-work accents.",
      basePricePaise: 5800000, // ₹58,000
      originalPricePaise: null,
      categorySlug: "bridal-lehengas",
      collectionSlugs: ["mehendi-sangeet-hues"],
      isFeatured: false,
      attributes: { Color: "Marigold", Fabric: "Chanderi Silk", Craft: "Mirror & Gota" },
      specifications: {
        Fabric: "Handloom Chanderi Silk",
        Lining: "Pure Cotton Mulmul",
      },
      imageUrl: "/images/products/marigold-chanderi-lehenga.svg",
      modelUrl: null,
      variants: [
        {
          sku: "YB-BL-008-MARIGOLD",
          name: "Haldi Marigold — Bespoke Fit",
          attributes: { Color: "Marigold", Size: "Custom Bespoke" },
          priceOverridePaise: null,
        },
      ],
    },
  ];

  const createdProductIds: string[] = [];
  for (const p of productDefs) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      createdProductIds.push(existing.id);
      continue;
    }

    const product = await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        shortDescription: p.shortDescription,
        fullDescription: p.fullDescription,
        basePricePaise: p.basePricePaise,
        originalPricePaise: p.originalPricePaise,
        categoryId: categories[p.categorySlug]!,
        attributes: p.attributes,
        specifications: p.specifications,
        isActive: true,
        isFeatured: p.isFeatured,
        seoTitle: `${p.name} | Yashi Bridal`,
        seoDescription: p.shortDescription,
        collections: {
          create: p.collectionSlugs.map((colSlug, idx) => ({
            collectionId: collections[colSlug]!,
            displayOrder: idx,
          })),
        },
        variants: {
          create: p.variants.map((v, idx) => ({
            sku: v.sku,
            name: v.name,
            attributes: v.attributes,
            priceOverridePaise: v.priceOverridePaise,
            isActive: true,
            displayOrder: idx,
          })),
        },
        images: {
          create: [
            {
              cloudinaryPublicId: `dev/${p.slug}-primary`,
              secureUrl: p.imageUrl,
              width: 1200,
              height: 1500,
              format: "svg",
              fileSizeBytes: 18400,
              altText: p.name,
              displayOrder: 0,
              isPrimary: true,
            },
          ],
        },
        ...(p.modelUrl
          ? {
              model3d: {
                create: {
                  modelUrl: p.modelUrl,
                  format: "GLB",
                  posterImageUrl: p.imageUrl,
                  altDescription: `Interactive 3D showcase for ${p.name}`,
                },
              },
            }
          : {}),
      },
    });
    createdProductIds.push(product.id);
  }

  // 6. Contact Tags & Synthetic Contacts (clearly dev-only)
  const tagNames = ["Bridal VIP", "Retail", "Wholesale", "Jaipur Trunk Show"];
  const tagMap: Record<string, string> = {};
  for (const name of tagNames) {
    const t = await prisma.contactTag.upsert({
      where: { name },
      update: {},
      create: { name, color: name === "Bridal VIP" ? "#A67C52" : "#57534E" },
    });
    tagMap[name] = t.id;
  }

  const segmentDefs = [
    {
      name: "All Opted-In Bridal Clients",
      description: "All non-suppressed contacts with explicit OPTED_IN marketing consent.",
      rules: { consentStatuses: ["OPTED_IN"], excludeSuppressed: true },
    },
    {
      name: "Jaipur Trunk Show Opt-Ins",
      description: "Opted-in contacts tagged for Jaipur exhibition & VIP previews.",
      rules: {
        consentStatuses: ["OPTED_IN"],
        tagIds: [tagMap["Jaipur Trunk Show"]!],
        excludeSuppressed: true,
      },
    },
  ];
  for (const seg of segmentDefs) {
    await prisma.contactSegment.upsert({
      where: { name: seg.name },
      update: {},
      create: seg,
    });
  }

  const cities = ["Jaipur", "Delhi", "Mumbai", "Udaipur", "Ahmedabad", "Bengaluru"];
  const now = new Date();
  const sampleContactIds: string[] = [];

  for (let i = 1; i <= 24; i++) {
    const phone = `+91990000${String(i).padStart(4, "0")}`;
    const consentStatus: ConsentStatus =
      i <= 18 ? "OPTED_IN" : i <= 21 ? "OPTED_OUT" : "UNKNOWN";
    const isSuppressed = i === 21;

    const existing = await prisma.contact.findUnique({ where: { normalizedPhone: phone } });
    if (existing) {
      sampleContactIds.push(existing.id);
      continue;
    }

    const contact = await prisma.contact.create({
      data: {
        name: `Synthetic Client ${i}`,
        normalizedPhone: phone,
        email: i % 2 === 0 ? `synthetic${i}@example.invalid` : null,
        country: "IN",
        city: cities[i % cities.length],
        source: i <= 10 ? "WEBSITE_SUBSCRIPTION" : "TRUNK_SHOW_SIGNUP",
        consentStatus,
        consentTimestamp: consentStatus === "OPTED_IN" ? now : null,
        consentSource: consentStatus === "OPTED_IN" ? "SEED_DEV_CONSENT" : null,
        consentEvidenceRef: consentStatus === "OPTED_IN" ? `dev-seed-${i}` : null,
        unsubscribeAt: consentStatus === "OPTED_OUT" ? now : null,
        isSuppressed,
        suppressionReason: isSuppressed ? "Opted out via STOP" : null,
        tags: {
          create: [
            { tagId: tagMap[i % 2 === 0 ? "Bridal VIP" : "Retail"]! },
            ...(i <= 12 ? [{ tagId: tagMap["Jaipur Trunk Show"]! }] : []),
          ],
        },
        consentEvents: {
          create: {
            previousState: "UNKNOWN",
            newState: consentStatus,
            source: "DEV_SEED",
            evidenceRef: `dev-seed-${i}`,
          },
        },
      },
    });
    sampleContactIds.push(contact.id);
  }

  // 7. Mock WhatsApp Templates
  const templateDefs = [
    {
      metaTemplateId: "mock_tmpl_royal_zardozi_launch",
      name: "royal_zardozi_launch_2026",
      language: "en",
      category: TemplateCategory.MARKETING,
      approvalStatus: TemplateApprovalStatus.APPROVED,
      headerType: "IMAGE",
      headerText: null,
      bodyText:
        "Namaste {{1}}, our Royal Zardozi 2026 bridal collection is now unveiled. Explore {{2}} and book a private WhatsApp styling session with Yashi Bridal.",
      footerText: "Reply STOP to opt out of updates.",
      buttons: [{ type: "URL", text: "View Collection", url: "https://example.com/collections/royal-zardozi-2026" }],
      variables: ["1", "2"],
      lastSyncedAt: now,
    },
    {
      metaTemplateId: "mock_tmpl_trunk_show_invite",
      name: "atelier_trunk_show_invite",
      language: "en",
      category: TemplateCategory.MARKETING,
      approvalStatus: TemplateApprovalStatus.APPROVED,
      headerType: "TEXT",
      headerText: "Private Atelier Preview",
      bodyText:
        "Hello {{1}}, you are invited to preview {{2}}. Reserve your preferred slot directly on WhatsApp.",
      footerText: "Reply STOP to unsubscribe.",
      buttons: [{ type: "QUICK_REPLY", text: "Book Appointment" }],
      variables: ["1", "2"],
      lastSyncedAt: now,
    },
    {
      metaTemplateId: "mock_tmpl_enquiry_followup",
      name: "atelier_enquiry_followup",
      language: "en",
      category: TemplateCategory.UTILITY,
      approvalStatus: TemplateApprovalStatus.APPROVED,
      headerType: "NONE",
      headerText: null,
      bodyText:
        "Hello {{1}}, following up on your enquiry for {{2}}. Our stylist is available to share fabric swatches and custom sizing details.",
      footerText: "Yashi Bridal Concierge",
      buttons: [],
      variables: ["1", "2"],
      lastSyncedAt: now,
    },
  ];

  let firstTemplateId = "";
  for (const t of templateDefs) {
    const rec = await prisma.whatsAppTemplate.upsert({
      where: { name_language: { name: t.name, language: t.language } },
      update: {},
      create: t,
    });
    if (!firstTemplateId) firstTemplateId = rec.id;
  }

  // 8. Sample Mock Campaign (dry-run completed sample for dashboard analytics)
  const existingCamp = await prisma.campaign.findFirst({
    where: { name: "[DEV MOCK] Royal Zardozi Preview" },
  });
  if (!existingCamp && firstTemplateId && sampleContactIds.length >= 10) {
    const camp = await prisma.campaign.create({
      data: {
        name: "[DEV MOCK] Royal Zardozi Preview",
        description: "Sample simulated dry-run campaign created during database seeding.",
        purpose: "COLLECTION_LAUNCH",
        templateId: firstTemplateId,
        templateSnapshot: templateDefs[0]!,
        status: CampaignStatus.COMPLETED,
        audienceConfig: { mode: "ALL_OPTED_IN" },
        variableMappings: [
          { variableKey: "1", source: "CONTACT_NAME", fallbackValue: "Guest" },
          {
            variableKey: "2",
            source: "STATIC",
            staticValue: "Royal Zardozi 2026",
          },
        ],
        startedAt: now,
        completedAt: now,
        totalSelectedCount: 24,
        eligibleCount: 10,
        excludedOptedOutCount: 3,
        excludedSuppressedCount: 1,
        excludedConsentCount: 3,
        estimatedCostPaise: 860,
        isDryRun: true,
      },
    });

    await prisma.campaignRecipient.createMany({
      data: sampleContactIds.slice(0, 10).map((cid, idx) => ({
        campaignId: camp.id,
        contactId: cid,
        recipientPhone: `+91990000${String(idx + 1).padStart(4, "0")}`,
        recipientName: `Synthetic Client ${idx + 1}`,
        variableSnapshot: { "1": `Synthetic Client ${idx + 1}`, "2": "Royal Zardozi 2026" },
        status:
          idx < 6
            ? RecipientStatus.READ
            : idx < 8
              ? RecipientStatus.DELIVERED
              : idx === 8
                ? RecipientStatus.SENT
                : RecipientStatus.FAILED,
        attemptCount: 1,
        providerMessageId: `mock_wamid_seed_${idx + 1}`,
        submittedAt: now,
        sentAt: now,
        deliveredAt: idx < 8 ? now : null,
        readAt: idx < 6 ? now : null,
        failureCode: idx === 9 ? "MOCK_131026" : null,
        failureReason: idx === 9 ? "Simulated undeliverable number" : null,
      })),
    });
  }

  // 9. Sample Analytics Events (dev-only)
  const existingEvents = await prisma.analyticsEvent.count();
  if (existingEvents === 0 && createdProductIds.length > 0) {
    const events: Array<{
      eventType: AnalyticsEventType;
      productId: string | null;
      path: string;
    }> = [];
    for (let i = 0; i < 20; i++) {
      const pid = createdProductIds[i % createdProductIds.length]!;
      events.push({
        eventType: i % 4 === 0 ? "WHATSAPP_ORDER_CLICK" : "PRODUCT_VIEW",
        productId: pid,
        path: "/products",
      });
    }
    await prisma.analyticsEvent.createMany({ data: events });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
