'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '../../context/CartContext';
import { useSiteContent } from '../../hooks/useSiteContent';
import api from '../../lib/api';

// Products matching reference image exactly with HD photography
const SHOP_PRODUCTS = [
  {
    id: 1,
    slug: 'manjistha-soap',
    name: 'Manjistha Soap',
    category: 'Soaps',
    price: 349,
    original_price: 399,
    rating: 4.9,
    reviews: 428,
    benefits: ['Brightening', 'Pore Cleansing'],
    image: '/assets/shop_card_manjistha_hd.png',
    tagline: 'Deeply purifies skin, clears blemishes, and restores natural radiance.',
    inStock: true
  },
  {
    id: 2,
    slug: 'goat-milk-soap',
    name: 'Goat Milk Soap',
    category: 'Soaps',
    price: 349,
    original_price: 399,
    rating: 4.8,
    reviews: 512,
    benefits: ['Nourishing', 'Moisturizing'],
    image: '/assets/shop_card_goatmilk_hd.png',
    tagline: 'Ultra-creamy nourishment with bio-compatible lactic acid and shea butter.',
    inStock: true
  },
  {
    id: 3,
    slug: 'beetroot-lip-balm',
    name: 'Beetroot Lip Balm',
    category: 'Lip Care',
    price: 249,
    original_price: 299,
    rating: 4.9,
    reviews: 396,
    benefits: ['Nourishing', 'Moisturizing', 'Brightening'],
    image: '/assets/shop_card_lipbalm_hd.png',
    tagline: 'Infused with pure beetroot extract for naturally tinted, supple lips.',
    inStock: true
  }
];

