"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, ArrowRight, Check } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPaise } from "@/lib/utils";

interface BestsellerItem {
  id: string;
  name: string;
  slug: string;
  pricePaise: number;
  fulfilmentType: "READY_STOCK" | "MADE_TO_ORDER" | "CUSTOM_ONLY";
  badge: string;
  imageUrl: string;
  prepDays: number;
}

const FALLBACK_BESTSELLERS: BestsellerItem[] = [
  {
    id: "6aff417d0c2d6aa1537c1fe8",
    name: "Multi flower",
    slug: "multi-flower",
    pricePaise: 19900,
    fulfilmentType: "MADE_TO_ORDER",
    badge: "Handmade",
    imageUrl: "https://res.cloudinary.com/vy7wnxol/image/upload/v1798435425/bloomcraft_products/hktvynlbqlirbophy4et.jpg",
    prepDays: 3,
  },
  {
    id: "sunflower-bloom",
    name: "Sunflower bloom",
    slug: "sunflower-bloom",
    pricePaise: 24900,
    fulfilmentType: "MADE_TO_ORDER",
    badge: "Handmade",
    imageUrl: "https://res.cloudinary.com/vy7wnxol/image/upload/v1798435423/bloomcraft_products/hyok9g9w3ncnmhgranoj.jpg",
    prepDays: 3,
  },
  {
    id: "little-tulips",
    name: "Little tulips",
    slug: "little-tulips",
    pricePaise: 29900,
    fulfilmentType: "MADE_TO_ORDER",
    badge: "Handmade",
    imageUrl: "https://res.cloudinary.com/vy7wnxol/image/upload/v1798435412/bloomcraft_products/j2jkqhnmluhq87cwcgql.jpg",
    prepDays: 3,
  },
  {
    id: "heart-rose-bouquet",
    name: "Heart Rose Bouquet",
    slug: "heart-rose-bouquet",
    pricePaise: 39900,
    fulfilmentType: "MADE_TO_ORDER",
    badge: "Handmade",
    imageUrl: "https://res.cloudinary.com/vy7wnxol/image/upload/v1798435352/bloomcraft_products/o0bl8k3cnqlmmxyk6ve6.jpg",
    prepDays: 3,
  },
];

export default function BestsellersSection() {
  const { addItem } = useCart();
  const [products, setProducts] = useState<BestsellerItem[]>(FALLBACK_BESTSELLERS);
  const [addedId, setAddedId] = useState<string | null>(null);

  const handleAddToCart = (product: BestsellerItem, el: HTMLElement) => {
    addItem(
      {
        productId: product.id,
        productName: product.name,
        pricePaise: product.pricePaise,
        quantity: 1,
        imageUrl: product.imageUrl,
        fulfilmentType: product.fulfilmentType,
        preparationDays: product.prepDays,
      },
      el
    );
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1300);
  };

  useEffect(() => {
    fetch("/api/v1/products?limit=4&sort=newest")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped: BestsellerItem[] = json.data.slice(0, 4).map((p: any) => ({
            id: p._id,
            name: p.name,
            slug: p.slug,
            pricePaise: p.basePricePaise,
            fulfilmentType: p.fulfilmentType || "MADE_TO_ORDER",
            badge: "Handmade",
            imageUrl:
              p.images?.[0]?.imageUrl ||
              "https://res.cloudinary.com/vy7wnxol/image/upload/v1798435425/bloomcraft_products/hktvynlbqlirbophy4et.jpg",
            prepDays: p.preparationMaxDays || 3,
          }));
          setProducts(mapped);
        }
      })
      .catch(() => {
        // Keep verified fallback items if offline
      });
  }, []);

  return (
    <section className="py-14 sm:py-20 bg-gradient-to-b from-[#FFFBF8] to-[#F8F0E9]/50 border-t border-[#E5DDE2]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center mb-12 space-y-2">
          <div className="flex items-center justify-center gap-3">
            <span className="text-[#A64D78] text-sm font-serif">❧</span>
            <span className="text-xs uppercase tracking-widest text-[#704568] font-bold">Most Loved Creations</span>
            <span className="text-[#A64D78] text-sm font-serif">☙</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#43243F]">
            Our Bestsellers
          </h2>
          <div className="w-16 h-0.5 bg-[#A64D78]/40 mx-auto rounded-full mt-2" />
        </div>

        {/* Product Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-12">
          {products.map((product) => (
            <div
              key={product.id}
              className="group bg-white rounded-2xl border border-[#E5DDE2]/80 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
            >
              <div
                className="relative aspect-square overflow-hidden bg-[#F6E4EC]/20"
                style={{ position: "relative" }}
              >
                <Link href={`/products/${encodeURIComponent(product.slug)}`} className="block w-full h-full">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 640px) 50vw, 25vw"
                  />
                </Link>

                {/* Handmade Badge */}
                <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-[#704568] text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs">
                  {product.badge}
                </span>

                {/* Wishlist Button */}
                <button
                  aria-label={`Save ${product.name} to wishlist`}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 backdrop-blur-xs text-[#6F6670] hover:text-[#A64D78] hover:bg-white transition shadow-xs"
                >
                  <Heart className="w-4 h-4" />
                </button>
              </div>

              {/* Card Details */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] text-[#A64D78] font-medium mb-1">
                    {product.fulfilmentType === "READY_STOCK"
                      ? "Ready Stock"
                      : `Made to order (~${product.prepDays} days)`}
                  </div>
                  <Link href={`/products/${encodeURIComponent(product.slug)}`}>
                    <h3 className="font-serif font-bold text-sm sm:text-base text-[#43243F] group-hover:text-[#A64D78] transition line-clamp-1">
                      {product.name}
                    </h3>
                  </Link>
                  <p className="font-serif font-bold text-base sm:text-lg text-[#704568] mt-1">
                    {formatPaise(product.pricePaise)}
                  </p>
                </div>

                <div className="pt-3 mt-2 border-t border-gray-100">
                  <button
                    onClick={(e) => handleAddToCart(product, e.currentTarget)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-95 cursor-pointer ${
                      addedId === product.id
                        ? "bg-[#28734D] text-white shadow-sm"
                        : "bg-[#F6E4EC] hover:bg-[#704568] text-[#704568] hover:text-white"
                    }`}
                  >
                    {addedId === product.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 animate-check-pop" />
                        <span>Added!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Custom Order Callout Card */}
        <div className="relative rounded-3xl bg-gradient-to-r from-[#F6E4EC] via-[#EEE9F7] to-[#F8F0E9] p-8 sm:p-12 border border-[#E5DDE2] overflow-hidden shadow-sm">
          <div className="absolute right-4 -bottom-10 text-9xl text-[#A64D78]/10 pointer-events-none select-none font-serif">
            🌸
          </div>

          <div className="max-w-xl relative z-10 space-y-4">
            <span className="text-xs uppercase tracking-widest text-[#A64D78] font-bold">
              Bespoke Gift Service
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#43243F] leading-tight">
              Want something unique?
            </h3>
            <p className="text-[#6F6670] text-sm sm:text-base leading-relaxed">
              Get a personalised bouquet or handmade gift, crafted specially for your anniversary, birthday, festival, or home decor. Choose your colours, flowers, and custom tag.
            </p>
            <div className="pt-2">
              <Link
                href="/custom-order"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#704568] hover:bg-[#43243F] text-white font-medium rounded-full shadow-md hover:shadow-lg transition group text-sm"
              >
                <span>Place a Custom Order</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
