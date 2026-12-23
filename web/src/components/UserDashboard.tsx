"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ShoppingCart,
  Package,
  User as UserIcon,
  Image as ImageIcon,
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  LogOut,
  ArrowLeft,
  MapPin,
  Pencil,
  Camera,
  Upload,
} from "lucide-react";
import {
  Product,
  GalleryPhoto,
  CartItem,
  Order,
  loadProducts,
  loadGallery,
  loadOrders,
  saveOrders,
} from "@/lib/store";

interface UserDashboardProps {
  user: { name: string; email: string; avatar: string; role?: string };
  onLogout: () => void;
  onBackToSite: () => void;
}

type Tab = "catalog" | "cart" | "gallery" | "profile";

export const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<Tab>("catalog");
  const [products, setProducts] = useState<Product[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [selectedCategory, setSelectedCategory] = useState<string>("All Products");
  const [searchQuery, setSearchQuery] = useState("");
  const [packSelections, setPackSelections] = useState<Record<string, string>>({});
  const [qtySelections, setQtySelections] = useState<Record<string, number>>({});

  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [locating, setLocating] = useState(false);
  const [orderPlacedSuccess, setOrderPlacedSuccess] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [bgIdx, setBgIdx] = useState(0);

  const greetingBgs = [
    "/branding/greeting_bg_1.jpg",
    "/branding/greeting_bg_2.png",
    "/branding/greeting_bg_3.jpg",
    "/branding/greeting_bg_4.jpg",
  ];

  useEffect(() => {
    const syncAll = () => {
      setProducts(loadProducts());
      setGallery(loadGallery());
      setOrders(loadOrders());
      try {
        const savedPhoto = localStorage.getItem(`ankur_profile_photo_${user.email}`);
        if (savedPhoto) setProfilePhoto(savedPhoto);
      } catch {}
    };
    syncAll();
    window.addEventListener("storage", syncAll);
    return () => window.removeEventListener("storage", syncAll);
  }, [user.email]);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIdx((prev) => (prev + 1) % greetingBgs.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [greetingBgs.length]);

  const categories = [
    "All Products",
    "Interior Emulsion",
    "Exterior Emulsion",
    "Damp Proof",
    "Wall Paint",
    "Primers",
  ];

  const filteredProducts = products.filter((p) => {
    const matchesCat =
      selectedCategory === "All Products" || p.category === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getPackSize = (product: Product): string => {
    const keys = Object.keys(product.prices);
    const selected = packSelections[product.id];
    if (selected && product.prices[selected] !== undefined) return selected;
    if (product.prices["10L"] !== undefined) return "10L";
    return keys[0] || "1L";
  };

  const getQty = (id: string): number => qtySelections[id] || 1;

  const handleAddToCart = (product: Product) => {
    const packSize = getPackSize(product);
    const qty = getQty(product.id);
    const price = product.prices[packSize] ?? 0;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && item.packSize === packSize
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id && item.packSize === packSize
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          image: product.image,
          packSize,
          price,
          quantity: qty,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, packSize: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.packSize === packSize
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const newOrder: Order = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      customerName: user.name,
      customerEmail: user.email,
      phone: phone.trim(),
      address: address.trim(),
      items: cart,
      total: cartTotal,
      status: "Pending",
      createdAt: new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    };

    const updatedOrders = [newOrder, ...orders];
    setOrders(updatedOrders);
    saveOrders(updatedOrders);
    setCart([]);
    setPhone("");
    setAddress("");
    setOrderPlacedSuccess(true);
    setTimeout(() => setOrderPlacedSuccess(false), 4000);
  };

  const myOrders = orders.filter((o) => o.customerEmail === user.email);

  const handleDeleteOrder = (orderId: string) => {
    const updated = orders.filter((o) => o.id !== orderId);
    setOrders(updated);
    saveOrders(updated);
  };

  const handleUseCurrentLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          setAddress(
            data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
          );
        } catch {
          setAddress(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        alert("Unable to fetch your location. Please enter address manually.");
      }
    );
  };

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Clean Top Bar with Official Ankur Paints Logo */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToSite}
              className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Back to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Image
              src="/branding/ankur_logo_clean.png"
              alt="Ankur Paints"
              width={180}
              height={58}
              unoptimized={true}
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setActiveTab("catalog")}
              className={`px-3 sm:px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === "catalog"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Catalog
            </button>

            <button
              onClick={() => setActiveTab("cart")}
              className={`relative flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === "cart"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Cart & Orders</span>
              {cartCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#E8501E] text-white text-[10px] leading-none">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("gallery")}
              className={`flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === "gallery"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gallery</span>
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === "profile"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Profile</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Stylish Animated Photo Background Greeting Banner */}
        <div className="relative mb-8 rounded-3xl overflow-hidden bg-slate-900 text-white p-7 sm:p-10 shadow-xl border border-slate-200/20 min-h-[200px] flex items-center">
          {/* Auto-Rotating Background Photos */}
          {greetingBgs.map((src, idx) => (
            <div
              key={src}
              className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
                bgIdx === idx ? "opacity-100 scale-105" : "opacity-0 scale-100"
              }`}
            >
              <Image
                src={src}
                alt="Ankur Paints Interior"
                fill
                unoptimized={true}
                priority={idx === 0}
                className="object-cover object-center"
              />
            </div>
          ))}

          {/* Dark Scrim for Crisp Text Readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/30 pointer-events-none" />

          {/* Greeting Content */}
          <div className="relative z-10 max-w-2xl space-y-2.5">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight drop-shadow-md">
              {getTimeGreeting()},{" "}
              <span className="text-[#FFD100]">{user.name}</span>
            </h2>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl drop-shadow">
              Explore our curated paints, select your pack sizes, and order directly for your dream spaces.
            </p>
          </div>
        </div>

        {/* TAB 1: PRODUCT CATALOG */}
        {activeTab === "catalog" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Product Catalog</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Select pack sizes to view live pricing and add directly to cart.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search paints..."
                  className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-[#0B132B] text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const pack = getPackSize(product);
                const packSizes = Object.keys(product.prices);
                const qty = getQty(product.id);
                const price = product.prices[pack] ?? 0;

                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Badge + Image */}
                      <div className="relative h-44 w-full bg-slate-50 rounded-xl overflow-hidden mb-4 flex items-center justify-center">
                        {product.badge && (
                          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-[#E8501E] text-white text-[10px] font-extrabold uppercase tracking-wider">
                            {product.badge}
                          </span>
                        )}
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          unoptimized={true}
                          className="object-contain p-3"
                        />
                      </div>

                      {/* Finish & Price */}
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          {product.finish}
                        </span>
                        <span className="text-lg font-extrabold text-slate-900">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                      </div>

                      {/* Name */}
                      <h3 className="text-sm font-extrabold text-slate-900 mb-2">
                        {product.name}
                      </h3>

                      {/* Features */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {product.features.map((f) => (
                          <span
                            key={f}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Pack Size & Add to Cart */}
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                          Select Pack Size
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {packSizes.map((size) => (
                            <button
                              key={size}
                              type="button"
                              onClick={() =>
                                setPackSelections((prev) => ({
                                  ...prev,
                                  [product.id]: size,
                                }))
                              }
                              className={`py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                pack === size
                                  ? "bg-[#0B132B] text-white border-[#0B132B]"
                                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                          <button
                            type="button"
                            onClick={() =>
                              setQtySelections((prev) => ({
                                ...prev,
                                [product.id]: Math.max(1, qty - 1),
                              }))
                            }
                            className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold">{qty}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setQtySelections((prev) => ({
                                ...prev,
                                [product.id]: qty + 1,
                              }))
                            }
                            className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-[#E8501E] hover:bg-[#d14315] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                        >
                          + Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: CART & ORDERS */}
        {activeTab === "cart" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Cart Section */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-xl font-extrabold text-slate-900">Your Cart</h2>

              {orderPlacedSuccess && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 text-sm font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Order placed successfully! You can track it in My Orders.</span>
                </div>
              )}

              {cart.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
                  <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">Your cart is empty</p>
                  <button
                    onClick={() => setActiveTab("catalog")}
                    className="px-5 py-2 rounded-full bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={`${item.productId}-${item.packSize}`}
                      className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-4"
                    >
                      <div className="relative w-16 h-16 bg-slate-50 rounded-xl shrink-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          unoptimized={true}
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {item.name}
                        </h4>
                        <p className="text-xs text-slate-500">
                          Pack: <span className="font-bold">{item.packSize}</span> • ₹
                          {item.price.toLocaleString("en-IN")} each
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCartQty(item.productId, item.packSize, -1)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQty(item.productId, item.packSize, 1)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() =>
                            updateCartQty(item.productId, item.packSize, -item.quantity)
                          }
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg ml-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Checkout Form */}
                  <form
                    onSubmit={handlePlaceOrder}
                    className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 mt-4"
                  >
                    <div className="flex items-center justify-between text-base font-extrabold border-b border-slate-100 pb-3">
                      <span>Total Amount</span>
                      <span>₹{cartTotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone Number"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Delivery Address"
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                        <button
                          type="button"
                          onClick={handleUseCurrentLocation}
                          disabled={locating}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#E8501E]" />
                          <span>{locating ? "Locating..." : "Use Current Location"}</span>
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-[#E8501E] hover:bg-[#d14315] text-white text-sm font-bold shadow-sm cursor-pointer"
                    >
                      Place Order (₹{cartTotal.toLocaleString("en-IN")})
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* My Orders History */}
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-xl font-extrabold text-slate-900">My Orders</h2>
              {myOrders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-500 font-medium">No orders placed yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {ord.customerName}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                              ord.status === "Delivered"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : ord.status === "Dispatched"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : ord.status === "Confirmed"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {ord.status}
                          </span>
                          <button
                            onClick={() => handleDeleteOrder(ord.id)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Delete Order"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500">{ord.createdAt}</p>
                      <div className="text-xs text-slate-700 space-y-1 pt-1 border-t border-slate-100">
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
                      <div className="flex justify-between text-xs font-extrabold pt-2 border-t border-slate-100">
                        <span>Total</span>
                        <span>₹{ord.total.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GALLERY */}
        {activeTab === "gallery" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Inspiration Gallery</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Curated spaces and colour finishes uploaded by our team.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {gallery.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all"
                >
                  <div className="relative aspect-[4/3] w-full bg-slate-100">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      unoptimized={true}
                      className="object-cover"
                    />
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

        {/* TAB 4: PROFILE */}
        {activeTab === "profile" && (
          <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-md">
            <div className="h-24 bg-gradient-to-r from-[#0B132B] via-[#1B2A4A] to-[#0B132B] relative" />
            <div className="px-6 sm:px-8 pb-8 text-center -mt-12 relative z-10 space-y-5">
              <div className="relative w-24 h-24 mx-auto">
                <div className="relative w-24 h-24 rounded-full bg-[#004B87] text-white flex items-center justify-center text-3xl font-extrabold shadow-lg ring-4 ring-white overflow-hidden">
                  {profilePhoto ? (
                    <Image
                      src={profilePhoto}
                      alt={user.name}
                      fill
                      unoptimized={true}
                      className="object-cover object-top"
                    />
                  ) : (
                    user.avatar
                  )}
                </div>

                {/* Pencil Icon on Avatar */}
                <button
                  type="button"
                  onClick={() => setPhotoMenuOpen((v) => !v)}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#0B132B] hover:bg-slate-800 text-white flex items-center justify-center shadow-md ring-2 ring-white cursor-pointer"
                  title="Change Profile Photo"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                {photoMenuOpen && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-26 z-30 w-44 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 text-left space-y-1">
                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const dataUrl = reader.result as string;
                            setProfilePhoto(dataUrl);
                            localStorage.setItem(`ankur_profile_photo_${user.email}`, dataUrl);
                            setPhotoMenuOpen(false);
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Take Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const dataUrl = reader.result as string;
                            setProfilePhoto(dataUrl);
                            localStorage.setItem(`ankur_profile_photo_${user.email}`, dataUrl);
                            setPhotoMenuOpen(false);
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{user.name}</h2>
                <p className="text-sm text-slate-500 mt-0.5">{user.email}</p>
                <span className="inline-block mt-2.5 px-3.5 py-1 rounded-full bg-blue-50 text-[#004B87] border border-blue-100 text-xs font-bold">
                  {user.role || "Google Account User"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="text-lg font-extrabold text-slate-900">{myOrders.length}</div>
                  <div className="text-[11px] font-semibold text-slate-500">Total Orders</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="text-lg font-extrabold text-slate-900">{cartCount}</div>
                  <div className="text-[11px] font-semibold text-slate-500">Items in Cart</div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  onClick={onLogout}
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
