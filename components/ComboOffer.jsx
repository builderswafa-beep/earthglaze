'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '../context/CartContext';
import { useSiteContent } from '../hooks/useSiteContent';

export default function ComboOffer() {
  const router = useRouter();
  const { addToCart } = useCart();
  const { getSection } = useSiteContent();
  const comboData = getSection('home', 'combo');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null); // null = full trio

  // Price countdown animation states (898 -> 799)
  const [displayPrice, setDisplayPrice] = useState(898);
  const [isPriceAnimating, setIsPriceAnimating] = useState(false);
  const [priceSettled, setPriceSettled] = useState(false);
  const [justSettled, setJustSettled] = useState(false);
  const priceContainerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  const startPriceAnimation = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    setIsPriceAnimating(true);
    setPriceSettled(false);
    setJustSettled(false);

    const startValue = 898;
    const endValue = 799;
    const duration = 1600; // 1.6s smooth cinematic count down
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Smooth cubic ease-out deceleration curve
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.round(startValue - (startValue - endValue) * easeOut);
      setDisplayPrice(currentVal);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayPrice(endValue);
        setIsPriceAnimating(false);
        setPriceSettled(true);
        setJustSettled(true);
        setTimeout(() => setJustSettled(false), 900);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    const el = priceContainerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimatedRef.current) {
            hasAnimatedRef.current = true;
            // Short 300ms pause when entering view so visitor registers the high original price before it drops
            const timer = setTimeout(() => {
              startPriceAnimation();
            }, 300);
            return () => clearTimeout(timer);
          }
        });
      },
      { threshold: 0.25 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [startPriceAnimation]);

  const isRevealed = isOpen || isHovered;

  const handleBuyCombo = async () => {
    setLoading(true);
    try {
      await addToCart(1, 1);
      await addToCart(2, 1);
      await addToCart(3, 1);
      router.push('/cart');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const products = [
    {
      num: '01',
      id: 1,
      name: 'Manjistha Soap',
      weight: '100 g',
      benefit: 'Purifies & brightens skin',
      closedImg: comboData.manjistha_closed_image || '/assets/manjistha_closed_box.png',
      openImg: comboData.manjistha_open_image || comboData.manjistha_closed_image || '/assets/manjistha_open_box.png',
      alt: 'EarthGlaze Manjistha Soap',
    },
    {
      num: '02',
      id: 2,
      name: 'Goat Milk Soap',
      weight: '100 g',
      benefit: 'Deep creamy nourishment',
      closedImg: comboData.goat_milk_closed_image || '/assets/goatmilksoap_close_box.png',
      openImg: comboData.goat_milk_open_image || comboData.goat_milk_closed_image || '/assets/goatmilksoap_open_box.png',
      alt: 'EarthGlaze Goat Milk Soap',
    },
    {
      num: '03',
      id: 3,
      name: 'Beet Root Lip Balm',
      weight: '10 g',
      benefit: 'Soft glossy rosy tint',
      closedImg: comboData.beetroot_closed_image || '/assets/lip_balm_closed_box.png',
      openImg: comboData.beetroot_open_image || comboData.beetroot_closed_image || '/assets/lipbalmopenbox.png',
      alt: 'EarthGlaze Beet Root Lip Balm',
    },
  ];

  const activeItem = selectedProduct ? products.find(p => p.id === selectedProduct) : null;

  if (comboData?.enabled === false) return null;

  return (
    <section id="offer" className="py-6 sm:py-8 lg:py-10 bg-[#FAF7F2] overflow-hidden" aria-label="Botanical Combo Offer">
      <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-8 lg:px-12">
        
        {/* Master Botanical Combo Banner Card */}
        <div className="relative w-full rounded-[28px] sm:rounded-[36px] overflow-hidden border border-[#E7DEC8] bg-gradient-to-r from-[#FAF6EE] via-[#F8F2E7] to-[#F5ECE0] shadow-[0_10px_35px_-12px_rgba(140,110,60,0.12)]">
          
          <div className="flex flex-col lg:flex-row items-center justify-between relative z-10">
            
            {/* Left Content Column (Mobile: Order 2 After Image) */}
            <div className="w-full lg:w-[48%] xl:w-[46%] px-4 min-[390px]:px-5 sm:p-9 lg:p-11 xl:p-12 pt-2 sm:pt-6 pb-6 sm:pb-9 space-y-4 sm:space-y-5 text-left flex flex-col justify-center lg:shrink-0 order-2 lg:order-1">
              
              {/* Top Tag: SIGNATURE GIFT TRIO */}
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF4E8] border border-[#EADBBD] text-[#8C6C38] text-[10px] sm:text-[11px] font-bold tracking-[0.18em] uppercase shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8C6C38]"></span>
                  <span>{comboData.eyebrow || 'SIGNATURE GIFT TRIO'}</span>
                </div>
              </div>

              {/* Main Headline: The Botanical Combo Offer */}
              <div className="space-y-0.5">
                <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-[44px] xl:text-[48px] font-bold text-[#163D26] tracking-tight leading-[1.12]">
                  {comboData.title || 'The Botanical Combo Offer'}
                </h2>
              </div>

              {/* Paragraph Description */}
              <p className="text-stone-600 text-xs sm:text-sm lg:text-[14px] leading-relaxed max-w-lg">
                {comboData.subtitle || 'Complete Natural Care Set — Pure botanical formulations crafted for daily glow, softness, and care.'}
              </p>

              {/* Inside The Ritual - 3 Inspection Cards */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[10px] sm:text-[10.5px] font-bold tracking-[0.16em] uppercase">
                  <span className="text-stone-500">INSIDE THE RITUAL</span>
                  <span className="text-stone-400 font-medium tracking-[0.14em]">
                    {selectedProduct ? 'CLICK AGAIN TO VIEW TRIO' : 'TAP TO INSPECT'}
                  </span>
                </div>

                {/* 3 Item Cards Grid (Single row 3-column equal-width on mobile) */}
                <div className="grid grid-cols-3 gap-1.5 min-[390px]:gap-2 sm:gap-3 w-full">
                  {products.map((item) => {
                    const isSelected = selectedProduct === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedProduct(isSelected ? null : item.id)}
                        className={`group relative p-2 min-[390px]:p-2.5 sm:p-3 rounded-xl border transition-all duration-300 cursor-pointer select-none text-left ${
                          isSelected 
                            ? 'bg-white border-[#163D26] shadow-sm ring-1 ring-[#163D26]/30 -translate-y-0.5' 
                            : 'bg-white/80 hover:bg-white border-[#E9DFCE] hover:border-[#163D26]/40 shadow-2xs hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[9.5px] min-[390px]:text-[10px] sm:text-[11px] font-semibold text-stone-400 mb-0.5 sm:mb-1">
                          <span className={isSelected ? 'text-[#163D26] font-bold' : 'group-hover:text-[#163D26] transition-colors'}>
                            {item.num}
                          </span>
                          <span className="text-stone-400 text-[9px] min-[390px]:text-[9.5px] sm:text-[10.5px]">{item.weight}</span>
                        </div>
                        <h4 className="font-bold text-stone-800 text-[10.5px] min-[390px]:text-[11.5px] sm:text-[13px] leading-tight sm:leading-snug group-hover:text-[#163D26] transition-colors">
                          {item.name}
                        </h4>
                        <p className="text-[9px] min-[390px]:text-[9.5px] sm:text-[10.5px] text-stone-500 leading-tight mt-0.5">
                          {item.benefit}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pricing & CTA Button Row */}
              <div className="pt-2 sm:pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E8DEC8]/60">
                {/* Price Cluster with Smooth Price-Drop Countdown Animation */}
                <div
                  ref={priceContainerRef}
                  onClick={startPriceAnimation}
                  title="Click to replay price drop animation"
                  className="space-y-1 cursor-pointer select-none group/price transition-opacity duration-200"
                >
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <div className="relative inline-flex items-baseline">
                      <span
                        className={`font-serif font-bold text-3xl sm:text-4xl tracking-tight tabular-nums transition-all duration-300 ${
                          justSettled
                            ? 'text-[#163D26] scale-110 drop-shadow-[0_2px_10px_rgba(22,61,38,0.25)]'
                            : isPriceAnimating
                            ? 'text-[#1E6B35] scale-105'
                            : 'text-[#163D26] scale-100'
                        }`}
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        ₹{comboData.price || displayPrice}
                      </span>
                      {isPriceAnimating && (
                        <span className="ml-1 text-xs font-bold text-[#1E6B35] animate-bounce">
                          ↓
                        </span>
                      )}
                    </div>
                    <span className="text-sm sm:text-base text-stone-400 line-through font-normal">
                      ₹{comboData.original_price || 898}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#E3EFE5] text-[#1E6B35] border border-[#CFE5D4] text-[11px] font-bold tracking-tight transition-all duration-500 ${
                        priceSettled ? 'opacity-100 scale-100 shadow-2xs' : 'opacity-80 scale-95'
                      }`}
                    >
                      {comboData.discount_label || 'Save ₹99 (11% OFF)'}
                    </span>
                  </div>
                  <div className="text-[10.5px] sm:text-[11px] font-medium text-stone-500 tracking-tight flex items-center gap-1.5 flex-wrap">
                    <span>Herbal Care</span>
                    <span className="text-stone-300">•</span>
                    <span>Gentle &amp; Safe</span>
                    <span className="text-stone-300">•</span>
                    <span>No Harsh Chemicals</span>
                  </div>
                </div>

                {/* Buy Combo Now CTA Button */}
                <button
                  id="grab-offer-btn"
                  type="button"
                  onClick={handleBuyCombo}
                  disabled={loading}
                  className="btn-luxury-primary inline-flex items-center justify-center gap-2 py-3.5 px-6 sm:px-7 rounded-full text-white font-semibold text-xs sm:text-sm group cursor-pointer disabled:opacity-75 whitespace-nowrap shrink-0"
                  aria-label={`Buy Combo Now for ₹${comboData.price || 799}`}
                >
                  <svg className="w-4 h-4 text-white/90 icon-hover-bag" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <span>{loading ? 'Adding Combo...' : (comboData.cta_primary_label || 'Buy Combo Now')}</span>
                  <span className="btn-arrow font-bold icon-hover-arrow">&rarr;</span>
                </button>
              </div>

            </div>

            {/* Right Product Showcase Visual Column with Exact Hero Section Animating Setup (Mobile: Order 1 First) */}
            <div className="w-full lg:w-[52%] xl:w-[54%] flex flex-col items-center justify-center relative px-4 pt-5 pb-2 sm:p-6 lg:p-8 select-none order-1 lg:order-2">
              
              {/* Top Control Bar: Open / Sealed Switcher */}
              <div className="w-full flex items-center justify-between sm:justify-end gap-3 mb-2 px-2 z-20">
                {selectedProduct && (
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="text-[11px] font-bold text-[#163D26] hover:text-[#C28328] transition-colors flex items-center gap-1 cursor-pointer bg-white/70 px-3 py-1 rounded-full border border-[#E9DFCE]"
                  >
                    <span>&larr; View Full Trio</span>
                  </button>
                )}

                {/* Exact Switcher Pill (Open Ritual | Sealed Pack) */}
                <div 
                  className="inline-flex items-center p-0.5 rounded-full bg-white/90 backdrop-blur-md border border-[#E0D5C1] shadow-2xs"
                  role="tablist"
                  aria-label="Combo Open/Close State Switcher"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isOpen}
                    onClick={() => setIsOpen(true)}
                    className={`px-3 sm:px-3.5 py-1 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer ${
                      isOpen 
                        ? 'bg-[#163D26] text-white shadow-sm' 
                        : 'text-stone-600 hover:text-[#163D26]'
                    }`}
                  >
                    Open Ritual
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isOpen}
                    onClick={() => setIsOpen(false)}
                    className={`px-3 sm:px-3.5 py-1 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer ${
                      !isOpen 
                        ? 'bg-[#163D26] text-white shadow-sm' 
                        : 'text-stone-600 hover:text-[#163D26]'
                    }`}
                  >
                    Sealed Pack
                  </button>
                </div>
              </div>

              {/* Interactive 3D Product Stage */}
              <div 
                className="relative w-full max-w-[560px] sm:max-w-[620px] lg:max-w-[680px] h-[320px] sm:h-[380px] lg:h-[430px] flex items-center justify-center cursor-pointer group select-none"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={() => setIsOpen(prev => !prev)}
                title="Click or hover to toggle open & closed packaging"
              >
                
                {/* Champagne Sparkles Layer (Revealed on Open) */}
                <div 
                  className={`champagne-sparkles-wrap pointer-events-none select-none transition-opacity duration-700 ${
                    isRevealed ? 'opacity-100' : 'opacity-0'
                  }`}
                  aria-hidden="true"
                >
                  <span className="c-sparkle c-sparkle-1">✦</span>
                  <span className="c-sparkle c-sparkle-2">✧</span>
                  <span className="c-sparkle c-sparkle-3">✦</span>
                  <span className="c-sparkle c-sparkle-4">✧</span>
                </div>

                {/* Soft Ambient Warmth Layer */}
                <div 
                  className={`champagne-gold-glow pointer-events-none transition-opacity duration-700 ${
                    isRevealed ? 'opacity-100 scale-105' : 'opacity-0 scale-95'
                  }`} 
                  aria-hidden="true"
                />

                {/* MODE 1: INDIVIDUAL PRODUCT INSPECTION (When a card is clicked) */}
                {activeItem ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    
                    {/* Closed View Layer */}
                    <div 
                      className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ease-out select-none pointer-events-none ${
                        isRevealed 
                          ? 'opacity-0 scale-95 translate-y-3 blur-[0.5px]' 
                          : 'opacity-100 scale-100 translate-y-0'
                      }`}
                    >
                      <img
                        src={activeItem.closedImg}
                        alt={`${activeItem.name} Sealed Packaging`}
                        className="max-w-[70%] max-h-[80%] object-contain drop-shadow-md"
                      />
                    </div>

                    {/* Open View Layer */}
                    <div 
                      className={`absolute inset-0 flex items-center justify-center transition-all duration-700 cubic-bezier(0.2, 0.9, 0.3, 1.15) select-none pointer-events-none ${
                        isRevealed 
                          ? 'opacity-100 scale-105 -translate-y-3 drop-shadow-2xl' 
                          : 'opacity-0 scale-95 translate-y-3 blur-[0.5px]'
                      }`}
                    >
                      <img
                        src={activeItem.openImg}
                        alt={`${activeItem.name} Open Packaging with Revealed Product`}
                        className="max-w-[75%] max-h-[85%] object-contain drop-shadow-xl"
                      />
                    </div>

                  </div>
                ) : (
                  /* MODE 2: SIGNATURE TRIO STAGE (Original Soaps with Transparent Background) */
                  <div className="relative w-full h-full flex items-center justify-center p-2 sm:p-4">
                    
                    {/* Sealed Trio Layer */}
                    <div 
                      className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ease-out select-none pointer-events-none ${
                        isRevealed 
                          ? 'opacity-0 scale-[0.96] translate-y-2' 
                          : 'opacity-100 scale-100 translate-y-0'
                      }`}
                    >
                      <img
                        src={comboData.image_closed || "/assets/botanical_combo_original_soaps_closed.png"}
                        alt="EarthGlaze Botanical Combo - Original Sealed Soaps & Lip Balm Packaging"
                        className="w-full h-full max-h-[92%] object-contain object-center drop-shadow-[0_12px_24px_rgba(22,61,38,0.14)]"
                      />
                    </div>

                    {/* Open Trio Layer */}
                    <div 
                      className={`absolute inset-0 flex items-center justify-center transition-all duration-700 cubic-bezier(0.2, 0.9, 0.3, 1.15) select-none pointer-events-none ${
                        isRevealed 
                          ? 'opacity-100 scale-[1.02] -translate-y-1 drop-shadow-[0_18px_32px_rgba(22,61,38,0.2)]' 
                          : 'opacity-0 scale-[0.96] translate-y-2'
                      }`}
                    >
                      <img
                        src={comboData.image_open || "/assets/botanical_combo_original_soaps_open.png"}
                        alt="EarthGlaze Botanical Combo - Original Opened Artisan Soaps & Ruby Lip Balm"
                        className="w-full h-full max-h-[95%] object-contain object-center drop-shadow-[0_18px_32px_rgba(22,61,38,0.2)]"
                      />
                    </div>

                  </div>
                )}

              </div>

              {/* Helper Indicator Below Stage */}
              <div className="flex items-center justify-center mt-1 z-20">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/70 backdrop-blur-xs border border-stone-200/60 shadow-2xs text-stone-600 text-[10px] sm:text-[11px] font-medium tracking-wide">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E18232] animate-pulse shrink-0"></span>
                  <span>{isRevealed ? 'Balm Open • Hover or tap to Seal packaging' : 'Sealed • Hover or tap to Open ritual'}</span>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
