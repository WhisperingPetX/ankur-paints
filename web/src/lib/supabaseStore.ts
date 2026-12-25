import { supabase } from "./supabase";
import { Product, GalleryPhoto, Order } from "./store";

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    finish: row.finish,
    image: row.image,
    badge: row.badge || undefined,
    features: row.features || [],
    stock: row.stock ?? 50,
    maxStock: row.max_stock ?? 100,
    minStock: row.min_stock ?? 25,
    prices: row.prices || { "1L": 350, "4L": 1300, "10L": 3000, "20L": 5800 },
  }));
}

export async function upsertProduct(p: Product) {
  await supabase.from("products").upsert({
    id: p.id,
    name: p.name,
    category: p.category,
    finish: p.finish,
    image: p.image,
    badge: p.badge || null,
    features: p.features || [],
    stock: p.stock ?? 50,
    max_stock: p.maxStock ?? 100,
    min_stock: p.minStock ?? 25,
    prices: p.prices,
  });
}

export async function deleteProductById(id: string) {
  await supabase.from("products").delete().eq("id", id);
}

export async function fetchGallery(): Promise<GalleryPhoto[]> {
  const { data, error } = await supabase
    .from("gallery")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    image: row.image,
    uploadedAt: row.uploaded_at,
  }));
}

export async function insertGalleryPhoto(g: GalleryPhoto) {
  await supabase.from("gallery").insert({
    id: g.id,
    title: g.title,
    category: g.category,
    image: g.image,
    uploaded_at: g.uploadedAt,
  });
}

export async function deleteGalleryPhotoById(id: string) {
  await supabase.from("gallery").delete().eq("id", id);
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    phone: row.phone,
    address: row.address,
    items: row.items || [],
    total: row.total,
    status: row.status,
    createdAt: new Date(row.created_at).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  }));
}

export async function fetchAllOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    phone: row.phone,
    address: row.address,
    items: row.items || [],
    total: row.total,
    status: row.status,
    createdAt: new Date(row.created_at).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  }));
}

export async function insertOrder(order: Order, userId: string) {
  await supabase.from("orders").insert({
    id: order.id,
    user_id: userId,
    customer_name: order.customerName,
    customer_email: order.customerEmail,
    phone: order.phone,
    address: order.address,
    items: order.items,
    total: order.total,
    status: order.status,
  });
}

export async function updateOrderStatusById(id: string, status: Order["status"]) {
  await supabase.from("orders").update({ status }).eq("id", id);
}

export async function deleteOrderById(id: string) {
  await supabase.from("orders").delete().eq("id", id);
}

export async function fetchUserProfile(userId: string): Promise<{ avatar_url?: string } | null> {
  const { data } = await supabase
    .from("user_profiles")
    .select("avatar_url")
    .eq("user_id", userId)
    .single();
  return data || null;
}

export async function upsertUserProfile(userId: string, fullName: string, avatarUrl: string) {
  await supabase.from("user_profiles").upsert({
    user_id: userId,
    full_name: fullName,
    avatar_url: avatarUrl,
    updated_at: new Date().toISOString(),
  });
}

export async function fetchTeamMembers(): Promise<{ id: string; name: string; phone: string }[]> {
  const { data } = await supabase
    .from("team_members")
    .select("*")
    .order("created_at", { ascending: true });
  return data || [];
}

export async function insertTeamMember(id: string, name: string, phone: string) {
  await supabase.from("team_members").insert({ id, name, phone });
}

export async function deleteTeamMemberById(id: string) {
  await supabase.from("team_members").delete().eq("id", id);
}

export async function fetchActivityLogs(): Promise<{ id: string; text: string; actor: string; time: string }[]> {
  const { data } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);
  return data || [];
}

export async function insertActivityLog(id: string, text: string, actor: string, time: string) {
  await supabase.from("activity_logs").insert({ id, text, actor, time });
}

export async function deleteActivityLogById(id: string) {
  await supabase.from("activity_logs").delete().eq("id", id);
}

export async function clearAllActivityLogs() {
  await supabase.from("activity_logs").delete().neq("id", "");
}
