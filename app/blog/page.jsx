'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import api from '../../lib/api';
import { useSiteContent } from '../../hooks/useSiteContent';

export default function BlogPage() {
  const { getSection } = useSiteContent();
  const blogLanding = getSection('blog', 'landing');

  const [dbPosts, setDbPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All Posts');
  const [currentPage, setCurrentPage] = useState(1);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  useEffect(() => {
    let active = true;
    api.blog
      .getPosts()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.posts)) {
          setDbPosts(res.posts);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingPosts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const articles = useMemo(() => {
    return dbPosts.map((p) => ({
      id: p.id,
      slug: p.slug || String(p.id),
      title: p.title,
      category: p.category || 'Skincare Tips',
      date: p.published_at || p.date || '',
      readTime: p.read_time || p.readTime || '4 min read',
      excerpt: p.excerpt || '',
      image: p.image_url || p.image || '/assets/blog_featured_aloe_clean.png',
      imageAlt: p.image_alt || p.title,
      author: p.author || 'EarthGlaze Botanical Team',
      is_featured: Boolean(p.is_featured),
    }));
  }, [dbPosts]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)));
    return ['All Posts', ...unique];
  }, [articles]);

  const featuredPost = useMemo(() => {
    if (articles.length === 0) return null;
    if (blogLanding.featured_slug) {
      const bySlug = articles.find((a) => a.slug === blogLanding.featured_slug);
      if (bySlug) return bySlug;
    }
    return articles.find((a) => a.is_featured) || articles[0];
  }, [articles, blogLanding.featured_slug]);

  const filteredArticles = useMemo(() => {
    if (activeCategory === 'All Posts') return articles;
    return articles.filter((a) => a.category === activeCategory);
  }, [articles, activeCategory]);

  const postsPerPage = Math.max(1, Number(blogLanding.posts_per_page) || 6);
  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / postsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedArticles = useMemo(() => {
    const start = (safePage - 1) * postsPerPage;
    return filteredArticles.slice(start, start + postsPerPage);
  }, [filteredArticles, safePage, postsPerPage]);

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      await api.contact.subscribeNewsletter(newsletterEmail);
      setNewsletterSubscribed(true);
      setNewsletterEmail('');
    } catch {}
  };

  return (
    <div className="w-full bg-[#FAF7F2] min-h-screen text-[#1E3B2B]">
      {/* ====================================================================
          1. HERO SECTION — Seamless Gradient Blend & Clean Green Wave
          ==================================================================== */}
      <section className="relative bg-[#FAF7F2] overflow-hidden border-b border-[#E6DEC8]/70">
        {/* Desktop Blended Hero Artwork (no hard edges or cutout seams) */}
        <div className="hidden md:block absolute inset-y-0 right-0 w-[62%] pointer-events-none select-none z-0">
          <img
            src={blogLanding.hero_image || '/assets/blog_hero_manjistha_seamless.png'}
            alt="EarthGlaze handcrafted botanical skincare"
            className="w-full h-full object-cover object-center [mask-image:linear-gradient(to_right,transparent_0%,black_32%,black_100%)]"
            loading="eager"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/45 to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-8 lg:px-10 relative z-10 py-10 sm:py-14 lg:py-16">
          <div className="max-w-xl space-y-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#5C6B5E] font-medium">
              <Link href="/" className="hover:text-[#1E3B2B] transition-colors">
                Home
              </Link>
              <span className="text-stone-400">&rsaquo;</span>
              <span className="text-[#1E3B2B] font-semibold">Blog</span>
            </nav>

            <div className="flex items-center gap-2.5">
              <span className="w-6 h-px bg-[#1E3B2B]/40" aria-hidden="true" />
              <span className="text-[11px] font-bold tracking-[0.2em] text-[#2E6B3E] uppercase">
                {blogLanding.eyebrow || 'Our Journal'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-serif font-bold text-[#1E3B2B] tracking-tight leading-[1.12]">
              {blogLanding.title || 'Skincare Insights & Natural'}{' '}
              <span className="italic font-normal text-[#C28328]">
                {blogLanding.title_highlight || 'Care Tips'}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed max-w-md">
              {blogLanding.subtitle ||
                'Expert advice, botanical ingredient insights and simple natural skincare routines from EarthGlaze.'}
            </p>

            <div className="pt-1">
              <a
                href="#articles"
                className="inline-flex items-center gap-2 py-2.5 px-6 rounded-full bg-[#1E3B2B] hover:bg-[#14291E] text-white font-semibold text-xs sm:text-sm shadow-sm transition-all duration-200 cursor-pointer"
              >
                <span>{blogLanding.cta_label || 'Explore Articles'}</span>
                <span>&rarr;</span>
              </a>
            </div>

            {/* Mobile Hero Image */}
            <div className="md:hidden pt-3">
              <img
                src={blogLanding.mobile_hero_image || blogLanding.hero_image || '/assets/blog_hero_manjistha_mobile.png'}
                alt="EarthGlaze handcrafted botanical skincare"
                className="w-full h-48 object-cover rounded-xl border border-[#E6DEC8]"
                loading="eager"
              />
            </div>
          </div>
        </div>

        {/* Subtle Botanical Green Wave Separator */}
        <div className="relative z-10 w-full overflow-hidden leading-none pointer-events-none" aria-hidden="true">
          <svg
            className="w-full h-5 sm:h-7 block"
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M0 32 C 360 8, 720 44, 1080 18 C 1260 6, 1380 18, 1440 26 L 1440 48 L 0 48 Z" fill="#E3EBE4" fillOpacity="0.6" />
            <path d="M0 38 C 420 20, 840 48, 1440 30 L 1440 48 L 0 48 Z" fill="#FAF7F2" />
          </svg>
        </div>
      </section>

      {/* ====================================================================
          2. FEATURED ARTICLE — Balanced Editorial Layout
          ==================================================================== */}
      {featuredPost && (
        <section className="pt-8 pb-6 bg-[#FAF7F2]" aria-label="Featured Skincare Article">
          <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-8 lg:px-10">
            <div className="bg-white rounded-2xl overflow-hidden border border-[#E6DEC8] shadow-xs grid grid-cols-1 md:grid-cols-12 items-stretch group">
              <div className="md:col-span-5 relative h-52 sm:h-60 md:h-[260px] overflow-hidden bg-[#F5EFE6]">
                <img
                  src={featuredPost.image}
                  alt={featuredPost.imageAlt}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.src = '/assets/blog_featured_aloe_clean.png';
                  }}
                />
              </div>

              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF2EC] text-[#1E3B2B] font-bold uppercase tracking-wider">
                    Featured
                  </span>
                  <span className="text-[#5C6B5E] font-medium">
                    {featuredPost.category} • {featuredPost.readTime}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl lg:text-[28px] font-serif font-bold text-[#1E3B2B] leading-snug">
                  {featuredPost.title}
                </h2>

                <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed line-clamp-2 max-w-xl">
                  {featuredPost.excerpt}
                </p>

                <div className="pt-1">
                  <Link
                    href={`/blog/${featuredPost.slug}`}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#1E3B2B] hover:bg-[#14291E] text-white font-semibold text-xs transition-colors"
                  >
                    <span>Read Full Article</span>
                    <span>&rarr;</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ====================================================================
          3. CATEGORY FILTERS & 3x2 ARTICLE GRID
          ==================================================================== */}
      <section id="articles" className="py-6 sm:py-8 bg-[#FAF7F2]" aria-label="Blog Articles">
        <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-8 lg:px-10 space-y-6">
          {/* Category Filter Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DEC8] pb-4">
            <h2 className="font-serif font-bold text-xl sm:text-2xl text-[#1E3B2B]">
              Latest <span className="italic font-normal text-[#C28328]">Articles</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter articles by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                    activeCategory === cat
                      ? 'bg-[#1E3B2B] text-white border-[#1E3B2B]'
                      : 'bg-white text-[#1E3B2B] border-[#E6DEC8] hover:border-[#1E3B2B]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Col Desktop / 2-Col Tablet / 1-Col Mobile Grid */}
          {loadingPosts && paginatedArticles.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-[320px] rounded-2xl bg-white border border-[#E6DEC8] animate-pulse" />
              ))}
            </div>
          ) : paginatedArticles.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6DEC8] p-10 text-center text-sm text-[#5C6B5E]">
              No published articles found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {paginatedArticles.map((article) => (
                <Link
                  key={article.id}
                  href={`/blog/${article.slug}`}
                  className="bg-white rounded-2xl overflow-hidden border border-[#E6DEC8] shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between group hover:-translate-y-0.5 no-underline h-full"
                >
                  <div>
                    <div className="relative w-full aspect-[16/10] overflow-hidden bg-[#F5EFE6]">
                      <img
                        src={article.image}
                        alt={article.imageAlt}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = '/assets/blog_featured_aloe_clean.png';
                        }}
                      />
                      <span className="absolute bottom-2.5 left-2.5 bg-[#FAF7F2]/95 border border-[#E6DEC8] text-[#1E3B2B] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {article.category}
                      </span>
                    </div>

                    <div className="p-4 sm:p-5 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] text-[#5C6B5E] font-medium">
                        <span>{article.date}</span>
                        {article.readTime && <span>• {article.readTime}</span>}
                      </div>

                      <h3 className="font-serif font-bold text-base sm:text-lg text-[#1E3B2B] leading-snug group-hover:text-[#2E6B3E] transition-colors line-clamp-2">
                        {article.title}
                      </h3>

                      <p className="text-xs text-[#5C6B5E] leading-relaxed line-clamp-2">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 pb-4 flex items-center justify-between text-xs font-semibold text-[#1E3B2B] border-t border-[#F4EFE4] pt-3">
                    <span className="text-[11px] text-[#5C6B5E] truncate max-w-[75%]">{article.author}</span>
                    <span className="w-7 h-7 rounded-full bg-[#EAF2EC] group-hover:bg-[#1E3B2B] group-hover:text-white flex items-center justify-center transition-colors text-xs">
                      &rarr;
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Functional Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-full bg-white border border-[#E6DEC8] flex items-center justify-center text-xs font-bold disabled:opacity-40 cursor-pointer"
                aria-label="Previous Page"
              >
                &lsaquo;
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    safePage === pageNum
                      ? 'bg-[#1E3B2B] text-white'
                      : 'bg-white border border-[#E6DEC8] text-[#1E3B2B] hover:bg-stone-50'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-8 h-8 rounded-full bg-white border border-[#E6DEC8] flex items-center justify-center text-xs font-bold disabled:opacity-40 cursor-pointer"
                aria-label="Next Page"
              >
                &rsaquo;
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ====================================================================
          4. COMPACT NEWSLETTER SECTION
          ==================================================================== */}
      <section className="py-8 pb-12 bg-[#FAF7F2]" aria-label="Skincare Newsletter">
        <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-8 lg:px-10">
          <div className="bg-[#1E3B2B] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-5 shadow-sm">
            <div className="space-y-1 text-center lg:text-left">
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
                {blogLanding.newsletter_title || 'Stay in the Loop!'}
              </h3>
              <p className="text-xs sm:text-sm text-[#D2E3D6]">
                {blogLanding.newsletter_subtitle ||
                  'Get the latest skincare tips, new product updates and natural care insights.'}
              </p>
            </div>

            <div className="w-full lg:w-auto max-w-md">
              {newsletterSubscribed ? (
                <div className="px-5 py-2.5 rounded-full bg-white/15 border border-white/25 text-white text-xs font-semibold text-center">
                  ✓ Thank you for subscribing!
                </div>
              ) : (
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="flex items-center bg-white rounded-full p-1 shadow-xs w-full"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 px-4 py-2 text-xs sm:text-sm text-[#1E3B2B] placeholder:text-stone-400 bg-transparent focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#C28328] hover:bg-[#a96f1d] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
