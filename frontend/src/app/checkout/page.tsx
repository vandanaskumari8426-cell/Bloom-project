"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  ShieldCheck,
  QrCode,
  Copy,
  Check,
  Smartphone,
  AlertCircle,
} from "lucide-react";
import Header from "@/components/storefront/Header";
import Footer from "@/components/storefront/Footer";
import { useCart } from "@/context/CartContext";
import { formatPaise, INDIAN_STATES } from "@/lib/utils";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotalPaise, clearCart } = useCart();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Store payment & shipping settings (live from /api/v1/settings)
  const [storeSettings, setStoreSettings] = useState({
    upiId: "munmunsoni05-1@okaxis",
    upiPayeeName: "Munmun Soni",
    flatShippingRatePaise: 0,
    freeShippingAbovePaise: 99900,
  });

  // Form State (Online UPI only — COD removed)
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    customerNote: "",
    recipientName: "",
    phoneE164: "",
    addressLine1: "",
    addressLine2: "",
    landmark: "",
    city: "",
    state: "Uttar Pradesh",
    postalCode: "",
    upiTransactionId: "",
  });

  // Fetch store UPI & shipping settings
  useEffect(() => {
    fetch("/api/v1/settings")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setStoreSettings({
            upiId: json.data.upiId || "munmunsoni05-1@okaxis",
            upiPayeeName: json.data.upiPayeeName || "Munmun Soni",
            flatShippingRatePaise: json.data.flatShippingRatePaise ?? 0,
            freeShippingAbovePaise: json.data.freeShippingAbovePaise ?? 99900,
          });
        }
      })
      .catch(() => {});
  }, []);

  // Auto-populate customer info if logged in
  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.type === "CUSTOMER" && data.data) {
          const c = data.data;
          const defaultAddr = c.addresses?.find((a: any) => a.isDefault) || c.addresses?.[0];
          setFormData((prev) => ({
            ...prev,
            customerName: c.name || prev.customerName,
            customerPhone: c.phone || prev.customerPhone,
            customerEmail: c.email || prev.customerEmail,
            recipientName: defaultAddr?.recipientName || c.name || prev.recipientName,
            phoneE164: defaultAddr?.phoneE164 || c.phone || prev.phoneE164,
            addressLine1: defaultAddr?.addressLine1 || prev.addressLine1,
            addressLine2: defaultAddr?.addressLine2 || prev.addressLine2,
            landmark: defaultAddr?.landmark || prev.landmark,
            city: defaultAddr?.city || prev.city,
            state: defaultAddr?.state || prev.state,
            postalCode: defaultAddr?.postalCode || prev.postalCode,
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Exact shipping & total calculation matching server
  const shippingPaise =
    storeSettings.freeShippingAbovePaise && subtotalPaise >= storeSettings.freeShippingAbovePaise
      ? 0
      : storeSettings.flatShippingRatePaise;
  const totalPaise = subtotalPaise + shippingPaise;
  const amountRupees = (totalPaise / 100).toFixed(2);

  // Official NPCI UPI Deep Link locked to the exact cart total
  const upiUri = `upi://pay?pa=${storeSettings.upiId.trim()}&pn=${encodeURIComponent(
    storeSettings.upiPayeeName.trim()
  )}&am=${amountRupees}&cu=INR&tn=${encodeURIComponent("BloomCraft Studio Order")}`;

  // Generate crisp fixed-amount QR Code whenever amount or UPI settings change
  useEffect(() => {
    if (totalPaise <= 0) return;
    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#261F26",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [upiUri, totalPaise]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(storeSettings.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "customerName" && !prev.recipientName ? { recipientName: value } : {}),
      ...(name === "customerPhone" && !prev.phoneE164 ? { phoneE164: value } : {}),
    }));
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Your cart is empty. Please add handcrafted gifts before checkout.");
      return;
    }

    if (!formData.customerPhone.match(/^(\+91)?[6-9]\d{9}$/)) {
      setError("Please provide a valid 10-digit Indian mobile number.");
      return;
    }

    if (!formData.postalCode.match(/^[1-9][0-9]{5}$/)) {
      setError("Please enter a valid 6-digit Indian PIN code.");
      return;
    }

    const cleanedUtr = formData.upiTransactionId.trim();
    if (cleanedUtr.length < 6) {
      setError("Please complete the UPI QR payment and enter your UPI Transaction ID / UTR (at least 6 characters).");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        customerEmail: formData.customerEmail || undefined,
        customerNote: formData.customerNote || undefined,
        shippingAddress: {
          recipientName: formData.recipientName || formData.customerName,
          phoneE164: formData.phoneE164 || formData.customerPhone,
          addressLine1: formData.addressLine1,
          addressLine2: formData.addressLine2 || undefined,
          landmark: formData.landmark || undefined,
          city: formData.city,
          state: formData.state,
          postalCode: formData.postalCode,
          countryCode: "IN",
        },
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          personalisation: item.personalisation,
        })),
        paymentMethod: "ONLINE" as const,
        upiTransactionId: cleanedUtr,
      };

      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error?.message || "Checkout failed. Please review your details.");
      }

      clearCart();
      router.push(
        `/order-confirmed?orderNumber=${result.data.orderNumber}&phone=${encodeURIComponent(
          formData.customerPhone
        )}&utr=${encodeURIComponent(cleanedUtr)}`
      );
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during checkout.");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FFFBF8]">
        <Header />
        <main className="flex-1 max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <span className="text-5xl">🛍️</span>
          <h1 className="font-serif text-2xl font-bold text-[#43243F]">Your Basket is Empty</h1>
          <p className="text-sm text-[#6F6670]">Add some thoughtful handmade creations before checkout.</p>
          <Link
            href="/shop"
            className="inline-block px-8 py-3 bg-[#704568] text-white text-xs font-semibold rounded-full hover:bg-[#43243F]"
          >
            Browse Products
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBF8]">
      <Header />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-6">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs text-[#6F6670] hover:text-[#43243F] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </Link>
          <h1 className="font-serif text-3xl font-bold text-[#43243F] mt-2">
            Secure Checkout
          </h1>
          <p className="text-xs text-[#6F6670]">
            No account required. Instant fixed-amount UPI QR payment.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-[#A33D4A]/10 border border-[#A33D4A]/30 rounded-2xl flex items-center gap-3 text-xs text-[#A33D4A]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCheckoutSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Column: Customer, Delivery Address & Fixed-Amount UPI QR */}
            <div className="lg:col-span-7 space-y-8">
              {/* 1. Contact Information */}
              <div className="bg-white p-6 rounded-2xl border border-[#E5DDE2]/80 shadow-xs space-y-4">
                <h2 className="font-serif font-bold text-lg text-[#43243F] border-b border-gray-100 pb-2">
                  1. Contact Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      name="customerName"
                      required
                      placeholder="e.g. Soni Verma"
                      value={formData.customerName}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      Phone Number (WhatsApp preferred) *
                    </label>
                    <input
                      type="tel"
                      name="customerPhone"
                      required
                      placeholder="e.g. 9876543210"
                      value={formData.customerPhone}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      Email Address (Optional, for tracking receipts)
                    </label>
                    <input
                      type="email"
                      name="customerEmail"
                      placeholder="e.g. name@example.com"
                      value={formData.customerEmail}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Indian Delivery Address */}
              <div className="bg-white p-6 rounded-2xl border border-[#E5DDE2]/80 shadow-xs space-y-4">
                <h2 className="font-serif font-bold text-lg text-[#43243F] border-b border-gray-100 pb-2">
                  2. Indian Delivery Address
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      Flat, House no., Building, Street Address *
                    </label>
                    <input
                      type="text"
                      name="addressLine1"
                      required
                      placeholder="e.g. 142/B, Civil Lines, Near Sadar Bazaar"
                      value={formData.addressLine1}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      name="landmark"
                      placeholder="e.g. Opposite Rani Mahal"
                      value={formData.landmark}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      PIN Code (6 Digits) *
                    </label>
                    <input
                      type="text"
                      name="postalCode"
                      required
                      maxLength={6}
                      placeholder="e.g. 284001"
                      value={formData.postalCode}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      City / District *
                    </label>
                    <input
                      type="text"
                      name="city"
                      required
                      placeholder="e.g. Jhansi"
                      value={formData.city}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      State *
                    </label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    >
                      {INDIAN_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#43243F] mb-1">
                      Gift Note / Special Delivery Instructions (Optional)
                    </label>
                    <textarea
                      name="customerNote"
                      rows={2}
                      placeholder="e.g. Please add a birthday note card saying 'Happy 25th Birthday Priya!'"
                      value={formData.customerNote}
                      onChange={handleChange}
                      className="w-full text-xs p-2.5 bg-white border border-[#E5DDE2] rounded-xl focus:outline-none focus:border-[#A64D78]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Online UPI Payment (Fixed-Amount QR Code — Online Only) */}
              <div className="bg-white p-6 rounded-2xl border border-[#704568]/40 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[#704568]" />
                    <h2 className="font-serif font-bold text-lg text-[#43243F]">
                      3. Online Payment (UPI QR)
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F6E4EC] text-[#704568] text-xs font-bold">
                    Fixed Amount: {formatPaise(totalPaise)}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6 p-4 sm:p-5 rounded-2xl bg-[#FFFBF8] border border-[#E5DDE2]">
                  {/* Dynamic Fixed-Amount QR Code */}
                  <div className="flex flex-col items-center shrink-0">
                    <div className="p-3 bg-white rounded-2xl border-2 border-[#704568]/20 shadow-sm">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`UPI QR Code to pay ${formatPaise(totalPaise)} to ${storeSettings.upiPayeeName}`}
                          width={200}
                          height={200}
                          className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                        />
                      ) : (
                        <div className="w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center text-xs text-[#6F6670]">
                          Generating QR...
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-[#704568] mt-2">
                      Scan with GPay • PhonePe • Paytm • BHIM
                    </span>
                  </div>

                  {/* UPI Details & Mobile Pay Button */}
                  <div className="flex-1 space-y-3 text-center sm:text-left w-full">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#A64D78] font-bold">
                        Amount Auto-Locked in QR
                      </p>
                      <p className="font-serif text-2xl font-bold text-[#43243F]">
                        {formatPaise(totalPaise)}
                      </p>
                      <p className="text-xs text-[#6F6670] mt-0.5">
                        Payee: <strong className="text-[#43243F]">{storeSettings.upiPayeeName}</strong>
                      </p>
                    </div>

                    {/* Copyable UPI ID */}
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-[#E5DDE2] rounded-xl text-xs">
                      <span className="font-mono font-medium text-[#43243F] truncate">
                        {storeSettings.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#704568] hover:text-[#43243F] shrink-0 cursor-pointer"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#28734D]" />
                            <span className="text-[#28734D]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Direct UPI App Deep Link for Mobile Users */}
                    <a
                      href={upiUri}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#F6E4EC] hover:bg-[#704568] text-[#704568] hover:text-white text-xs font-bold transition flex items-center justify-center gap-2"
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Pay {formatPaise(totalPaise)} via UPI App</span>
                    </a>

                    <p className="text-[11px] text-[#6F6670]">
                      Prepaid online orders only. Scanning this QR automatically fills the exact cart amount ({formatPaise(totalPaise)}).
                    </p>
                  </div>
                </div>

                {/* Required UPI Transaction ID / UTR Field */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#43243F]">
                    UPI Transaction ID / UTR Number *
                  </label>
                  <input
                    type="text"
                    name="upiTransactionId"
                    required
                    minLength={6}
                    maxLength={50}
                    placeholder="e.g. 436212345678 (Enter 12-digit UTR / UPI Ref ID after paying)"
                    value={formData.upiTransactionId}
                    onChange={handleChange}
                    className="w-full text-xs p-3 bg-white border border-[#704568]/40 rounded-xl focus:outline-none focus:border-[#A64D78] font-mono"
                  />
                  <p className="text-[11px] text-[#6F6670]">
                    After paying {formatPaise(totalPaise)} via the QR code above, copy the <strong>UPI Transaction ID / UTR</strong> from your payment receipt and enter it here to place your order.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 bg-white p-6 rounded-2xl border border-[#E5DDE2] shadow-sm space-y-6">
                <h3 className="font-serif font-bold text-lg text-[#43243F] border-b border-gray-100 pb-2">
                  Order Summary
                </h3>

                {/* Items List */}
                <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 text-xs">
                      <div
                        className="w-14 h-14 rounded-lg overflow-hidden bg-[#F8F0E9] relative shrink-0"
                        style={{ position: "relative" }}
                      >
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">🌸</div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-[#43243F] line-clamp-1">{item.productName}</h4>
                        <p className="text-[11px] text-[#6F6670]">Qty: {item.quantity}</p>
                        {item.personalisation && Object.keys(item.personalisation).length > 0 && (
                          <p className="text-[10px] text-[#A64D78] truncate">
                            {Object.values(item.personalisation).join(", ")}
                          </p>
                        )}
                      </div>
                      <div className="font-bold text-[#43243F]">
                        {formatPaise(item.pricePaise * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Subtotals */}
                <div className="border-t border-[#E5DDE2] pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#6F6670]">
                    <span>Items Subtotal</span>
                    <span className="font-semibold text-[#43243F]">{formatPaise(subtotalPaise)}</span>
                  </div>
                  <div className="flex justify-between text-[#6F6670]">
                    <span>Pan-India Delivery</span>
                    {shippingPaise === 0 ? (
                      <span className="text-[#28734D] font-semibold">FREE (Promotional)</span>
                    ) : (
                      <span className="font-semibold text-[#43243F]">{formatPaise(shippingPaise)}</span>
                    )}
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#43243F] pt-2 border-t border-gray-100">
                    <span>Total Amount (UPI)</span>
                    <span className="text-[#704568]">{formatPaise(totalPaise)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-[#704568] hover:bg-[#43243F] disabled:bg-gray-300 text-white font-medium rounded-full shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <span>Placing Your Order...</span>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Confirm & Place Order • {formatPaise(totalPaise)}</span>
                    </>
                  )}
                </button>

                <div className="text-[11px] text-[#6F6670] text-center space-y-1">
                  <p>🔒 100% Prepaid UPI Checkout • Exact cart amount locked in QR</p>
                  <p>Our studio verifies your UTR and starts crafting right away.</p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
}