export default function ShopPage() {
  const { addToCart } = useCart();
  const { getSection } = useSiteContent();
  const shopData = getSection('shop', 'hero');
  const whyEarthglaze = getSection('shop', 'why_earthglaze');
  const promoBanner = getSection('shop', 'promo_banner');
  const [dbProducts, setDbProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [activeTab, setActiveTab] = useState('All Products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedBenefits, setSelectedBenefits] = useState([]);
  const [maxPrice, setMaxPrice] = useState(2000);
  const [minPrice, setMinPrice] = useState(0);
  const [sortBy, setSortBy] = useState('featured');
  const [wishlist, setWishlist] = useState({});
  const [toastMessage, setToastMessage] = useState('');
  
  // Requirement: Hide left filter sidebar by default, toggle on button click
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDbProducts() {
      try {
        const res = await api.products.getAll();
        if (active && res.success && Array.isArray(res.products)) {
          const formatted = res.products.map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            category: p.category?.name || p.category_name || p.category || 'Soaps',
            price: Number(p.sale_price || p.price),
            original_price: Number(p.original_price || p.price),
            rating: Number(p.rating || 4.8),
            reviews: p.review_count || 0,
            benefits: p.benefits ? String(p.benefits).split(',').map((s) => s.trim()).filter(Boolean) : ['Natural Care'],
            image: p.image || p.image_photo || p.image_closed || '/assets/shop_card_manjistha_hd.png',
            image_closed: p.image_closed || p.image,
            image_open: p.image_open || p.image_closed || p.image,
            tagline: p.tagline || p.description,
            stock_qty: Number(p.stock_qty ?? 0),
            inStock: Number(p.stock_qty ?? 0) > 0,
          }));
          setDbProducts(formatted);
        }
      } catch (err) {
        console.error('Failed to load products from database:', err);
      } finally {
        if (active) setLoadingProducts(false);
      }
    }
    loadDbProducts();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('filters') === 'open' || params.get('filters') === 'true' || params.get('filter') === '1') {
        setShowFilters(true);
      }
    }
  }, []);

  // Wishlist toggle
  const toggleWishlist = (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist(prev => {
      const nextState = !prev[id];
      setToastMessage(nextState ? 'Added to Wishlist' : 'Removed from Wishlist');
      setTimeout(() => setToastMessage(''), 2200);
      return { ...prev, [id]: nextState };
    });
  };

  // Add to cart handler with reactive context
  const handleAddToCart = async (product, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const res = await addToCart(product.id, 1);
    if (res.success) {
      setToastMessage(`Added ${product.name} to Cart`);
    } else {
      setToastMessage(res.message || 'Added to cart');
    }
    setTimeout(() => setToastMessage(''), 2600);
  };

  // Active filter count for badge
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategories.length > 0) count += selectedCategories.length;
    if (selectedBenefits.length > 0) count += selectedBenefits.length;
    if (maxPrice < 400 || minPrice > 120) count += 1;
    return count;
  }, [selectedCategories, selectedBenefits, minPrice, maxPrice]);

  // Reset all filters
  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedBenefits([]);
    setMinPrice(120);
    setMaxPrice(400);
    setActiveTab('All Products');
  };

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return dbProducts.filter(product => {
      // 1. Top tabs filter
      if (activeTab !== 'All Products' && product.category !== activeTab) return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${product.name} ${product.tagline || ''} ${product.category || ''} ${(product.benefits || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      // 2. Sidebar category checkboxes
      if (selectedCategories.length > 0 && !selectedCategories.includes(product.category)) {
        return false;
      }

      // 3. Price range
      if (product.price < minPrice || product.price > maxPrice) {
        return false;
      }

      // 4. Skin benefits
      if (selectedBenefits.length > 0) {
        const hasBenefit = selectedBenefits.some(b => product.benefits?.includes(b));
        if (!hasBenefit) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return 0; // featured
    });
  }, [dbProducts, activeTab, searchQuery, selectedCategories, minPrice, maxPrice, selectedBenefits, sortBy]);

  const handleCategoryChange = (cat) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleBenefitChange = (benefit) => {
    setSelectedBenefits(prev => 
      prev.includes(benefit) ? prev.filter(b => b !== benefit) : [...prev, benefit]
    );
  };

  return (
    <div className="w-full bg-[#FAF7F2] font-sans text-[#1E3B2B] overflow-x-hidden selection:bg-[#235327] selection:text-white">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0D2D1C] text-white px-5 py-3 rounded-full shadow-2xl border border-emerald-500/30 flex items-center gap-3 animate-fadeIn">
          <span className="w-6 h-6 rounded-full bg-[#235327] flex items-center justify-center text-xs font-bold">✓</span>
          <span className="text-sm font-semibold">{toastMessage}</span>
          <Link href="/cart" className="ml-2 text-xs font-bold text-amber-300 underline underline-offset-2 hover:text-white">
            View Cart
          </Link>
        </div>
      )}

      {/* =========================================================================
          SECTION 1: HERO BANNER (Clean, Balanced & CMS-Driven)
          ========================================================================= */}
      {shopData.enabled !== false && (
      <section className="relative bg-[#FAF7F2] pt-5 sm:pt-7 pb-8 sm:pb-10 overflow-hidden border-b border-[#E6DEC8]/70">
        {shopData.bg_image && (
          <div className="hidden md:block absolute inset-0 pointer-events-none select-none z-0">
            <img src={shopData.bg_image} alt="" className="w-full h-full object-cover opacity-25" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/80 to-[#FAF7F2]/50" />
          </div>
        )}
        {shopData.mobile_bg_image && (
          <div className="md:hidden absolute inset-0 pointer-events-none select-none z-0">
            <img src={shopData.mobile_bg_image} alt="" className="w-full h-full object-cover opacity-20" />
            <div className="absolute inset-0 bg-[#FAF7F2]/75" />
          </div>
        )}

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 relative z-10">
          <nav className="flex items-center gap-2 text-xs text-stone-500 mb-4 font-sans">
            <Link href="/" className="hover:text-[#1E3B2B] transition-colors">Home</Link>
            <span className="text-stone-400">&rsaquo;</span>
            <span className="text-[#1E3B2B] font-semibold">Shop</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-3">
              {shopData.eyebrow && (
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#2E6B3E]">
                  {shopData.eyebrow}
                </span>
              )}
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#1E3B2B] leading-[1.12] tracking-tight">
                {shopData.title || (
                  <>
                    Shop Our <span className="text-[#C28328] italic font-normal">Natural Skincare Range</span>
                  </>
                )}
              </h1>
              <p className="text-sm sm:text-base text-[#5C6B5E] max-w-lg leading-relaxed">
                {shopData.subtitle || 'Pure, plant-based essentials crafted for healthy, radiant skin.'}
              </p>
              {shopData.promo_banner && (
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3B2B] bg-[#EAF2EC] border border-[#CFE0D2] px-3.5 py-1.5 rounded-full">
                  <span>{shopData.promo_banner}</span>
                </p>
              )}
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="w-full max-w-[440px] flex items-center justify-center">
                <img
                  src={shopData.collection_image || '/assets/shop_natural_skincare_collection_showcase.png'}
                  alt={shopData.title || 'EarthGlaze Natural Skincare Collection'}
                  className="w-full max-h-[260px] object-contain select-none pointer-events-none"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* =========================================================================
          SECTION 2: CATEGORY FILTER PILLS, TOGGLE BUTTON & SORTING BAR
          ========================================================================= */}
      <section className="py-6 sm:py-8 bg-[#FAF7F2]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
          
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            
            {/* Category Tabs (Capsule Pill Buttons) */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              
              {/* Tab 1: All Products */}
              <button
                type="button"
                onClick={() => { setActiveTab('All Products'); setSelectedCategories([]); }}
                className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 shadow-2xs cursor-pointer ${
                  activeTab === 'All Products'
                    ? 'bg-[#103B23] text-white shadow-sm'
                    : 'bg-[#F3EFE6] text-[#1E3B2B] hover:bg-white border border-[#E8DEC8]/80'
                }`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M4 4h4v4H4V4zm6 0h4v4h-4V4zm6 0h4v4h-4V4zM4 10h4v4H4v-4zm6 0h4v4h-4v-4zm6 0h4v4h-4v-4zM4 16h4v4H4v-4zm6 0h4v4h-4v-4zm6 0h4v4h-4v-4z"/>
                </svg>
                <span>All Products</span>
              </button>

              {/* Tab 2: Soaps */}
              <button
                type="button"
                onClick={() => { setActiveTab('Soaps'); setSelectedCategories([]); }}
                className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 shadow-2xs cursor-pointer ${
                  activeTab === 'Soaps'
                    ? 'bg-[#103B23] text-white shadow-sm'
                    : 'bg-[#F3EFE6] text-[#1E3B2B] hover:bg-white border border-[#E8DEC8]/80'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <rect x="3" y="6" width="18" height="12" rx="3"/>
                  <path d="M7 10h10M7 14h6"/>
                </svg>
                <span>Soaps</span>
              </button>

              {/* Tab 3: Lip Care */}
              <button
                type="button"
                onClick={() => { setActiveTab('Lip Care'); setSelectedCategories([]); }}
                className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 shadow-2xs cursor-pointer ${
                  activeTab === 'Lip Care'
                    ? 'bg-[#103B23] text-white shadow-sm'
                    : 'bg-[#F3EFE6] text-[#1E3B2B] hover:bg-white border border-[#E8DEC8]/80'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 0 0 9-9c0-2-2-4-5-4s-3 2-4 2-1-2-4-2-5 2-5 4a9 9 0 0 0 9 9z"/>
                </svg>
                <span>Lip Care</span>
              </button>

            </div>

            {/* Right Controls: Search + Filter Toggle Button + Sort By Dropdown */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 w-full md:w-auto">
              <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search skincare..."
                  aria-label="Search products"
                  className="w-full sm:w-48 lg:w-56 pl-8 pr-3 py-2 rounded-full bg-white border border-[#E8DEC8] text-xs text-[#1E3B2B] placeholder:text-stone-400 focus:outline-none focus:border-[#103B23]"
                />
                <svg className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                </svg>
              </div>
              
              {/* FILTERS TOGGLE BUTTON (Requirement: Hidden by default, smooth toggle, expands full-width when collapsed) */}
              <button
                type="button"
                onClick={() => setShowFilters(prev => !prev)}
                className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 shadow-2xs border cursor-pointer ${
                  showFilters
                    ? 'bg-[#103B23] text-white border-[#103B23] shadow-sm'
                    : 'bg-white text-[#1E3B2B] border-[#E8DEC8] hover:bg-[#FAF5ED]'
                }`}
                aria-expanded={showFilters}
                aria-label="Toggle filter sidebar"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                <span>{showFilters ? 'Hide Filters' : 'Filters'}</span>
                {activeFiltersCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#C28328] text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm text-stone-500 font-medium whitespace-nowrap">Sort by:</span>
                <div className="relative">
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none bg-white border border-[#E8DEC8] rounded-full px-4 py-2 pr-9 text-xs sm:text-sm font-semibold text-[#1E3B2B] hover:border-[#103B23] focus:outline-none focus:ring-1 focus:ring-[#103B23] cursor-pointer shadow-2xs transition"
                  >
                    <option value="featured">Featured</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-stone-500">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/>
                    </svg>
                  </div>
                </div>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* =========================================================================
          SECTION 3: MAIN PRODUCTS BODY (Collapsible Sidebar + Fluid Full-Width Grid)
          ========================================================================= */}
      <section className="pb-16 sm:pb-24 bg-[#FAF7F2]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
          
          <div className="flex flex-col lg:flex-row gap-8 items-start relative transition-all duration-500 ease-in-out">
            
            {/* -------------------------------------------------------------------
                LEFT SIDEBAR: Categories, Price Range, Skin Benefits
                (Collapsible: Hidden by default, smooth slide/expansion when toggled)
                ------------------------------------------------------------------- */}
            <aside 
              className={`transition-all duration-500 ease-in-out shrink-0 overflow-hidden ${
                showFilters 
                  ? 'w-full lg:w-[280px] max-h-[1400px] opacity-100 transform translate-x-0 mb-6 lg:mb-0' 
                  : 'w-0 max-h-0 opacity-0 pointer-events-none transform -translate-x-6 lg:-translate-x-8'
              }`}
            >
              <div className="w-full lg:w-[280px] bg-white rounded-[24px] p-6 border border-[#E8DEC8] shadow-2xs space-y-6">
                
                {/* Header with Clear button */}
                <div className="flex items-center justify-between pb-4 border-b border-[#E8DEC8]/80">
                  <h3 className="font-serif font-bold text-lg text-[#1E3B2B] tracking-tight">
                    Filters
                  </h3>
                  {activeFiltersCount > 0 && (
                    <button 
                      type="button" 
                      onClick={resetFilters}
                      className="text-xs font-semibold text-[#C28328] hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {/* Filter 1: Categories */}
                <div className="space-y-3 pb-5 border-b border-[#E8DEC8]/80">
                  <h4 className="font-semibold text-sm text-[#1E3B2B]">
                    Categories
                  </h4>
                  <div className="space-y-2.5">
                    <label className="flex items-center justify-between text-xs sm:text-sm text-stone-600 hover:text-[#103B23] cursor-pointer">
                      <div className="flex items-center gap-2.5">
                        <input 
                          type="checkbox" 
                          checked={selectedCategories.includes('Soaps')}
                          onChange={() => handleCategoryChange('Soaps')}
                          className="w-4 h-4 rounded border-[#D8CEBA] text-[#103B23] focus:ring-[#103B23] cursor-pointer accent-[#103B23]"
                        />
                        <span>Soaps</span>
                      </div>
                      <span className="text-xs text-stone-400 font-medium">(2)</span>
                    </label>

                    <label className="flex items-center justify-between text-xs sm:text-sm text-stone-600 hover:text-[#103B23] cursor-pointer">
                      <div className="flex items-center gap-2.5">
                        <input 
                          type="checkbox" 
                          checked={selectedCategories.includes('Lip Care')}
                          onChange={() => handleCategoryChange('Lip Care')}
                          className="w-4 h-4 rounded border-[#D8CEBA] text-[#103B23] focus:ring-[#103B23] cursor-pointer accent-[#103B23]"
                        />
                        <span>Lip Care</span>
                      </div>
                      <span className="text-xs text-stone-400 font-medium">(1)</span>
                    </label>
                  </div>
                </div>

                {/* Filter 2: Price Range Slider */}
                <div className="space-y-3 pb-5 border-b border-[#E8DEC8]/80">
                  <h4 className="font-semibold text-sm text-[#1E3B2B]">
                    Price Range
                  </h4>
                  <div className="space-y-3">
                    <input 
                      type="range" 
                      min="120" 
                      max="400" 
                      step="10"
                      value={maxPrice} 
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-full accent-[#103B23] cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-xs font-semibold text-[#1E3B2B]">
                      <span>₹120</span>
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF5ED] border border-[#E8DEC8]">
                        ₹{minPrice} &ndash; ₹{maxPrice}
                      </span>
                      <span>₹400</span>
                    </div>
                  </div>
                </div>

                {/* Filter 3: Skin Benefit Checkboxes */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-[#1E3B2B]">
                    Skin Benefit
                  </h4>
                  <div className="space-y-2.5">
                    {['Brightening', 'Nourishing', 'Pore Cleansing', 'Moisturizing'].map(benefit => (
                      <label key={benefit} className="flex items-center gap-2.5 text-xs sm:text-sm text-stone-600 hover:text-[#103B23] cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={selectedBenefits.includes(benefit)}
                          onChange={() => handleBenefitChange(benefit)}
                          className="w-4 h-4 rounded border-[#D8CEBA] text-[#103B23] focus:ring-[#103B23] cursor-pointer accent-[#103B23]"
                        />
                        <span>{benefit}</span>
                      </label>
                    ))}
                  </div>
                </div>

              </div>
            </aside>

            {/* -------------------------------------------------------------------
                RIGHT / FULL-WIDTH: Product Grid Area
                (When filters collapsed, spans 100% full-width with 3 large luxury cards)
                ------------------------------------------------------------------- */}
            <div className="flex-1 w-full transition-all duration-500 ease-in-out">
              
              {/* Heading: Our Products (3) */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif font-bold text-2xl sm:text-3xl text-[#1E3B2B] tracking-tight">
                  Our Products <span className="text-[#5C6B5E] text-lg font-normal">({filteredProducts.length})</span>
                </h2>

                {/* Filter indicator pill if filters collapsed but active */}
                {!showFilters && activeFiltersCount > 0 && (
                  <button 
                    type="button" 
                    onClick={() => setShowFilters(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF5ED] border border-[#C28328]/40 text-[#C28328] text-xs font-semibold hover:bg-white cursor-pointer"
                  >
                    <span>{activeFiltersCount} active filter{activeFiltersCount > 1 ? 's' : ''}</span>
                    <span className="text-[10px]">&rarr;</span>
                  </button>
                )}
              </div>

              {/* Product Cards Grid */}
              {filteredProducts.length === 0 ? (
                <div className="w-full bg-white rounded-[24px] p-12 text-center border border-[#E8DEC8] space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#FAF5ED] flex items-center justify-center text-stone-400">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </div>
                  <h3 className="font-serif font-bold text-xl text-[#1E3B2B]">No products found</h3>
                  <p className="text-sm text-stone-500 max-w-md mx-auto">
                    Try adjusting your category or price filters to see more of our natural skincare essentials.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#103B23] text-white text-xs font-semibold hover:bg-[#194E31] transition shadow-sm cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div id="products-grid" className={`grid gap-4 sm:gap-5 transition-all duration-300 ${
                  showFilters
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                }`}>
                  {filteredProducts.map((product) => {
                    const isWishlisted = !!wishlist[product.id];
                    const hasDiscount = product.original_price && product.original_price > product.price;
                    return (
                      <div 
                        key={product.id}
                        className="bg-white rounded-2xl overflow-hidden border border-[#E6DEC8] shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group hover:-translate-y-0.5 h-full"
                      >
                        <div>
                          {/* Image Container with Wishlist Heart */}
                          <div className="relative w-full aspect-[4/3] bg-[#FAF7F2] border-b border-[#F1EBE0] overflow-hidden">
                            <Link href={`/product?id=${product.slug || product.id}`} className="block w-full h-full p-3">
                              <img 
                                src={product.image} 
                                alt={product.name} 
                                className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                                loading="lazy"
                              />
                            </Link>

                            {!product.inStock && (
                              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
                                Out of Stock
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(product.id, e)}
                              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#E6DEC8] flex items-center justify-center transition shadow-2xs cursor-pointer z-10"
                              aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                            >
                              <svg 
                                className={`w-4 h-4 transition-colors ${
                                  isWishlisted 
                                    ? 'fill-rose-500 text-rose-500' 
                                    : 'fill-none text-stone-700 hover:text-rose-500'
                                }`} 
                                stroke="currentColor" 
                                strokeWidth="2" 
                                viewBox="0 0 24 24"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                              </svg>
                            </button>
                          </div>

                          {/* Card Content Body */}
                          <div className="p-4 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#2E6B3E]">
                              {product.category}
                            </span>

                            <Link href={`/product?id=${product.slug || product.id}`} className="block">
                              <h3 className="font-serif font-bold text-base sm:text-lg text-[#1E3B2B] leading-snug group-hover:text-[#103B23] transition-colors line-clamp-1">
                                {product.name}
                              </h3>
                            </Link>

                            <p className="text-xs text-[#5C6B5E] line-clamp-2 min-h-[32px]">
                              {product.tagline}
                            </p>

                            <div className="flex items-center gap-1.5 text-[11px] text-[#5C6B5E] font-medium pt-0.5">
                              <span className="text-[#C28328]">★</span>
                              <span className="font-semibold text-stone-800">{product.rating}</span>
                              <span className="text-stone-400">({product.reviews})</span>
                            </div>
                          </div>
                        </div>

                        {/* Bottom Price & Aligned Add to Cart Row */}
                        <div className="px-4 pb-4 pt-2 border-t border-[#F4EFE4] flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-bold text-lg text-[#103B23]">
                              ₹{product.price}
                            </span>
                            {hasDiscount && (
                              <span className="text-xs text-stone-400 line-through">
                                ₹{product.original_price}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!product.inStock}
                            onClick={(e) => handleAddToCart(product, e)}
                            className="py-2 px-4 rounded-full bg-[#103B23] hover:bg-[#194E31] disabled:bg-stone-300 text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                          >
                            {product.inStock ? 'Add to Cart' : 'Sold Out'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>

          </div>

        </div>
      </section>

      {/* =========================================================================
          SECTION 4: "Why EarthGlaze?" & "Nature's Care for Your Skin" (CMS-Driven)
          ========================================================================= */}
      {(whyEarthglaze.enabled !== false || promoBanner.enabled !== false) && (
      <section className="py-6 sm:py-8 bg-[#FAF7F2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {whyEarthglaze.enabled !== false && (
              <div className={`${promoBanner.enabled !== false ? 'lg:col-span-4' : 'lg:col-span-12'} bg-[#EAF3E8] rounded-2xl p-6 border border-[#D5E6D2] flex flex-col justify-between shadow-2xs`}>
                <div className="space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2E6B3E]">
                    {whyEarthglaze.eyebrow || 'Why EarthGlaze'}
                  </span>
                  <h3 className="font-serif font-bold text-2xl text-[#1E3B2B] leading-tight">
                    {whyEarthglaze.title || 'Why EarthGlaze?'}
                  </h3>
                  {whyEarthglaze.subtitle && (
                    <p className="text-xs text-[#4A5568] leading-relaxed">{whyEarthglaze.subtitle}</p>
                  )}
                  <ul className="space-y-2.5 pt-1 text-xs sm:text-sm text-[#1E3B2B] font-medium">
                    {(Array.isArray(whyEarthglaze.points) ? whyEarthglaze.points : []).filter((pt) => pt.enabled !== false).map((pt, idx) => (
                      <li key={pt.id || idx} className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#103B23] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                          ✓
                        </span>
                        <div>
                          <span className="font-bold">{pt.title}</span>
                          {pt.desc && <span className="block text-[11px] text-[#5C6B5E] font-normal">{pt.desc}</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                {whyEarthglaze.cta_label && (
                  <div className="pt-4">
                    <Link
                      href={whyEarthglaze.cta_link || '/about'}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#103B23] hover:underline"
                    >
                      <span>{whyEarthglaze.cta_label}</span>
                      <span>&rarr;</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {promoBanner.enabled !== false && (
              <div className={`${whyEarthglaze.enabled !== false ? 'lg:col-span-8' : 'lg:col-span-12'} bg-[#FAF5ED] rounded-2xl p-6 sm:p-8 border border-[#E6DEC8] flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xs relative overflow-hidden`}>
                {promoBanner.bg_image && (
                  <img
                    src={promoBanner.bg_image}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-3 max-w-md relative z-10 text-left">
                  {promoBanner.eyebrow && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C28328]">
                      {promoBanner.eyebrow}
                    </span>
                  )}
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#1E3B2B] leading-snug">
                    {promoBanner.title || "Nature's Care for Your Skin"}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C6B5E] leading-relaxed">
                    {promoBanner.subtitle || 'Explore our plant-powered soaps and lip care essentials.'}
                  </p>
                  <div className="pt-1">
                    <Link
                      href={promoBanner.cta_link || '#products-grid'}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#103B23] hover:bg-[#194E31] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs"
                    >
                      <span>{promoBanner.cta_label || 'Shop the Collection'}</span>
                      <span>&rarr;</span>
                    </Link>
                  </div>
                </div>

                <div className="relative w-full md:w-[46%] flex justify-center md:justify-end z-10">
                  <img
                    src={promoBanner.image || '/assets/shop_natural_skincare_collection_showcase.png'}
                    alt={promoBanner.title || "Nature's Care for Your Skin"}
                    className="w-full max-w-[320px] max-h-[220px] object-contain select-none pointer-events-none"
                    loading="lazy"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      {/* =========================================================================
          SECTION 5: BOTTOM TRUST PILL BADGES
          ========================================================================= */}
      <section className="pb-16 sm:pb-20 bg-[#FAF7F2]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
          
          <div className="bg-white rounded-[24px] py-6 px-6 sm:px-10 border border-[#E8DEC8] shadow-2xs grid grid-cols-2 md:grid-cols-4 gap-6 items-center">
            
            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-3">
              <div className="w-11 h-11 rounded-full bg-[#EBF3EA] flex items-center justify-center text-[#103B23] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 0 0 9-9c0-2-2-4-5-4s-3 2-4 2-1-2-4-2-5 2-5 4a9 9 0 0 0 9 9z"/>
                </svg>
              </div>
              <div>
                <span className="block font-bold text-sm sm:text-base text-[#1E3B2B]">100%</span>
                <span className="text-xs text-[#5C6B5E]">Natural Ingredients</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-3">
              <div className="w-11 h-11 rounded-full bg-[#EBF3EA] flex items-center justify-center text-[#103B23] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
                </svg>
              </div>
              <div>
                <span className="block font-bold text-sm sm:text-base text-[#1E3B2B]">No Harsh</span>
                <span className="text-xs text-[#5C6B5E]">Chemicals</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-3">
              <div className="w-11 h-11 rounded-full bg-[#EBF3EA] flex items-center justify-center text-[#103B23] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                </svg>
              </div>
              <div>
                <span className="block font-bold text-sm sm:text-base text-[#1E3B2B]">Gentle on</span>
                <span className="text-xs text-[#5C6B5E]">All Skin Types</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-3">
              <div className="w-11 h-11 rounded-full bg-[#EBF3EA] flex items-center justify-center text-[#103B23] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
              </div>
              <div>
                <span className="block font-bold text-sm sm:text-base text-[#1E3B2B]">Eco-Conscious</span>
                <span className="text-xs text-[#5C6B5E]">Care</span>
              </div>
            </div>

          </div>

        </div>
      </section>

    </div>
  );
}
