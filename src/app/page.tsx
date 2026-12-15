"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  FolderOpen,
  ShoppingBag,
  Plus,
  Trash2,
  FileText,
  User,
  Phone,
  MapPin,
  Clock,
} from "lucide-react";
import { Product as LocalProduct } from "@/types";
import ProductStudio from "@/components/product-assistant/ProductStudio";

// Strong types for Orders
interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  image?: string;
}

interface OrderRecord {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  prescriptionMethod: "upload" | "manual" | "none";
  prescriptionFileUrl?: string;
  prescriptionPublicId?: string;
  prescriptionResourceType?: string;
  prescriptionFormat?: string;
  manualValues?: {
    odSph?: string;
    odCyl?: string;
    odAxis?: string;
    odAdd?: string;
    osSph?: string;
    osCyl?: string;
    osAxis?: string;
    osAdd?: string;
    pd?: string;
  };
  cartItems: OrderItem[];
  additionalNotes?: string;
  status: "pending" | "confirmed" | "dispatched" | "delivered" | "cancelled" | "processing" | "completed";
  createdAt: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"orders" | "products" | "studio">("orders");
  const [isAuth, setIsAuth] = useState(false);

  // Orders and products fetched lists state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<LocalProduct[]>([]);

  // Product creator form state
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "sunglasses",
    price: "",
    tag: "newin",
    desc: "",
    shape: "",
    lensType: "",
    duration: "",
  });

  // Cloudinary image upload file state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Hoisted standard async functions to satisfy compiler declaration rules
  async function fetchOrders() {
    try {
      const res = await fetch("/api/orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchProducts() {
    try {
      const res = await fetch("/api/products?includeDrafts=1", { credentials: "same-origin", cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleOrderStatusChange(orderId: string, status: "confirmed" | "dispatched" | "delivered" | "cancelled") {
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) {
        alert(data.error || "Could not update order status.");
        return;
      }
      setOrders((current) => current.map((order) => order.orderId === orderId ? { ...order, status } : order));
    } catch (error) {
      console.error(error);
      alert("Network error while updating order status.");
    }
  }

  useEffect(() => {
    // Session authentication check on mount wrapped inside asynchronous block to satisfy React cascading render checks
    const checkAuthentication = async () => {
      try {
        const response = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) {
          router.replace("/login");
          return;
        }
        setIsAuth(true);
        await fetchOrders();
        await fetchProducts();
      } catch {
        router.replace("/login");
      }
    };
    checkAuthentication();
  }, [router]);

  const handleLogout = () => {
    fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
      .finally(() => router.replace("/login"));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const uploadImageToCloudinary = async () => {
    if (!uploadFile) return "";
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);

      // We route upload through our products API Route which securely accesses Cloudinary
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setUploadedImageUrl(data.url);
        setIsUploading(false);
        return data.url;
      }
    } catch (err) {
      console.error(err);
    }
    setIsUploading(false);
    return "";
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price || !newProduct.desc) {
      alert("Please fill in required fields.");
      return;
    }

    setIsSavingProduct(true);
    try {
      let finalImgUrl = uploadedImageUrl;
      if (uploadFile) {
        finalImgUrl = await uploadImageToCloudinary();
      }

      if (!finalImgUrl) {
        // Fallback standard lens visual representation
        finalImgUrl = "👓";
      }

      const payload = {
        ...newProduct,
        price: parseFloat(newProduct.price),
        image: finalImgUrl,
      };

      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        alert("Product saved successfully!");
        setNewProduct({
          name: "",
          category: "sunglasses",
          price: "",
          tag: "newin",
          desc: "",
          shape: "",
          lensType: "",
          duration: "",
        });
        setUploadFile(null);
        setUploadedImageUrl("");
        fetchProducts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this frame/product?")) return;

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setProducts(products.filter((p) => p.id !== id));
        alert("Product deleted.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-500">
        <Clock className="w-6 h-6 animate-spin mr-2" />
        <span>Loading Control Desk...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-55 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* Dashboard Top bar */}
      <header className="bg-slate-900 text-white py-4 px-6 border-b border-slate-800 flex justify-between items-center shadow-md">
        <div className="flex items-center space-x-2">
          <span className="text-2xl select-none">🛡️</span>
          <div>
            <h1 className="font-extrabold text-lg tracking-tight">NEW OPTIC CORNER</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Admin Control Desk</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center space-x-1 bg-red-600/15 text-red-400 border border-red-500/25 px-4.5 py-2 rounded-xl text-xs font-bold hover:bg-red-600 hover:text-white transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit Panel</span>
        </button>
      </header>

      {/* Primary Dashboard layout */}
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8 w-full flex-grow grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Navigation Sidebar Panel */}
        <aside className="md:col-span-3 space-y-3">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`w-full text-left p-4 rounded-2xl border flex items-center space-x-3 transition-all cursor-pointer ${
              activeTab === "orders"
                ? "border-blue-600 bg-blue-50/40 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-400 font-bold"
                : "border-gray-200/50 bg-white hover:bg-slate-100 dark:border-slate-850 dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-sm"
            }`}
          >
            <FolderOpen className="w-5 h-5 shrink-0" />
            <span>Prescription & Orders</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("studio")}
            className={`w-full text-left p-4 rounded-2xl border flex items-center space-x-3 transition-all cursor-pointer ${
              activeTab === "studio"
                ? "border-blue-600 bg-blue-50/40 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-400 font-bold"
                : "border-gray-200/50 bg-white hover:bg-slate-100 dark:border-slate-850 dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-sm"
            }`}
          >
            <span className="text-xl">✦</span>
            <span>AI Product Studio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`w-full text-left p-4 rounded-2xl border flex items-center space-x-3 transition-all cursor-pointer ${
              activeTab === "products"
                ? "border-blue-600 bg-blue-50/40 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-400 font-bold"
                : "border-gray-200/50 bg-white hover:bg-slate-100 dark:border-slate-850 dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-sm"
            }`}
          >
            <ShoppingBag className="w-5 h-5 shrink-0" />
            <span>Frame Products (CRUD)</span>
          </button>
        </aside>

        {/* Content Panel */}
        <main className="md:col-span-9 space-y-6">
          {activeTab === "studio" && <ProductStudio products={products} onSaved={fetchProducts} />}

          {/* ORDERS VIEW */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-black">Customer Prescription & Order Logs</h2>
              {orders.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 p-12 text-center rounded-3xl border border-gray-150 dark:border-slate-850 space-y-3">
                  <span className="text-4xl select-none">📋</span>
                  <h3 className="font-bold text-lg">No Orders Registered</h3>
                  <p className="text-xs text-slate-400">Submitted prescriptions and custom orders will appear here automatically.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order, idx) => (
                    <div
                      key={order.orderId || idx}
                      className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-4 shadow-sm"
                    >
                      <div className="flex flex-col sm:flex-row justify-between border-b border-gray-100 dark:border-slate-850 pb-3 gap-2">
                        <div className="space-y-1">
                          <span className="bg-blue-600/10 text-blue-600 font-black text-xs px-2.5 py-1 rounded-md">
                            Ref: {order.orderId}
                          </span>
                          <span className="text-slate-400 text-xs ml-2">
                            {new Date(order.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-emerald-500/15 text-emerald-500 font-bold text-[10px] uppercase px-2 py-1 rounded-full border border-emerald-500/20">
                            {order.status || "pending"}
                          </span>
                          <select
                            aria-label={`Update status for ${order.orderId}`}
                            value={["confirmed", "dispatched", "delivered", "cancelled"].includes(order.status) ? order.status : ""}
                            onChange={(event) => handleOrderStatusChange(order.orderId, event.target.value as "confirmed" | "dispatched" | "delivered" | "cancelled")}
                            className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[10px] font-bold"
                          >
                            <option value="" disabled>Update status</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="dispatched">Dispatched</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>

                      {/* Customer metrics */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                          <User className="w-4 h-4 text-blue-500" />
                          <span><strong>Name:</strong> {order.customerName}</span>
                        </div>
                        {order.customerEmail && (
                          <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                            <span className="font-bold text-blue-500">@</span>
                            <span><strong>Email:</strong> {order.customerEmail}</span>
                          </div>
                        )}
                        <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                          <Phone className="w-4 h-4 text-emerald-500" />
                          <span><strong>Phone:</strong> {order.customerPhone}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                          <MapPin className="w-4 h-4 text-red-500" />
                          <span><strong>Address:</strong> {order.deliveryAddress}</span>
                        </div>
                      </div>

                      {/* Custom prescription coordinates */}
                      {order.prescriptionMethod === "upload" && (
                        <div className="bg-blue-50/20 border border-blue-100 dark:border-slate-800 p-4 rounded-xl space-y-2 text-xs">
                          <div className="flex items-center space-x-1.5 font-bold text-blue-700 dark:text-blue-400">
                            <FileText className="w-4 h-4" />
                            <span>Prescription Upload Card</span>
                          </div>
                          {order.prescriptionPublicId && (
                            <a
                              href={`/api/orders/${encodeURIComponent(order.orderId)}/prescription`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
                            >
                              🔒 View Private Prescription (secure 5-minute link)
                            </a>
                          )}
                          {!order.prescriptionPublicId && order.prescriptionFileUrl && (
                            <a
                              href={order.prescriptionFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
                            >
                              ⚠️ View Legacy Public Prescription File
                            </a>
                          )}
                        </div>
                      )}

                      {order.prescriptionMethod === "manual" && order.manualValues && (
                        <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-xl space-y-2 text-xs">
                          <div className="font-bold border-b border-gray-150 dark:border-slate-700 pb-1 text-slate-700 dark:text-slate-300">
                            Manual Prescription Form Coordinates:
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <p className="font-extrabold text-[10px] text-blue-500">RIGHT EYE (OD):</p>
                              <p>SPH: {order.manualValues.odSph || "0.00"} | CYL: {order.manualValues.odCyl || "0.00"} | AXIS: {order.manualValues.odAxis || "0"} | ADD: {order.manualValues.odAdd || "0"}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="font-extrabold text-[10px] text-indigo-400">LEFT EYE (OS):</p>
                              <p>SPH: {order.manualValues.osSph || "0.00"} | CYL: {order.manualValues.osCyl || "0.00"} | AXIS: {order.manualValues.osAxis || "0"} | ADD: {order.manualValues.osAdd || "0"}</p>
                            </div>
                          </div>
                          <p className="pt-2 text-[10px] font-bold text-slate-400 uppercase">PD: {order.manualValues.pd || "N/A"}</p>
                        </div>
                      )}

                      {/* Items List ordered */}
                      <div className="text-xs space-y-2">
                        <p className="font-bold text-slate-600 dark:text-slate-400">Cart items:</p>
                        <ul className="list-disc pl-5 space-y-1 text-slate-500">
                          {order.cartItems.map((item, itemIdx) => (
                            <li key={itemIdx}>
                              {item.name} (x{item.quantity}) - रु {item.price.toLocaleString()}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {order.additionalNotes && (
                        <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-850 p-3 rounded-xl">
                          <strong>Notes:</strong> {order.additionalNotes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PRODUCTS CRUD VIEW */}
          {activeTab === "products" && (
            <div className="space-y-8">
              <h2 className="text-2xl font-black">Frames & Products Inventory</h2>

              {/* Creator Form panel */}
              <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
                <h3 className="font-bold text-lg flex items-center space-x-1.5 border-b border-gray-50 dark:border-slate-850 pb-3">
                  <Plus className="w-5 h-5 text-blue-600" />
                  <span>Register Brand New Frame Model</span>
                </h3>

                <form onSubmit={handleProductSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Frame Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Retro Clubmaster Acetate"
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Price in NPR (रु) *</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 1250"
                        value={newProduct.price}
                        onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Category *</label>
                      <select
                        value={newProduct.category}
                        onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      >
                        <option value="sunglasses">Sunglasses</option>
                        <option value="powerglasses">Power Glasses</option>
                        <option value="contactlens">Contact Lens</option>
                        <option value="bluecut">Bluecut Lenses</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Frame Shape (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Cat Eye"
                        value={newProduct.shape}
                        onChange={(e) => setNewProduct({ ...newProduct, shape: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Tag label</label>
                      <select
                        value={newProduct.tag}
                        onChange={(e) => setNewProduct({ ...newProduct, tag: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      >
                        <option value="newin">New In</option>
                        <option value="hot">Hot Deal</option>
                        <option value="popular">Popular</option>
                        <option value="premium">Premium</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Lens Type (Sunglasses)</label>
                      <input
                        type="text"
                        placeholder="e.g. UV400 Polarized"
                        value={newProduct.lensType}
                        onChange={(e) => setNewProduct({ ...newProduct, lensType: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold mb-1.5 uppercase">Disposable Span (Contact Lens)</label>
                      <input
                        type="text"
                        placeholder="e.g. Monthly Disposable"
                        value={newProduct.duration}
                        onChange={(e) => setNewProduct({ ...newProduct, duration: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-bold mb-1.5 uppercase">Description *</label>
                    <textarea
                      required
                      placeholder="Write frame specs, arms flexible, materials, UV protection degrees..."
                      rows={3}
                      value={newProduct.desc}
                      onChange={(e) => setNewProduct({ ...newProduct, desc: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>

                  {/* Cloudinary Image Picker */}
                  <div className="border border-slate-200 dark:border-slate-800 p-4 rounded-2xl bg-slate-50/40 dark:bg-slate-900/30 space-y-3">
                    <label className="block text-slate-500 font-bold uppercase tracking-wider text-[10px]">Cloudinary Image Hosting Integration</label>
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      <div className="grow w-full">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="w-full text-xs"
                        />
                      </div>
                      {uploadFile && (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={uploadImageToCloudinary}
                          className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold px-4 py-2 rounded-xl shrink-0 cursor-pointer"
                        >
                          {isUploading ? "Uploading..." : "Upload Image"}
                        </button>
                      )}
                    </div>
                    {uploadedImageUrl && (
                      <p className="text-[10px] text-emerald-600 font-bold truncate">
                        ✓ Secured Image: {uploadedImageUrl}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingProduct}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold py-3.5 px-4 rounded-xl text-sm cursor-pointer"
                  >
                    {isSavingProduct ? "Registering Product..." : "Save Frame model to Inventory"}
                  </button>
                </form>
              </div>

              {/* Products List inventory */}
              <div className="space-y-4">
                <h3 className="font-extrabold text-lg text-slate-700 dark:text-slate-300">Active Frame listings ({products.length})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {products.map((prod) => (
                    <div
                      key={prod.id}
                      className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-150 dark:border-slate-850 flex items-center justify-between shadow-xs"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-4xl shrink-0 bg-slate-100 dark:bg-slate-850 p-2.5 rounded-xl">
                          {prod.image && prod.image.startsWith("http") ? "📷" : prod.image || "👓"}
                        </span>
                        <div>
                          <h4 className="font-bold text-sm truncate max-w-xs">{prod.name}</h4>
                          <p className="text-[10px] text-slate-400 capitalize">{prod.category} | रु {Number(prod.price || 0).toLocaleString()}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="text-red-500 hover:text-red-600 p-2 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
