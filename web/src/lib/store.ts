export interface Product {
  id: string;
  name: string;
  category: "Interior Emulsion" | "Exterior Emulsion" | "Damp Proof" | "Wall Paint" | "Primers";
  finish: string;
  image: string;
  badge?: string;
  features: string[];
  stock?: number;
  maxStock?: number;
  minStock?: number;
  prices: Record<string, number>;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  category: string;
  image: string;
  uploadedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  image: string;
  packSize: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  items: CartItem[];
  total: number;
  status: "Pending" | "Confirmed" | "Dispatched" | "Delivered";
  createdAt: string;
}

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "epic-coat",
    name: "EPIC Coat Exterior Emulsion",
    category: "Exterior Emulsion",
    finish: "RICH SHEEN",
    image: "/branding/bucket_5.png",
    badge: "BEST SELLER",
    features: ["Weather Proof", "Superior Coverage", "Long Lasting"],
    prices: { "1L": 420, "4L": 1580, "10L": 3700, "20L": 7100 },
  },
  {
    id: "rang-ritu",
    name: "RANG Ritu Interior Emulsion",
    category: "Interior Emulsion",
    finish: "SMOOTH SILK",
    image: "/branding/bucket_6.png",
    badge: "BEST SELLER",
    features: ["Smooth Finish", "Low Odour", "Washable"],
    prices: { "1L": 340, "4L": 1240, "10L": 2850, "20L": 5450 },
  },
  {
    id: "rose-gold",
    name: "Rose Gold Exterior Emulsion",
    category: "Exterior Emulsion",
    finish: "PREMIUM SHEEN",
    image: "/branding/bucket_4.png",
    features: ["Premium Finish", "Rich Colours", "Long Lasting"],
    prices: { "1L": 360, "4L": 1350, "10L": 3100, "20L": 5950 },
  },
  {
    id: "clean-coat",
    name: "Clean Coat Exterior Emulsion",
    category: "Exterior Emulsion",
    finish: "LOW SHEEN",
    image: "/branding/bucket_3.png",
    features: ["Stain Resistant", "Easy to Clean", "Long Lasting"],
    prices: { "1L": 340, "4L": 1280, "10L": 2950, "20L": 5650 },
  },
  {
    id: "damp-proof",
    name: "High Performance Damp Proof",
    category: "Damp Proof",
    finish: "WATERPROOF",
    image: "/branding/bucket_7.png",
    badge: "BEST SELLER",
    features: ["Interior & Exterior", "Waterproof", "Crack Bridging"],
    prices: { "1L": 390, "4L": 1460, "10L": 3400, "20L": 6500 },
  },
  {
    id: "premium-wall",
    name: "Premium Wall Paint",
    category: "Wall Paint",
    finish: "SOFT MATT",
    image: "/branding/bucket_8.png",
    features: ["Rich Finish", "Easy Wash", "Long Lasting"],
    prices: { "1L": 260, "4L": 960, "10L": 2200, "20L": 4200 },
  },
  {
    id: "colours-exterior",
    name: "Colours Exterior Emulsion",
    category: "Exterior Emulsion",
    finish: "UV SHIELD",
    image: "/branding/bucket_2.png",
    features: ["UV Resistant", "Fast Dry", "Long Life"],
    prices: { "1L": 310, "4L": 1150, "10L": 2650, "20L": 5050 },
  },
  {
    id: "acrylic-exterior",
    name: "Acrylic Exterior Emulsion",
    category: "Exterior Emulsion",
    finish: "ALL WEATHER",
    image: "/branding/bucket_1.png",
    features: ["All Weather", "Long Lasting", "Low VOC"],
    prices: { "1L": 250, "4L": 920, "10L": 2100, "20L": 3980 },
  },
  {
    id: "acrylic-wall-primer",
    name: "Acrylic Wall Paint & Primer",
    category: "Primers",
    finish: "HIGH OPACITY",
    image: "/branding/bucket_9.png",
    features: ["Bright Colours", "Smooth Finish", "Strong Grip"],
    prices: { "1L": 220, "4L": 820, "10L": 1850, "20L": 3500 },
  },
];

export const DEFAULT_GALLERY: GalleryPhoto[] = [
  {
    id: "g-1",
    title: "Grand Heritage Interior Hall",
    category: "Interior",
    image: "/branding/grand_interior_heritage_hall.jpg",
    uploadedAt: "2026-10-20",
  },
  {
    id: "g-2",
    title: "Contemporary Jali Villa Exterior",
    category: "Exterior",
    image: "/branding/contemporary_jali_villa_exterior.jpg",
    uploadedAt: "2026-10-20",
  },
  {
    id: "g-3",
    title: "High-Gloss Industrial Epoxy Floor",
    category: "Industrial",
    image: "/branding/industrial_high_build_epoxy.jpg",
    uploadedAt: "2026-10-21",
  },
  {
    id: "g-4",
    title: "Luxury Natural Timber Lounge",
    category: "Wood Coating",
    image: "/branding/luxury_wood_finish_lounge.jpg",
    uploadedAt: "2026-10-21",
  },
  {
    id: "g-5",
    title: "Regal Emerald Palace Lounge",
    category: "Interior",
    image: "/branding/regal_emerald_palace_lounge.jpg",
    uploadedAt: "2026-10-21",
  },
  {
    id: "g-6",
    title: "Spanish Venetian Red Hacienda",
    category: "Exterior",
    image: "/branding/spanish_venetian_red_villa.jpg",
    uploadedAt: "2026-10-21",
  },
];

const KEYS = {
  PRODUCTS: "ankur_paints_products_v1",
  GALLERY: "ankur_paints_gallery_v1",
  ORDERS: "ankur_paints_orders_v1",
  ADMIN_PHONE: "ankur_paints_admin_phone_v1",
};

export function loadAdminPhones(): string[] {
  if (typeof window === "undefined") return ["919999999999"];
  try {
    const raw = localStorage.getItem(KEYS.ADMIN_PHONE);
    if (!raw) return ["919999999999"];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [String(parsed)];
  } catch {
    return ["919999999999"];
  }
}

export function saveAdminPhones(phones: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.ADMIN_PHONE, JSON.stringify(phones));
}

export function loadProducts(): Product[] {
  if (typeof window === "undefined") return DEFAULT_PRODUCTS;
  try {
    const raw = localStorage.getItem(KEYS.PRODUCTS);
    return raw ? JSON.parse(raw) : DEFAULT_PRODUCTS;
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

export function saveProducts(products: Product[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
}

export function loadGallery(): GalleryPhoto[] {
  if (typeof window === "undefined") return DEFAULT_GALLERY;
  try {
    const raw = localStorage.getItem(KEYS.GALLERY);
    return raw ? JSON.parse(raw) : DEFAULT_GALLERY;
  } catch {
    return DEFAULT_GALLERY;
  }
}

export function saveGallery(gallery: GalleryPhoto[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.GALLERY, JSON.stringify(gallery));
}

export function loadOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEYS.ORDERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveOrders(orders: Order[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
}
