"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  Package,
  Image as ImageIcon,
  ShoppingBag,
  Settings,
  Upload,
  Camera,
  Trash2,
  Save,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Bell,
  Volume2,
  MessageSquare,
  Plus,
  Minus,
  LogOut,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Search,
} from "lucide-react";
import {
  Product,
  GalleryPhoto,
  Order,
  loadProducts,
  saveProducts,
  loadGallery,
  saveGallery,
  loadOrders,
  saveOrders,
  loadAdminPhones,
  saveAdminPhones,
} from "@/lib/store";
import {
  fetchProducts,
  upsertProduct,
  deleteProductById,
} from "@/lib/supabaseStore";
import { supabase } from "@/lib/supabase";

interface AdminDashboardProps {
  onLogout: () => void;
  onBackToSite: () => void;
}

type AdminTab = "dashboard" | "products" | "gallery" | "orders" | "settings";

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [products, setProducts] = useState<Product[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [adminPhones, setAdminPhones] = useState<string[]>(["919999999999"]);
  const [contactNames, setContactNames] = useState<Record<string, string>>({});
  const [adminMembers, setAdminMembers] = useState<
    { id: string; name: string; email: string }[]
  >([]);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [activityLogs, setActivityLogs] = useState<
    { id: string; text: string; actor?: string; time: string }[]
  >([]);
  const [savedMsg, setSavedMsg] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [newSubWeight, setNewSubWeight] = useState("");
  const [newSubQty, setNewSubQty] = useState("0");
  const [subMeta, setSubMeta] = useState<
    Record<
      string,
      {
        min: number;
        brands: { id: string; name: string; qty: number; min: number }[];
      }
    >
  >({});
  const [brandDrafts, setBrandDrafts] = useState<
    Record<string, { name: string; qty: string; min: string }>
  >({});
  const [openBrandDropdowns, setOpenBrandDropdowns] = useState<
    Record<string, boolean>
  >({});
  const [dashboardSearch, setDashboardSearch] = useState("");
  const pullStartYRef = useRef<number | null>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const loaded = await fetchProducts();
      if (loaded.length > 0) setProducts(loaded);
      setGallery(loadGallery());
      setOrders(loadOrders());
    } finally {
      setTimeout(() => setRefreshing(false), 400);
    }
  };

  // Add New Product state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCategory, setNewProdCategory] = useState<Product["category"]>("Interior Emulsion");
  const [newProdFinish, setNewProdFinish] = useState("SMOOTH SILK");
  const [newProdImage, setNewProdImage] = useState("/branding/bucket_1.png");
  const [newProdPrices, setNewProdPrices] = useState<Record<string, number>>({
    "1L": 350,
    "4L": 1300,
    "10L": 3000,
    "20L": 5800,
  });

  // Gallery upload state
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Interior");

  const alertedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    fetchProducts().then((loaded) => {
      if (loaded.length > 0) {
        setProducts(loaded);
      }
    });
    setGallery(loadGallery());
    setOrders(loadOrders());
    setAdminPhones(loadAdminPhones());
    try {
      const rawMeta = localStorage.getItem("ankur_subtype_meta_v1");
      if (rawMeta) setSubMeta(JSON.parse(rawMeta));
    } catch {}
    supabase
      .from("team_members")
      .select("id, name, email")
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (data) {
          setAdminMembers(
            data.map((m) => ({
              id: m.id,
              name: m.name,
              email: m.email || "",
            }))
          );
        }
      });
  }, []);

  const showToast = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(""), 3000);
    const entry = {
      id: `act-${Date.now()}`,
      text: msg,
      actor: "Admin (anujsingh1983@gmail.com)",
      time: new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    };
    setActivityLogs((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      try {
        localStorage.setItem("ankur_admin_activity_v1", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const playAudioAlert = (productName: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `Ankur Paints AI Alert. ${productName} stock is below minimum level.`
    );
    utterance.rate = 0.95;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const saveSubMeta = (
    next: Record<
      string,
      {
        min: number;
        brands: { id: string; name: string; qty: number; min: number }[];
      }
    >
  ) => {
    setSubMeta(next);
    try {
      localStorage.setItem("ankur_subtype_meta_v1", JSON.stringify(next));
    } catch {}
  };

  const getEffectiveStock = (p: Product) => {
    const vals = Object.values(p.prices || {});
    if (vals.length > 0) {
      const sum = vals.reduce((acc, v) => acc + (Number(v) || 0), 0);
      if (sum > 0) return sum;
    }
    return p.stock ?? 0;
  };

  const getMinStock = (p: Product) =>
    p.minStock ?? Math.ceil((p.maxStock ?? 100) * 0.25);

  const isLowStock = (p: Product) => {
    return getEffectiveStock(p) < getMinStock(p);
  };

  const lowStockProducts = products.filter(isLowStock);
  const inStockCount = products.length - lowStockProducts.length;
  const pendingOrdersCount = orders.filter((o) => o.status === "Pending").length;
  const totalNotifications = pendingOrdersCount;

  const updateProductStock = (productId: string, nextStock: number) => {
    const clamped = Math.max(0, nextStock);
    const updated = products.map((p) => {
      if (p.id !== productId) return p;
      const updatedProduct = { ...p, stock: clamped };
      if (isLowStock(updatedProduct) && !alertedIdsRef.current.has(p.id)) {
        alertedIdsRef.current.add(p.id);
        playAudioAlert(p.name);
      } else if (!isLowStock(updatedProduct)) {
        alertedIdsRef.current.delete(p.id);
      }
      return updatedProduct;
    });
    setProducts(updated);
    saveProducts(updated);
    const changed = updated.find((p) => p.id === productId);
    if (changed) upsertProduct(changed);
  };

  const updateMinStock = (productId: string, nextMin: number) => {
    const clamped = Math.max(0, nextMin);
    const updated = products.map((p) =>
      p.id === productId ? { ...p, minStock: clamped } : p
    );
    setProducts(updated);
    saveProducts(updated);
    const changed = updated.find((p) => p.id === productId);
    if (changed) upsertProduct(changed);
  };

  const getWhatsAppAlertUrl = (phone: string, items: Product[]) => {
    const cleanPhone = phone.replace(/\D/g, "");
    const listText = items
      .map(
        (p) =>
          `- ${p.name}: ${p.stock ?? 0} units left (Min 25%: ${getMinStock(p)})`
      )
      .join("\n");
    const message = encodeURIComponent(
      `Ankur Paints AI — Low Stock Alert (Below 25%):\n${listText}`
    );
    return `https://wa.me/${cleanPhone}?text=${message}`;
  };

  const handlePriceChange = (productId: string, size: string, value: string) => {
    const num = Math.max(0, parseInt(value || "0", 10));
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, prices: { ...p.prices, [size]: num } } : p
      )
    );
  };

  const handleAddLiterSize = (productId: string) => {
    const label = prompt("Enter new pack size (e.g. 5L, 500ml):");
    if (!label || !label.trim()) return;
    const clean = label.trim();
    const updated = products.map((p) =>
      p.id === productId
        ? { ...p, prices: { ...p.prices, [clean]: p.prices[clean] ?? 500 } }
        : p
    );
    setProducts(updated);
    saveProducts(updated);
    showToast(`Added ${clean} pack size.`);
  };

  const handleRemoveLiterSize = (productId: string, size: string) => {
    const updated = products.map((p) => {
      if (p.id !== productId) return p;
      const copy = { ...p.prices };
      if (Object.keys(copy).length <= 1) return p;
      delete copy[size];
      return { ...p, prices: copy };
    });
    setProducts(updated);
    saveProducts(updated);
    const changed = updated.find((p) => p.id === productId);
    if (changed) upsertProduct(changed);
  };

  const handleProductPhotoUpload = (
    productId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const updated = products.map((p) =>
        p.id === productId ? { ...p, image: dataUrl } : p
      );
      setProducts(updated);
      saveProducts(updated);
      showToast("Product photo updated.");
    };
    reader.readAsDataURL(file);
  };

  const handleNewProductPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setNewProdImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;

    const created: Product = {
      id: `prod-${Date.now()}`,
      name: newProdName.trim(),
      category: newProdCategory,
      finish: newProdFinish.trim().toUpperCase() || "PREMIUM",
      image: newProdImage,
      features: ["Superior Coverage", "Long Lasting"],
      stock: 50,
      maxStock: 100,
      prices: newProdPrices,
    };

    const updated = [created, ...products];
    setProducts(updated);
    saveProducts(updated);
    setNewProdName("");
    setShowAddProduct(false);
    showToast("New product added to Catalog & Inventory.");
  };

  const handleSaveAllProducts = async () => {
    saveProducts(products);
    await Promise.all(products.map((p) => upsertProduct(p)));
    showToast("All product prices saved.");
  };

  const handleDeleteProduct = async (productId: string) => {
    const updated = products.filter((p) => p.id !== productId);
    setProducts(updated);
    saveProducts(updated);
    await deleteProductById(productId);
    showToast("Product deleted.");
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const newItem: GalleryPhoto = {
          id: `g-${Date.now()}-${idx}`,
          title: newTitle.trim() || file.name.replace(/\.[^/.]+$/, ""),
          category: newCategory,
          image: dataUrl,
          uploadedAt: new Date().toISOString().split("T")[0],
        };
        setGallery((prev) => {
          const updated = [newItem, ...prev];
          saveGallery(updated);
          return updated;
        });
      };
      reader.readAsDataURL(file);
    });

    setNewTitle("");
    showToast("Gallery photos uploaded.");
  };

  const handleDeleteGallery = (id: string) => {
    const updated = gallery.filter((g) => g.id !== id);
    setGallery(updated);
    saveGallery(updated);
    showToast("Gallery photo removed.");
  };

  const handleOrderStatus = (orderId: string, status: Order["status"]) => {
    const updated = orders.map((o) =>
      o.id === orderId ? { ...o, status } : o
    );
    setOrders(updated);
    saveOrders(updated);
    showToast(`Order updated to ${status}.`);
  };

  const handleDeleteOrder = (orderId: string) => {
    const updated = orders.filter((o) => o.id !== orderId);
    setOrders(updated);
    saveOrders(updated);
    showToast("Order removed.");
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newMemberEmail.trim().toLowerCase();
    const cleanName = newMemberName.trim();
    if (!cleanEmail || !cleanName) return;

    const id = `tm-${Date.now()}`;
    await supabase.from("team_members").insert({
      id,
      name: cleanName,
      phone: cleanEmail,
      email: cleanEmail,
    });

    setAdminMembers((prev) => [...prev, { id, name: cleanName, email: cleanEmail }]);
    setNewMemberName("");
    setNewMemberEmail("");
    showToast(`Added admin member: ${cleanName} (${cleanEmail})`);
  };

  const handleRemoveMember = async (id: string) => {
    await supabase.from("team_members").delete().eq("id", id);
    setAdminMembers((prev) => prev.filter((m) => m.id !== id));
    showToast("Admin member removed.");
  };

  const navItems: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "products", label: "Products & Prices", icon: Package },
    { id: "gallery", label: "Gallery", icon: ImageIcon },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row"
      onTouchStart={(e) => {
        if (window.scrollY === 0) pullStartYRef.current = e.touches[0].clientY;
      }}
      onTouchEnd={(e) => {
        if (pullStartYRef.current !== null && window.scrollY === 0) {
          const diff = e.changedTouches[0].clientY - pullStartYRef.current;
          if (diff > 80) handleRefresh();
        }
        pullStartYRef.current = null;
      }}
    >
      {/* Left Sidebar */}
      <aside className="w-full md:w-64 bg-[#0B132B] text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-white/10 flex items-center justify-between md:justify-center">
            <div className="bg-white rounded-xl px-3 py-2 shadow-sm">
              <Image
                src="/branding/ankur_logo_clean.png"
                alt="Ankur Paints"
                width={160}
                height={52}
                unoptimized={true}
                className="h-9 w-auto object-contain"
              />
            </div>
          </div>

          <nav className="p-4 space-y-1.5 flex md:flex-col overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#2563EB] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === "orders" && pendingOrdersCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#E8501E] text-white text-[10px]">
                      {pendingOrdersCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 hidden md:block space-y-1.5">
          <button
            onClick={onBackToSite}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Website</span>
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Ankur Paints
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Smart Stock Manager
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() =>
                setActiveTab(pendingOrdersCount > 0 ? "orders" : "dashboard")
              }
              className="relative p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Notifications (Orders & Low Stock)"
            >
              <Bell className="w-4 h-4" />
              {totalNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalNotifications}
                </span>
              )}
            </button>
            <button
              onClick={onLogout}
              className="md:hidden px-3 py-1.5 rounded-lg bg-red-50 text-xs font-bold text-red-600"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="p-6 max-w-5xl w-full mx-auto space-y-6">
          {savedMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{savedMsg}</span>
            </div>
          )}

          {/* TAB 1: DASHBOARD (INVENTORY MANAGEMENT) */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* 3 Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-5 flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-slate-900">
                      {products.length}
                    </div>
                    <div className="text-xs font-semibold text-slate-600">
                      Total Products
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-5 flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-slate-900">
                      {inStockCount}
                    </div>
                    <div className="text-xs font-semibold text-slate-600">
                      In Stock
                    </div>
                  </div>
                </div>

                <div className="bg-red-50/70 border border-red-100 rounded-2xl p-5 flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-red-700">
                      {lowStockProducts.length}
                    </div>
                    <div className="text-xs font-semibold text-slate-600">
                      Low Stock
                    </div>
                  </div>
                </div>
              </div>

              {/* Ankur Paints AI Low Stock Alert Banner */}
              {lowStockProducts.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full bg-white border border-red-200 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                        <Image
                          src="/branding/ankur_logo_clean.png"
                          alt="Ankur Paints AI"
                          width={40}
                          height={40}
                          unoptimized={true}
                          className="w-full h-auto object-contain"
                        />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-red-800">
                          Ankur Paints AI — Low Stock Alert
                        </h3>
                        <p className="text-xs text-red-700 font-medium mt-0.5">
                          {lowStockProducts.map((p) => p.name).join(", ")} —
                          stock is below minimum stock.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        playAudioAlert(
                          lowStockProducts.map((p) => p.name).join(", ")
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-red-200 text-red-700 hover:bg-red-100 text-xs font-bold cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Audio Alert</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Full-width Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={dashboardSearch}
                  onChange={(e) => setDashboardSearch(e.target.value)}
                  placeholder="Search main product, sub-type (e.g. 20 Ltr., 1 Kg), or brand (e.g. Asian Paints, Ankur)..."
                  className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] shadow-xs"
                />
                {dashboardSearch.trim() && (
                  <button
                    type="button"
                    onClick={() => setDashboardSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Inventory Table with Manual Input + Plus/Minus */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-4">S.No.</th>
                        <th className="py-3.5 px-4">Product Name</th>
                        <th className="py-3.5 px-4">Quantity</th>
                        <th className="py-3.5 px-4">Minimum Stock</th>
                        <th className="py-3.5 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {products
                        .filter((p) => {
                          const q = dashboardSearch.trim().toLowerCase();
                          if (!q) return true;
                          if (
                            p.name.toLowerCase().includes(q) ||
                            (p.category || "").toLowerCase().includes(q)
                          ) {
                            return true;
                          }
                          const subKeys = Object.keys(p.prices || {});
                          if (subKeys.some((w) => w.toLowerCase().includes(q))) {
                            return true;
                          }
                          return subKeys.some((w) => {
                            const m = subMeta[`${p.id}_${w}`];
                            return m?.brands?.some((b) =>
                              b.name.toLowerCase().includes(q)
                            );
                          });
                        })
                        .map((p, idx) => {
                        const minStock = getMinStock(p);
                        const low = isLowStock(p);
                        const qSearch = dashboardSearch.trim().toLowerCase();
                        const hasSubMatch =
                          qSearch.length > 0 &&
                          Object.keys(p.prices || {}).some(
                            (w) =>
                              w.toLowerCase().includes(qSearch) ||
                              subMeta[`${p.id}_${w}`]?.brands?.some((b) =>
                                b.name.toLowerCase().includes(qSearch)
                              )
                          );
                        const isExpanded =
                          expandedProductId === p.id || hasSubMatch;
                        const subTypes = Object.entries(p.prices || {});
                        return (
                          <React.Fragment key={p.id}>
                            <tr className="hover:bg-slate-50/70">
                              <td className="py-3.5 px-4 font-bold text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedProductId(isExpanded ? null : p.id)
                                  }
                                  className="inline-flex items-center gap-2 font-bold text-slate-900 hover:text-[#2563EB] transition-colors cursor-pointer text-left"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4 text-[#2563EB] shrink-0" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                                  )}
                                  <span>{p.name}</span>
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    ({subTypes.length})
                                  </span>
                                </button>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="inline-flex items-center gap-1 border border-slate-200 rounded-lg bg-slate-50 px-1.5 py-1">
                                  <button
                                    onClick={() =>
                                      updateProductStock(p.id, getEffectiveStock(p) - 5)
                                    }
                                    className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                                    title="Decrease by 5"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    value={getEffectiveStock(p)}
                                    onChange={(e) =>
                                      updateProductStock(
                                        p.id,
                                        parseInt(e.target.value || "0", 10)
                                      )
                                    }
                                    className="w-16 text-center text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded py-0.5 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                  />
                                  <button
                                    onClick={() =>
                                      updateProductStock(p.id, getEffectiveStock(p) + 5)
                                    }
                                    className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                                    title="Increase by 5"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-600">
                                <input
                                  type="number"
                                  min={0}
                                  value={minStock}
                                  onChange={(e) =>
                                    updateMinStock(
                                      p.id,
                                      parseInt(e.target.value || "0", 10)
                                    )
                                  }
                                  className="w-16 text-center text-xs font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg py-1 focus:outline-none focus:ring-1 focus:ring-slate-900"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                {low ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold">
                                    <span className="w-2 h-2 rounded-full bg-red-600" />
                                    Low Stock
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                                    OK
                                  </span>
                                )}
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="bg-slate-50/90">
                                <td colSpan={5} className="px-6 py-4">
                                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                      <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                                        {p.name} — Sub-Types & Pack Quantities
                                      </span>
                                      <form
                                        onSubmit={async (e) => {
                                          e.preventDefault();
                                          const w = newSubWeight.trim();
                                          if (!w) return;
                                          const q = Math.max(0, parseInt(newSubQty || "0", 10));
                                          const updatedProduct = {
                                            ...p,
                                            prices: { ...p.prices, [w]: q },
                                          };
                                          const updatedList = products.map((item) =>
                                            item.id === p.id ? updatedProduct : item
                                          );
                                          setProducts(updatedList);
                                          saveProducts(updatedList);
                                          await upsertProduct(updatedProduct);
                                          setNewSubWeight("");
                                          setNewSubQty("0");
                                          showToast(`Added ${w} to ${p.name}`);
                                        }}
                                        className="flex items-center gap-2"
                                      >
                                        <input
                                          type="text"
                                          required
                                          value={newSubWeight}
                                          onChange={(e) => setNewSubWeight(e.target.value)}
                                          placeholder="Weight (e.g. 10 Kg)"
                                          className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-slate-900"
                                        />
                                        <input
                                          type="number"
                                          min={0}
                                          value={newSubQty}
                                          onChange={(e) => setNewSubQty(e.target.value)}
                                          placeholder="Qty"
                                          className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-slate-900"
                                        />
                                        <button
                                          type="submit"
                                          className="px-3 py-1.5 rounded-lg bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                                        >
                                          + Add Sub-Type
                                        </button>
                                      </form>
                                    </div>

                                    {subTypes.length === 0 ? (
                                      <p className="text-xs text-slate-400">
                                        No sub-types yet. Add one above.
                                      </p>
                                    ) : (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {subTypes.map(([weight, qtyVal]) => {
                                          const metaKey = `${p.id}_${weight}`;
                                          const meta = subMeta[metaKey] || { min: 25, brands: [] };
                                          const isSubLow = (Number(qtyVal) || 0) < meta.min;
                                          const draft = brandDrafts[metaKey] || {
                                            name: "",
                                            qty: "0",
                                            min: "25",
                                          };

                                          return (
                                            <div
                                              key={weight}
                                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                                            >
                                              <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                  <span className="text-xs font-extrabold text-slate-900">
                                                    {weight}
                                                  </span>
                                                  <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                      isSubLow
                                                        ? "bg-red-100 text-red-700"
                                                        : "bg-emerald-100 text-emerald-700"
                                                    }`}
                                                  >
                                                    {isSubLow ? "Low" : "OK"}
                                                  </span>
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                  <span className="text-[10px] text-slate-500 font-bold">Qty</span>
                                                  <input
                                                    type="number"
                                                    min={0}
                                                    value={qtyVal}
                                                    onChange={async (e) => {
                                                      const nextVal = Math.max(
                                                        0,
                                                        parseInt(e.target.value || "0", 10)
                                                      );
                                                      const updatedProduct = {
                                                        ...p,
                                                        prices: { ...p.prices, [weight]: nextVal },
                                                      };
                                                      const updatedList = products.map((item) =>
                                                        item.id === p.id ? updatedProduct : item
                                                      );
                                                      setProducts(updatedList);
                                                      saveProducts(updatedList);
                                                      await upsertProduct(updatedProduct);
                                                    }}
                                                    className="w-14 text-center text-xs font-bold bg-white border border-slate-200 rounded py-1"
                                                  />
                                                  <span className="text-[10px] text-slate-500 font-bold">Min</span>
                                                  <input
                                                    type="number"
                                                    min={0}
                                                    value={meta.min}
                                                    onChange={(e) => {
                                                      const nextMin = Math.max(
                                                        0,
                                                        parseInt(e.target.value || "0", 10)
                                                      );
                                                      saveSubMeta({
                                                        ...subMeta,
                                                        [metaKey]: { ...meta, min: nextMin },
                                                      });
                                                    }}
                                                    className="w-12 text-center text-xs font-bold bg-white border border-slate-200 rounded py-1"
                                                  />
                                                  <button
                                                    type="button"
                                                    onClick={async () => {
                                                      const copy = { ...p.prices };
                                                      delete copy[weight];
                                                      const updatedProduct = { ...p, prices: copy };
                                                      const updatedList = products.map((item) =>
                                                        item.id === p.id ? updatedProduct : item
                                                      );
                                                      setProducts(updatedList);
                                                      saveProducts(updatedList);
                                                      await upsertProduct(updatedProduct);
                                                    }}
                                                    className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                                                    title="Remove Sub-Type"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                  </button>
                                                </div>
                                              </div>

                                              {/* Brands Dropdown */}
                                              <div className="pt-2 border-t border-slate-200/70">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setOpenBrandDropdowns((prev) => ({
                                                      ...prev,
                                                      [metaKey]: !prev[metaKey],
                                                    }))
                                                  }
                                                  className="w-full flex items-center justify-between text-[11px] font-bold text-slate-700 hover:text-[#2563EB] py-1 cursor-pointer"
                                                >
                                                  <span>
                                                    Brands ({meta.brands.length})
                                                  </span>
                                                  <ChevronDown
                                                    className={`w-3.5 h-3.5 transition-transform ${
                                                      openBrandDropdowns[metaKey] ||
                                                      (qSearch.length > 0 &&
                                                        meta.brands.some((b) =>
                                                          b.name
                                                            .toLowerCase()
                                                            .includes(qSearch)
                                                        ))
                                                        ? "rotate-180 text-[#2563EB]"
                                                        : "text-slate-400"
                                                    }`}
                                                  />
                                                </button>

                                                {(openBrandDropdowns[metaKey] ||
                                                  (qSearch.length > 0 &&
                                                    meta.brands.some((b) =>
                                                      b.name
                                                        .toLowerCase()
                                                        .includes(qSearch)
                                                    ))) && (
                                                  <div className="mt-2 space-y-1.5">
                                                    {meta.brands.map((b) => {
                                                      const bLow = b.qty < b.min;
                                                      return (
                                                        <div
                                                          key={b.id}
                                                          className="flex items-center justify-between gap-2 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-200"
                                                        >
                                                          <span className="font-bold text-slate-800 truncate">
                                                            {b.name}
                                                          </span>
                                                          <div className="flex items-center gap-1.5 shrink-0">
                                                            <span className="text-slate-500">Qty:</span>
                                                            <input
                                                              type="number"
                                                              min={0}
                                                              value={b.qty}
                                                              onChange={async (e) => {
                                                                const nextQty = Math.max(
                                                                  0,
                                                                  parseInt(e.target.value || "0", 10)
                                                                );
                                                                const nextBrands = meta.brands.map((x) =>
                                                                  x.id === b.id ? { ...x, qty: nextQty } : x
                                                                );
                                                                saveSubMeta({
                                                                  ...subMeta,
                                                                  [metaKey]: { ...meta, brands: nextBrands },
                                                                });
                                                                const brandSum = nextBrands.reduce(
                                                                  (s, x) => s + (Number(x.qty) || 0),
                                                                  0
                                                                );
                                                                const updatedProduct = {
                                                                  ...p,
                                                                  prices: { ...p.prices, [weight]: brandSum },
                                                                };
                                                                const updatedList = products.map((item) =>
                                                                  item.id === p.id ? updatedProduct : item
                                                                );
                                                                setProducts(updatedList);
                                                                saveProducts(updatedList);
                                                                await upsertProduct(updatedProduct);
                                                              }}
                                                              className="w-12 text-center text-[11px] font-bold bg-slate-50 border border-slate-200 rounded py-0.5"
                                                            />
                                                            <span className="text-slate-400">Min: {b.min}</span>
                                                            <span
                                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                                bLow
                                                                  ? "bg-red-100 text-red-700"
                                                                  : "bg-emerald-100 text-emerald-700"
                                                              }`}
                                                            >
                                                              {bLow ? "Low" : "OK"}
                                                            </span>
                                                            <button
                                                              type="button"
                                                              onClick={async () => {
                                                                const nextBrands = meta.brands.filter(
                                                                  (x) => x.id !== b.id
                                                                );
                                                                saveSubMeta({
                                                                  ...subMeta,
                                                                  [metaKey]: {
                                                                    ...meta,
                                                                    brands: nextBrands,
                                                                  },
                                                                });
                                                                if (nextBrands.length > 0) {
                                                                  const brandSum = nextBrands.reduce(
                                                                    (s, x) => s + (Number(x.qty) || 0),
                                                                    0
                                                                  );
                                                                  const updatedProduct = {
                                                                    ...p,
                                                                    prices: { ...p.prices, [weight]: brandSum },
                                                                  };
                                                                  const updatedList = products.map((item) =>
                                                                    item.id === p.id ? updatedProduct : item
                                                                  );
                                                                  setProducts(updatedList);
                                                                  saveProducts(updatedList);
                                                                  await upsertProduct(updatedProduct);
                                                                }
                                                              }}
                                                              className="text-red-500 hover:text-red-700 font-bold cursor-pointer"
                                                            >
                                                              ×
                                                            </button>
                                                          </div>
                                                        </div>
                                                      );
                                                    })}

                                                    <div className="flex items-center gap-1.5">
                                                      <input
                                                        type="text"
                                                        list={`brands-${metaKey}`}
                                                        value={draft.name}
                                                        onChange={(e) =>
                                                          setBrandDrafts({
                                                            ...brandDrafts,
                                                            [metaKey]: { ...draft, name: e.target.value },
                                                          })
                                                        }
                                                        placeholder="Brand (e.g. Ankur)"
                                                        className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 bg-white text-[11px]"
                                                      />
                                                      <datalist id={`brands-${metaKey}`}>
                                                        <option value="Ankur Paints" />
                                                        <option value="Asian Paints" />
                                                        <option value="Birla White" />
                                                        <option value="Berger" />
                                                        <option value="Nerolac" />
                                                      </datalist>
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        value={draft.qty}
                                                        onChange={(e) =>
                                                          setBrandDrafts({
                                                            ...brandDrafts,
                                                            [metaKey]: { ...draft, qty: e.target.value },
                                                          })
                                                        }
                                                        placeholder="Qty"
                                                        className="w-12 px-1.5 py-1 rounded border border-slate-200 bg-white text-[11px] text-center"
                                                      />
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        value={draft.min}
                                                        onChange={(e) =>
                                                          setBrandDrafts({
                                                            ...brandDrafts,
                                                            [metaKey]: { ...draft, min: e.target.value },
                                                          })
                                                        }
                                                        placeholder="Min"
                                                        className="w-12 px-1.5 py-1 rounded border border-slate-200 bg-white text-[11px] text-center"
                                                      />
                                                      <button
                                                        type="button"
                                                        onClick={async () => {
                                                          if (!draft.name.trim()) return;
                                                          const nextBrand = {
                                                            id: `br-${Date.now()}`,
                                                            name: draft.name.trim(),
                                                            qty: Math.max(0, parseInt(draft.qty || "0", 10)),
                                                            min: Math.max(0, parseInt(draft.min || "25", 10)),
                                                          };
                                                          const nextBrands = [...meta.brands, nextBrand];
                                                          saveSubMeta({
                                                            ...subMeta,
                                                            [metaKey]: {
                                                              ...meta,
                                                              brands: nextBrands,
                                                            },
                                                          });
                                                          setBrandDrafts({
                                                            ...brandDrafts,
                                                            [metaKey]: { name: "", qty: "0", min: "25" },
                                                          });
                                                          const brandSum = nextBrands.reduce(
                                                            (s, x) => s + (Number(x.qty) || 0),
                                                            0
                                                          );
                                                          const updatedProduct = {
                                                            ...p,
                                                            prices: { ...p.prices, [weight]: brandSum },
                                                          };
                                                          const updatedList = products.map((item) =>
                                                            item.id === p.id ? updatedProduct : item
                                                          );
                                                          setProducts(updatedList);
                                                          saveProducts(updatedList);
                                                          await upsertProduct(updatedProduct);
                                                        }}
                                                        className="px-2 py-1 rounded bg-[#0B132B] text-white text-[10px] font-bold cursor-pointer shrink-0"
                                                      >
                                                        + Brand
                                                      </button>
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS & PRICING */}
          {activeTab === "products" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Product Prices & Photos
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#004B87] border border-blue-100 text-xs font-extrabold">
                      Total: {products.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Add products, edit liter sizes, or upload photos. Updates
                    reflect in User Catalog immediately.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowAddProduct((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Product</span>
                  </button>
                  <button
                    onClick={handleSaveAllProducts}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E8501E] hover:bg-[#d14315] text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save All Prices</span>
                  </button>
                </div>
              </div>

              {/* Add New Product Form */}
              {showAddProduct && (
                <form
                  onSubmit={handleCreateProduct}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm"
                >
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Add New Product
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder="Product Name"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                    <select
                      value={newProdCategory}
                      onChange={(e) =>
                        setNewProdCategory(
                          e.target.value as Product["category"]
                        )
                      }
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      <option value="Interior Emulsion">Interior Emulsion</option>
                      <option value="Exterior Emulsion">Exterior Emulsion</option>
                      <option value="Damp Proof">Damp Proof</option>
                      <option value="Wall Paint">Wall Paint</option>
                      <option value="Primers">Primers</option>
                    </select>
                    <input
                      type="text"
                      value={newProdFinish}
                      onChange={(e) => setNewProdFinish(e.target.value)}
                      placeholder="Finish (e.g. SMOOTH SILK)"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.entries(newProdPrices).map(([size, val]) => (
                      <div key={size}>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">
                          {size} Price (₹)
                        </label>
                        <input
                          type="number"
                          value={val}
                          onChange={(e) =>
                            setNewProdPrices((prev) => ({
                              ...prev,
                              [size]: Math.max(0, parseInt(e.target.value || "0", 10)),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleNewProductPhoto}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Take Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleNewProductPhoto}
                      />
                    </label>
                    <button
                      type="submit"
                      className="ml-auto px-5 py-2 rounded-xl bg-[#E8501E] hover:bg-[#d14315] text-white text-xs font-bold cursor-pointer"
                    >
                      Save Product
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row gap-4 items-start"
                  >
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <div className="relative w-24 h-24 bg-slate-50 rounded-xl border border-slate-100 overflow-hidden">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          unoptimized={true}
                          className="object-contain p-2"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleProductPhotoUpload(product.id, e)
                            }
                          />
                        </label>
                        <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer">
                          <Camera className="w-3 h-3" />
                          <span>Camera</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(e) =>
                              handleProductPhotoUpload(product.id, e)
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            {product.category}
                          </span>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {product.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAddLiterSize(product.id)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            + Pack Size
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {Object.keys(product.prices).map((size) => (
                          <div key={size} className="relative">
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[10px] font-bold text-slate-500">
                                {size} (₹)
                              </label>
                              {Object.keys(product.prices).length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveLiterSize(product.id, size)
                                  }
                                  className="text-[10px] text-red-500 hover:text-red-700 font-bold cursor-pointer"
                                  title="Remove size"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                            <input
                              type="number"
                              value={product.prices[size]}
                              onChange={(e) =>
                                handlePriceChange(
                                  product.id,
                                  size,
                                  e.target.value
                                )
                              }
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: GALLERY */}
          {activeTab === "gallery" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Gallery Manager
                </h2>
                <p className="text-xs text-slate-500">
                  Upload or capture photos to showcase in the User Gallery.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row items-center gap-3">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Photo Title (optional)"
                  className="w-full sm:flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full sm:w-40 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="Interior">Interior</option>
                  <option value="Exterior">Exterior</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Wood Coating">Wood Coating</option>
                </select>
                <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0">
                  <Upload className="w-4 h-4" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleGalleryUpload}
                  />
                </label>
                <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer shrink-0">
                  <Camera className="w-4 h-4" />
                  <span>Camera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleGalleryUpload}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {gallery.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
                  >
                    <div className="relative aspect-[4/3] w-full bg-slate-100">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        unoptimized={true}
                        className="object-cover"
                      />
                      <button
                        onClick={() => handleDeleteGallery(item.id)}
                        className="absolute top-3 right-3 p-2 rounded-full bg-black/65 hover:bg-red-600 text-white transition-colors cursor-pointer"
                        title="Delete Photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-4 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {item.title}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                        {item.category}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Customer Orders
                </h2>
                <p className="text-xs text-slate-500">
                  See who ordered, delivery address, and update order status.
                </p>
              </div>

              {orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  No customer orders yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-extrabold text-slate-900">
                            {ord.customerName}
                          </span>
                          <p className="text-xs text-slate-600 font-medium mt-0.5">
                            {ord.customerEmail} • Phone: {ord.phone} • Address:{" "}
                            {ord.address}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              handleOrderStatus(
                                ord.id,
                                e.target.value as Order["status"]
                              )
                            }
                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Dispatched">Dispatched</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                          <button
                            onClick={() => handleDeleteOrder(ord.id)}
                            className="p-2 rounded-xl text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete Order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-slate-700 space-y-1 pt-2 border-t border-slate-100">
                        {ord.items.map((it, i) => (
                          <div key={i} className="flex justify-between">
                            <span>
                              {it.name} ({it.packSize}) × {it.quantity}
                            </span>
                            <span className="font-bold">
                              ₹{(it.price * it.quantity).toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-slate-100">
                        <span>Total</span>
                        <span>₹{ord.total.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: SETTINGS (MULTIPLE ALERT NUMBERS + ACTIVITY HISTORY) */}
          {activeTab === "settings" && (
            <div className="max-w-2xl space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Team Members (Admin Access)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add team member name and Gmail so they can log in to Admin via Email OTP.
                  </p>
                </div>

                <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Name (e.g. Rajesh)"
                    className="sm:w-44 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <input
                    type="email"
                    required
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="Gmail (e.g. rajesh@gmail.com)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    + Add Member
                  </button>
                </form>

                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs font-bold text-slate-800">
                    <span>Primary Admin — anujsingh1983@gmail.com</span>
                    <span className="text-[10px] text-[#004B87] uppercase">Owner</span>
                  </div>
                  {adminMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                    >
                      <span>
                        {m.name} — {m.email}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.id)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => playAudioAlert("EPIC Coat Exterior Emulsion")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Test Audio Alert</span>
                  </button>
                </div>
              </div>

              {/* Activity History */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Activity History
                    </h3>
                    <p className="text-xs text-slate-500">
                      Recent changes made in the Admin panel.
                    </p>
                  </div>
                  {activityLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivityLogs([]);
                        localStorage.removeItem("ankur_admin_activity_v1");
                      }}
                      className="text-xs font-bold text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {activityLogs.length === 0 ? (
                  <p className="text-xs text-slate-400">No recent activity.</p>
                ) : (
                  <div className="space-y-2">
                    {activityLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-800 block">{log.text}</span>
                          <span className="text-[11px] text-slate-500">
                            {log.actor ? `By: ${log.actor} • ` : ""}
                            {log.time}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = activityLogs.filter((l) => l.id !== log.id);
                            setActivityLogs(next);
                            localStorage.setItem("ankur_admin_activity_v1", JSON.stringify(next));
                          }}
                          className="text-red-500 hover:text-red-700 font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
