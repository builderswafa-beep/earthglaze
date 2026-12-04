'use client';

import React, { useState } from 'react';
import api from '../../lib/api';

const PAGE_TABS = [
  { id: 'home', label: '🏠 Home', path: '/' },
  { id: 'shop', label: '🛍️ Shop', path: '/shop' },
  { id: 'product', label: '🧴 Product Detail', path: '/product' },
  { id: 'about', label: '🌿 About Us', path: '/about' },
  { id: 'story', label: '📖 Our Story', path: '/story' },
  { id: 'blog', label: '📝 Blog', path: '/blog' },
  { id: 'contact', label: '💬 Contact', path: '/contact' },
  { id: 'faq', label: '❓ FAQ', path: '/#faq' },
  { id: 'navbar', label: '📢 Header', path: '/' },
  { id: 'footer', label: '🦶 Footer', path: '/' },
  { id: 'policies', label: '📜 Policies', path: '/' },
  { id: 'seo', label: '🔍 SEO', path: '/' },
  { id: 'settings', label: '⚙️ Website', path: '/' },
];

export default function CmsEditorView({
  siteContent,
  products,
  selectedPage,
  setSelectedPage,
  selectedSection,
  setSelectedSection,
  hasUnsavedChanges,
  savingCms,
  onUpdateField,
  onUpdatePoint,
  onAddPoint,
  onDeletePoint,
  onSaveDraft,
  onPublish,
  onReset,
  onOpenMediaPicker,
  onOpenProductsTab,
  onOpenBlogTab,
  notify,
}) {
  const [openAccordions, setOpenAccordions] = useState({
    copy: true,
    special: true,
    points: true,
    imagery: true,
  });

  const toggleAcc = (key) => setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));

  const pageMeta = PAGE_TABS.find((p) => p.id === selectedPage) || PAGE_TABS[0];
  const sections = Object.keys(siteContent[selectedPage] || {});
  const currentData = siteContent[selectedPage]?.[selectedSection] || {};
  const points = Array.isArray(currentData.points) ? currentData.points : [];
  const imageKeys = Object.keys(currentData).filter(
    (k) =>
      !(selectedPage === 'home' && selectedSection === 'hero' && k.startsWith('carousel_card_')) &&
      (k.includes('image') ||
        k.includes('img') ||
        k === 'logo' ||
        k === 'banner_image' ||
        k === 'og_image')
  );

  const carouselProductIds = Array.isArray(currentData.carousel_product_ids)
    ? currentData.carousel_product_ids
    : ['goat-milk-soap', 'manjistha-soap', 'neem-soap', 'beetroot-lip-balm'];
  const [newCarouselProductSlug, setNewCarouselProductSlug] = useState('');

  const handleDirectUpload = async (fieldKey, file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('page_tag', selectedPage);
    const res = await api.admin.uploadMedia(formData);
    if (res?.success && res.url) {
      onUpdateField(selectedPage, selectedSection, fieldKey, res.url);
      notify?.(`Uploaded persistent image for ${fieldKey.replace(/_/g, ' ')}. Click Publish to go live.`);
    } else {
      notify?.(res?.message || 'Image upload failed. Existing image preserved.', 'error');
    }
  };

  const featuredIds = Array.isArray(currentData.featured_product_ids)
    ? currentData.featured_product_ids
    : products.slice(0, 3).map((p) => p.slug || String(p.id));
  const disabledFavIds = Array.isArray(currentData.disabled_product_ids)
    ? currentData.disabled_product_ids
    : [];

  return (
    <div className="space-y-5 pb-20">
      {/* Sticky Top Action Bar */}
      <div className="sticky top-2 z-30 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="font-serif font-bold text-lg text-[#1E3B2B]">
              Pages &amp; Content Management
            </h3>
            <p className="text-[11px] text-stone-500">
              Editing <span className="font-bold text-[#1E3B2B]">{pageMeta.label}</span> →{' '}
              <span className="font-bold capitalize">{selectedSection.replace(/_/g, ' ')}</span>
            </p>
          </div>
          {hasUnsavedChanges && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
              ● Unsaved Changes
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={pageMeta.path}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold"
          >
            👁️ Preview Page
          </a>
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={savingCms}
            className="px-3.5 py-2 rounded-xl bg-[#E3EBE4] hover:bg-[#d3e2d5] text-[#1E3B2B] text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={onPublish}
            disabled={savingCms}
            className="px-4 py-2 rounded-xl bg-[#1E3B2B] hover:bg-[#14291E] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {savingCms ? 'Publishing...' : '🚀 Publish Live'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Page Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2.5 rounded-2xl border border-stone-200">
        {PAGE_TABS.map((pg) => (
          <button
            key={pg.id}
            type="button"
            onClick={() => {
              setSelectedPage(pg.id);
              const avail = Object.keys(siteContent[pg.id] || {});
              if (avail.length > 0) setSelectedSection(avail[0]);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              selectedPage === pg.id
                ? 'bg-[#1E3B2B] text-white'
                : 'bg-stone-50 text-stone-700 hover:bg-stone-100'
            }`}
          >
            {pg.label}
          </button>
        ))}
      </div>

      {/* Shop Products Shortcut */}
      {selectedPage === 'shop' && onOpenProductsTab && (
        <div className="bg-[#E3EBE4] border border-[#235327]/20 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#1E3B2B]">
              Want to add new products, remove products, or replace product images?
            </p>
            <p className="text-[11px] text-stone-600">
              Manage all shop catalog items, pricing, stock, and closed/open packaging photos in Products &amp; Inventory.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProductsTab}
            className="px-4 py-2 rounded-xl bg-[#1E3B2B] text-white text-xs font-bold cursor-pointer"
          >
            🛍️ Open Products &amp; Inventory →
          </button>
        </div>
      )}

      {/* Blog Articles Shortcut */}
      {selectedPage === 'blog' && onOpenBlogTab && (
        <div className="bg-[#E3EBE4] border border-[#235327]/20 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#1E3B2B]">
              Manage Blog Cards, Featured Articles &amp; Categories
            </p>
            <p className="text-[11px] text-stone-600">
              Create, edit, publish, or delete blog articles and upload article images in Blog Management.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBlogTab}
            className="px-4 py-2 rounded-xl bg-[#1E3B2B] text-white text-xs font-bold cursor-pointer"
          >
            📝 Open Blog Management →
          </button>
        </div>
      )}

      {/* Section Pills */}
      {sections.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-white px-4 py-3 rounded-2xl border border-stone-200">
          <span className="text-[11px] font-bold text-stone-400 uppercase mr-1">Sections:</span>
          {sections.map((secKey) => (
            <button
              key={secKey}
              type="button"
              onClick={() => setSelectedSection(secKey)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                selectedSection === secKey
                  ? 'bg-[#E3EBE4] text-[#1E3B2B] font-bold border border-[#235327]/30'
                  : 'bg-stone-50 text-stone-600 hover:bg-stone-100'
              }`}
            >
              {secKey.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Accordion 1: Section Copy, Links, Toggles & Pricing */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleAcc('copy')}
          className="w-full px-5 py-3.5 flex items-center justify-between bg-stone-50/70 border-b border-stone-100 cursor-pointer"
        >
          <span className="font-serif font-bold text-base text-[#1E3B2B]">
            📝 Text, Pricing, Links &amp; Visibility
          </span>
          <span className="text-xs font-bold text-stone-500">{openAccordions.copy ? '▲ Hide' : '▼ Show'}</span>
        </button>

        {openAccordions.copy && (
          <div className="p-5 space-y-4">
            {/* Enable/Disable Section Toggle if supported */}
            {'enabled' in currentData && (
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#1E3B2B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentData.enabled !== false}
                  onChange={(e) => onUpdateField(selectedPage, selectedSection, 'enabled', e.target.checked)}
                />
                <span>Enable this section on the live website</span>
              </label>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ['eyebrow', 'Eyebrow / Badge Text'],
                ['badge_text', 'Badge Text'],
                ['title', 'Main Heading / Title'],
                ['title_highlight', 'Highlighted Title Part'],
                ['routine_heading', 'Routine Heading'],
                ['routine_highlight', 'Routine Highlight'],
                ['promo_title', 'Promo Title'],
                ['promo_highlight', 'Promo Highlight'],
                ['promo_subtitle', 'Promo Subtitle'],
                ['promo_cta_label', 'Promo CTA Label'],
                ['promo_cta_link', 'Promo CTA Link'],
                ['date', 'Published Date'],
                ['read_time', 'Reading Time'],
                ['hero_alt', 'Hero Image Alt Text'],
                ['mission_title', 'Mission Heading'],
                ['vision_title', 'Vision Heading'],
                ['brand_name', 'Brand Name'],
                ['promo_banner', 'Promo Banner Text'],
                ['cta_primary_label', 'Primary CTA Label'],
                ['cta_primary_link', 'Primary CTA Link'],
                ['cta_secondary_label', 'Secondary CTA Label'],
                ['cta_secondary_link', 'Secondary CTA Link'],
                ['cta_label', 'CTA Button Label'],
                ['cta_link', 'CTA Button Link'],
                ['phone', 'Phone Number'],
                ['email', 'Email Address'],
                ['whatsapp', 'WhatsApp Number'],
                ['whatsapp_number', 'WhatsApp Floating Number'],
                ['timings', 'Business Hours'],
                ['address', 'Business Address'],
                ['map_location_label', 'Map Pin Label'],
                ['map_embed_url', 'Google Maps Embed URL'],
                ['tagline', 'Tagline'],
                ['copyright', 'Copyright Text'],
                ['text', 'Announcement Text'],
                ['link', 'Link URL'],
                ['site_title', 'Global SEO Title'],
                ['keywords', 'SEO Keywords'],
                ['instagram', 'Instagram URL'],
                ['facebook', 'Facebook URL'],
                ['youtube', 'YouTube URL'],
                ['pinterest', 'Pinterest URL'],
              ]
                .filter(([key]) => key in currentData)
                .map(([key, label]) => (
                  <label key={key} className="block text-xs font-bold text-stone-700">
                    {label}
                    <input
                      type="text"
                      value={currentData[key] ?? ''}
                      onChange={(e) => onUpdateField(selectedPage, selectedSection, key, e.target.value)}
                      className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
                    />
                  </label>
                ))}
            </div>

            {/* Numeric & Pricing fields */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['price', 'Selling Price (₹)'],
                ['original_price', 'Original Price (₹)'],
                ['carousel_interval_ms', 'Carousel Speed (ms)'],
                ['image_scale', 'Image Scale (%)'],
              ]
                .filter(([key]) => key in currentData)
                .map(([key, label]) => (
                  <label key={key} className="block text-xs font-bold text-stone-700">
                    {label}
                    <input
                      type="number"
                      value={currentData[key] ?? 0}
                      onChange={(e) => onUpdateField(selectedPage, selectedSection, key, Number(e.target.value))}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
                    />
                  </label>
                ))}
            </div>

            {/* Textarea fields */}
            {[
              ['subtitle', 'Subtitle / Supporting Copy'],
              ['description', 'Description'],
              ['intro', 'Article Introduction'],
              ['mission_desc', 'Mission Description'],
              ['vision_desc', 'Vision Description'],
              ['promise', 'Brand Promise'],
              ['content', 'Policy / Body Content'],
              ['meta_description', 'Global Meta Description'],
              ['whatsapp_message', 'Default WhatsApp Message'],
            ]
              .filter(([key]) => key in currentData)
              .map(([key, label]) => (
                <label key={key} className="block text-xs font-bold text-stone-700">
                  {label}
                  <textarea
                    rows={3}
                    value={currentData[key] ?? ''}
                    onChange={(e) => onUpdateField(selectedPage, selectedSection, key, e.target.value)}
                    className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
                  />
                </label>
              ))}

            {/* Rotating Headline Words */}
            {'rotating_words' in currentData && (
              <label className="block text-xs font-bold text-stone-700">
                Rotating Headline Words (comma separated)
                <input
                  type="text"
                  value={Array.isArray(currentData.rotating_words) ? currentData.rotating_words.join(', ') : ''}
                  onChange={(e) =>
                    onUpdateField(
                      selectedPage,
                      selectedSection,
                      'rotating_words',
                      e.target.value.split(',').map((w) => w.trim()).filter(Boolean)
                    )
                  }
                  className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Accordion 2: Hero Carousel Products OR Customer Favourites OR Combo/NewlyLaunched OR Product Routine Manager */}
      {(selectedSection === 'hero' && ('carousel_items' in currentData || 'carousel_product_ids' in currentData)) ||
      selectedSection === 'favourites' ||
      selectedSection === 'combo' ||
      selectedSection === 'newly_launched' ||
      (selectedPage === 'product' && selectedSection === 'routine') ? (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <button
            type="button"
            onClick={() => toggleAcc('special')}
            className="w-full px-5 py-3.5 flex items-center justify-between bg-amber-50/70 border-b border-amber-100 cursor-pointer"
          >
            <span className="font-serif font-bold text-base text-[#1E3B2B]">
              {selectedSection === 'hero'
                ? '🎠 Hero Product Carousel Manager'
                : selectedSection === 'combo'
                  ? '🎁 Combo Included Products'
                  : selectedSection === 'newly_launched'
                    ? '✨ Newly Launched Product Link'
                    : selectedPage === 'product' && selectedSection === 'routine'
                      ? '🧴 Complete Your Natural Skincare Routine — Related Products & Order'
                      : '⭐ Customer Favourites — Featured Products & Banner'}
            </span>
            <span className="text-xs font-bold text-stone-500">{openAccordions.special ? '▲ Hide' : '▼ Show'}</span>
          </button>

          {openAccordions.special && (
            <div className="p-5 space-y-4">
              {selectedSection === 'combo' && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-stone-700">Included Combo Products</p>
                  <div className="flex flex-wrap gap-2">
                    {products.map((p) => {
                      const slug = p.slug || String(p.id);
                      const included = Array.isArray(currentData.included_product_ids) ? currentData.included_product_ids : [];
                      const checked = included.includes(slug);
                      return (
                        <label key={slug} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? Array.from(new Set([...included, slug]))
                                : included.filter((id) => id !== slug);
                              onUpdateField(selectedPage, selectedSection, 'included_product_ids', next);
                            }}
                          />
                          <span>{p.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedSection === 'newly_launched' && (
                <label className="block text-xs font-bold text-stone-700 max-w-sm">
                  Linked Product from Catalog
                  <select
                    value={currentData.product_id || 'beetroot-lip-balm'}
                    onChange={(e) => onUpdateField(selectedPage, selectedSection, 'product_id', e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
                  >
                    {products.map((p) => (
                      <option key={p.slug || p.id} value={p.slug || String(p.id)}>
                        {p.name} (₹{p.sale_price || p.price})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {selectedPage === 'product' && selectedSection === 'routine' && (() => {
                const routineIds = Array.isArray(currentData.related_product_ids)
                  ? currentData.related_product_ids
                  : products.map((p) => p.slug || String(p.id));
                const customItems = currentData.custom_items || {};

                const moveRoutineItem = (idx, dir) => {
                  const next = [...routineIds];
                  const target = idx + dir;
                  if (target < 0 || target >= next.length) return;
                  [next[idx], next[target]] = [next[target], next[idx]];
                  onUpdateField(selectedPage, selectedSection, 'related_product_ids', next);
                };

                const toggleRoutineProduct = (slug) => {
                  const next = routineIds.includes(slug)
                    ? routineIds.filter((id) => id !== slug)
                    : [...routineIds, slug];
                  onUpdateField(selectedPage, selectedSection, 'related_product_ids', next);
                };

                const updateCustomItem = (slug, field, val) => {
                  const nextCustom = {
                    ...customItems,
                    [slug]: { ...(customItems[slug] || {}), [field]: val },
                  };
                  onUpdateField(selectedPage, selectedSection, 'custom_items', nextCustom);
                };

                return (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-stone-700">
                        Selected Related Products &amp; Display Order (use ↑ / ↓ to reorder)
                      </p>
                      {routineIds.map((slug, idx) => {
                        const prod = products.find((p) => (p.slug || String(p.id)) === String(slug));
                        if (!prod) return null;
                        const override = customItems[slug] || {};
                        const displayImg = override.image || prod.image_photo || prod.image_closed || prod.image;
                        return (
                          <div key={slug} className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <img src={displayImg} alt={prod.name} className="w-10 h-10 object-contain rounded-lg bg-white border p-1" />
                                <div>
                                  <p className="text-xs font-bold text-[#1E3B2B]">
                                    #{idx + 1} • {prod.name} (₹{prod.sale_price || prod.price})
                                  </p>
                                  <p className="text-[10px] text-stone-500 font-mono">{slug}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveRoutineItem(idx, -1)}
                                  className="px-2 py-1 rounded bg-white border text-xs font-bold disabled:opacity-40 cursor-pointer"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === routineIds.length - 1}
                                  onClick={() => moveRoutineItem(idx, 1)}
                                  className="px-2 py-1 rounded bg-white border text-xs font-bold disabled:opacity-40 cursor-pointer"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleRoutineProduct(slug)}
                                  className="px-2.5 py-1 rounded bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={override.image || ''}
                                  onChange={(e) => updateCustomItem(slug, 'image', e.target.value)}
                                  placeholder="Optional custom image URL (blank = product image)"
                                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-[11px] font-mono"
                                />
                                {onOpenMediaPicker && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenMediaPicker((url) => updateCustomItem(slug, 'image', url))
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-[#1E3B2B] text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Media
                                  </button>
                                )}
                              </div>
                              <input
                                type="text"
                                value={override.description || ''}
                                onChange={(e) => updateCustomItem(slug, 'description', e.target.value)}
                                placeholder="Optional custom description (blank = product tagline)"
                                className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-[11px]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {products.some((p) => !routineIds.includes(p.slug || String(p.id))) && (
                      <div className="pt-2 border-t border-stone-100">
                        <p className="text-[11px] font-bold text-stone-500 mb-2">Add Product to Routine:</p>
                        <div className="flex flex-wrap gap-2">
                          {products
                            .filter((p) => !routineIds.includes(p.slug || String(p.id)))
                            .map((p) => {
                              const slug = p.slug || String(p.id);
                              return (
                                <button
                                  key={slug}
                                  type="button"
                                  onClick={() => toggleRoutineProduct(slug)}
                                  className="px-3 py-1.5 rounded-xl bg-[#E3EBE4] hover:bg-[#d3e2d5] text-[#1E3B2B] text-xs font-bold cursor-pointer"
                                >
                                  + {p.name}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              {selectedSection === 'hero' && (() => {
                const carouselItems = Array.isArray(currentData.carousel_items)
                  ? currentData.carousel_items
                  : carouselProductIds.map((pid, idx) => ({
                      id: `${pid}-${idx}`,
                      product_id: pid,
                      closed_image: currentData[`carousel_card_${idx + 1}_closed_image`] || '',
                      open_image: currentData[`carousel_card_${idx + 1}_open_image`] || '',
                      link: `/product?id=${pid}`,
                      enabled: true,
                    }));

                const syncCarouselItems = (nextItems) => {
                  onUpdateField(selectedPage, selectedSection, 'carousel_items', nextItems);
                  onUpdateField(
                    selectedPage,
                    selectedSection,
                    'carousel_product_ids',
                    nextItems.filter((it) => it.enabled !== false).map((it) => it.product_id)
                  );
                };

                const updateCarouselItem = (idx, patch) => {
                  const next = carouselItems.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                  syncCarouselItems(next);
                };

                const moveCarouselItem = (idx, dir) => {
                  const target = idx + dir;
                  if (target < 0 || target >= carouselItems.length) return;
                  const next = [...carouselItems];
                  [next[idx], next[target]] = [next[target], next[idx]];
                  syncCarouselItems(next);
                };

                const removeCarouselItem = (idx) => {
                  const next = carouselItems.filter((_, i) => i !== idx);
                  syncCarouselItems(next);
                };

                const addCarouselItem = () => {
                  const fallbackSlug = products[0]?.slug || String(products[0]?.id || 'goat-milk-soap');
                  const targetSlug = newCarouselProductSlug || fallbackSlug;
                  const newItem = {
                    id: `${targetSlug}-${Date.now()}`,
                    product_id: targetSlug,
                    closed_image: '',
                    open_image: '',
                    link: `/product?id=${targetSlug}`,
                    enabled: true,
                  };
                  syncCarouselItems([...carouselItems, newItem]);
                };

                const handleCarouselImageUpload = async (idx, field, file) => {
                  if (!file) return;
                  const formData = new FormData();
                  formData.append('file', file);
                  formData.append('page_tag', 'home');
                  const res = await api.admin.uploadMedia(formData);
                  if (res?.success && res.url) {
                    updateCarouselItem(idx, { [field]: res.url });
                    notify?.(`Uploaded ${field === 'open_image' ? 'open' : 'sealed'} image for carousel card #${idx + 1}. Click Publish to go live.`);
                  } else {
                    notify?.(res?.message || 'Image upload failed.', 'error');
                  }
                };

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                      <p className="text-xs text-stone-600">
                        Manage products shown in the Homepage Hero 3D Carousel. Removing a product here only removes it from the hero carousel — your Shop &amp; Inventory products remain untouched.
                      </p>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E3EBE4] text-[#1E3B2B]">
                        {carouselItems.filter((it) => it.enabled !== false).length} Active / {carouselItems.length} Total
                      </span>
                    </div>

                    {carouselItems.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-center text-xs text-stone-500">
                        No products in the Hero Carousel. Add a product below to display it on the homepage.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {carouselItems.map((item, idx) => {
                          const prod = products.find(
                            (p) => String(p.slug || p.id) === String(item.product_id)
                          );
                          const isEnabled = item.enabled !== false;
                          const defaultClosed = prod?.image_closed || prod?.image || '/assets/goatmilk_closed.png';
                          const defaultOpen = prod?.image_open || prod?.image_photo || prod?.image_closed || defaultClosed;
                          const previewClosed = item.closed_image || defaultClosed;
                          const previewOpen = item.open_image || defaultOpen;

                          return (
                            <div
                              key={item.id || `${item.product_id}-${idx}`}
                              className={`p-4 rounded-xl border space-y-3 transition ${
                                isEnabled ? 'bg-stone-50/70 border-stone-200' : 'bg-stone-100/80 border-stone-200 opacity-75'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={previewClosed}
                                    alt={prod?.name || item.product_id}
                                    className="w-11 h-11 object-contain rounded-lg bg-white border border-stone-200 p-1"
                                  />
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-[#1E3B2B]">
                                        #{idx + 1} • {prod?.name || item.product_id}
                                      </span>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                                        }`}
                                      >
                                        {isEnabled ? 'Enabled' : 'Disabled'}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-stone-500">
                                      {prod ? `₹${prod.sale_price || prod.price}` : 'Product'} • Link: {item.link || `/product?id=${item.product_id}`}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-[11px] font-bold text-stone-700 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isEnabled}
                                      onChange={(e) => updateCarouselItem(idx, { enabled: e.target.checked })}
                                    />
                                    <span>Visible</span>
                                  </label>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveCarouselItem(idx, -1)}
                                    title="Move up"
                                    className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === carouselItems.length - 1}
                                    onClick={() => moveCarouselItem(idx, 1)}
                                    title="Move down"
                                    className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
                                  >
                                    ↓
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeCarouselItem(idx)}
                                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <label className="block text-[11px] font-bold text-stone-700">
                                  Product from Catalog
                                  <select
                                    value={item.product_id || ''}
                                    onChange={(e) => {
                                      const nextSlug = e.target.value;
                                      const wasDefaultLink = !item.link || item.link === `/product?id=${item.product_id}`;
                                      updateCarouselItem(idx, {
                                        product_id: nextSlug,
                                        ...(wasDefaultLink ? { link: `/product?id=${nextSlug}` } : {}),
                                      });
                                    }}
                                    className="mt-1 w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                                  >
                                    {products.map((p) => (
                                      <option key={p.slug || p.id} value={p.slug || String(p.id)}>
                                        {p.name} (₹{p.sale_price || p.price})
                                      </option>
                                    ))}
                                  </select>
                                </label>

                                <label className="block text-[11px] font-bold text-stone-700">
                                  Destination URL on Click (Product or Collection)
                                  <input
                                    type="text"
                                    value={item.link || `/product?id=${item.product_id}`}
                                    onChange={(e) => updateCarouselItem(idx, { link: e.target.value })}
                                    placeholder={`/product?id=${item.product_id}`}
                                    className="mt-1 w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-mono"
                                  />
                                </label>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {[
                                  { field: 'closed_image', label: 'Sealed Packaging Image', preview: previewClosed },
                                  { field: 'open_image', label: 'Open Packaging Image', preview: previewOpen },
                                ].map(({ field, label, preview }) => {
                                  const hasCustom = Boolean(item[field]);
                                  return (
                                    <div key={field} className="p-3 rounded-xl bg-white border border-stone-200 space-y-2">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-[#1E3B2B]">{label}</span>
                                        <span className="text-[10px] text-stone-400">
                                          {hasCustom ? 'Custom override' : 'Product default'}
                                        </span>
                                      </div>
                                      <div className="h-20 rounded-lg bg-stone-50 border border-stone-100 flex items-center justify-center overflow-hidden p-1">
                                        <img src={preview} alt={label} className="max-h-full max-w-full object-contain" />
                                      </div>
                                      <input
                                        type="text"
                                        value={item[field] || ''}
                                        onChange={(e) => updateCarouselItem(idx, { [field]: e.target.value })}
                                        placeholder="Blank = use product default image"
                                        className="w-full px-2.5 py-1 rounded-lg border border-stone-300 bg-stone-50 text-[11px] font-mono"
                                      />
                                      <div className="flex items-center gap-1.5">
                                        <label className="flex-1 text-center py-1 px-2 rounded-lg border border-stone-300 bg-white hover:bg-[#E3EBE4] text-[11px] font-bold text-[#1E3B2B] cursor-pointer">
                                          Upload
                                          <input
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                            className="hidden"
                                            onChange={(e) => handleCarouselImageUpload(idx, field, e.target.files?.[0])}
                                          />
                                        </label>
                                        {onOpenMediaPicker && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenMediaPicker((url) => updateCarouselItem(idx, { [field]: url }))
                                            }
                                            className="flex-1 py-1 px-2 rounded-lg bg-[#1E3B2B] text-white text-[11px] font-bold cursor-pointer"
                                          >
                                            Media
                                          </button>
                                        )}
                                        {hasCustom && (
                                          <button
                                            type="button"
                                            onClick={() => updateCarouselItem(idx, { [field]: '' })}
                                            className="py-1 px-2 rounded-lg bg-red-50 text-red-700 text-[11px] font-bold cursor-pointer"
                                          >
                                            Clear
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2">
                      <select
                        value={newCarouselProductSlug || (products[0]?.slug || String(products[0]?.id || ''))}
                        onChange={(e) => setNewCarouselProductSlug(e.target.value)}
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
                      >
                        {products.map((p) => (
                          <option key={p.slug || p.id} value={p.slug || String(p.id)}>
                            {p.name} (₹{p.sale_price || p.price})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={addCarouselItem}
                        className="px-4 py-2 rounded-xl bg-[#1E3B2B] hover:bg-[#173D2B] text-white text-xs font-bold cursor-pointer"
                      >
                        + Add Product to Carousel
                      </button>
                    </div>
                  </div>
                );
              })()}

              {selectedSection === 'favourites' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold text-stone-700 mb-2">
                      Featured Products (Select, Reorder, or Disable)
                    </p>
                    <div className="space-y-2">
                      {products.map((p) => {
                        const slug = p.slug || String(p.id);
                        const isFeatured = featuredIds.includes(slug);
                        const isDisabled = disabledFavIds.includes(slug);
                        return (
                          <div
                            key={slug}
                            className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200"
                          >
                            <div className="flex items-center gap-3">
                              <img src={p.image_closed || p.image} alt={p.name} className="w-10 h-10 object-contain rounded-lg bg-white p-1 border" />
                              <div>
                                <p className="text-xs font-bold text-[#1E3B2B]">{p.name}</p>
                                <p className="text-[11px] text-stone-500">₹{p.sale_price || p.price} • Stock: {p.stock_qty}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isFeatured && !isDisabled}
                                  onChange={(e) => {
                                    const nextFeatured = e.target.checked
                                      ? Array.from(new Set([...featuredIds, slug]))
                                      : featuredIds.filter((id) => id !== slug);
                                    const nextDisabled = e.target.checked
                                      ? disabledFavIds.filter((id) => id !== slug)
                                      : disabledFavIds;
                                    onUpdateField(selectedPage, selectedSection, 'featured_product_ids', nextFeatured);
                                    onUpdateField(selectedPage, selectedSection, 'disabled_product_ids', nextDisabled);
                                  }}
                                />
                                <span>Featured</span>
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* Accordion 3: Compact 2–3 Column Image Grid */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleAcc('imagery')}
          className="w-full px-5 py-3.5 flex items-center justify-between bg-stone-50/70 border-b border-stone-100 cursor-pointer"
        >
          <span className="font-serif font-bold text-base text-[#1E3B2B]">
            🖼️ Section Imagery &amp; Visuals ({imageKeys.length})
          </span>
          <span className="text-xs font-bold text-stone-500">{openAccordions.imagery ? '▲ Hide' : '▼ Show'}</span>
        </button>

        {openAccordions.imagery && (
          <div className="p-5">
            {imageKeys.length === 0 ? (
              <p className="text-xs text-stone-500">This section does not use custom image fields.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {imageKeys.map((imgKey) => {
                  const val = currentData[imgKey] || '';
                  const heroMatch = imgKey.match(/^carousel_card_(\d+)_(closed|open)_image$/);
                  const heroProd = heroMatch
                    ? products.find((p) => String(p.slug || p.id) === String(carouselProductIds[Number(heroMatch[1]) - 1]))
                    : null;
                  const fallbackProdImg = heroProd
                    ? heroMatch[2] === 'open'
                      ? heroProd.image_open || heroProd.image_closed || heroProd.image
                      : heroProd.image_closed || heroProd.image
                    : '';
                  const preview = val || fallbackProdImg || '/assets/earthglaze-logo-hd.png';

                  return (
                    <div key={imgKey} className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1E3B2B] capitalize">
                          {imgKey.replace(/_/g, ' ')}
                        </span>
                        {val && (
                          <button
                            type="button"
                            onClick={() => onUpdateField(selectedPage, selectedSection, imgKey, '')}
                            className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      <div className="h-28 rounded-xl bg-white border border-stone-200 flex items-center justify-center p-2 overflow-hidden">
                        <img
                          src={preview}
                          alt={imgKey}
                          className="max-h-full max-w-full object-contain"
                          onError={(e) => {
                            e.currentTarget.src = '/assets/earthglaze-logo-hd.png';
                          }}
                        />
                      </div>

                      <input
                        type="text"
                        value={val}
                        onChange={(e) => onUpdateField(selectedPage, selectedSection, imgKey, e.target.value)}
                        placeholder="/assets/..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-[11px] font-mono"
                      />

                      <div className="flex items-center gap-1.5">
                        <label className="flex-1 text-center py-1.5 px-2 rounded-lg border border-stone-300 bg-white hover:bg-[#E3EBE4] text-[11px] font-bold text-[#1E3B2B] cursor-pointer">
                          Upload
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="hidden"
                            onChange={(e) => handleDirectUpload(imgKey, e.target.files?.[0])}
                          />
                        </label>
                        {onOpenMediaPicker && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenMediaPicker((url) => onUpdateField(selectedPage, selectedSection, imgKey, url))
                            }
                            className="flex-1 py-1.5 px-2 rounded-lg bg-[#1E3B2B] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Media Library
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accordion 4: Section Points / Highlights / FAQs */}
      {'points' in currentData && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <button
            type="button"
            onClick={() => toggleAcc('points')}
            className="w-full px-5 py-3.5 flex items-center justify-between bg-stone-50/70 border-b border-stone-100 cursor-pointer"
          >
            <span className="font-serif font-bold text-base text-[#1E3B2B]">
              ✨ Highlights / Items ({points.length})
            </span>
            <span className="text-xs font-bold text-stone-500">{openAccordions.points ? '▲ Hide' : '▼ Show'}</span>
          </button>

          {openAccordions.points && (
            <div className="p-5 space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onAddPoint(selectedPage, selectedSection)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#E3EBE4] text-[#1E3B2B] text-xs font-bold cursor-pointer"
                >
                  + Add Item
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {points.map((pt, idx) => (
                  <div key={pt.id || idx} className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-stone-500">Item #{idx + 1}</span>
                        <label className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pt.enabled !== false}
                            onChange={(e) => onUpdatePoint(selectedPage, selectedSection, idx, 'enabled', e.target.checked)}
                          />
                          <span>Active</span>
                        </label>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...points];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            onUpdateField(selectedPage, selectedSection, 'points', next);
                          }}
                          className="px-1.5 py-0.5 rounded bg-white border text-[10px] font-bold disabled:opacity-40 cursor-pointer"
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === points.length - 1}
                          onClick={() => {
                            const next = [...points];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            onUpdateField(selectedPage, selectedSection, 'points', next);
                          }}
                          className="px-1.5 py-0.5 rounded bg-white border text-[10px] font-bold disabled:opacity-40 cursor-pointer"
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePoint(selectedPage, selectedSection, idx)}
                          className="text-[11px] font-bold text-red-600 cursor-pointer ml-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    {'icon' in pt && (
                      <input
                        type="text"
                        value={pt.icon || ''}
                        onChange={(e) => onUpdatePoint(selectedPage, selectedSection, idx, 'icon', e.target.value)}
                        placeholder="Icon"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                      />
                    )}
                    {'title' in pt && (
                      <input
                        type="text"
                        value={pt.title || ''}
                        onChange={(e) => onUpdatePoint(selectedPage, selectedSection, idx, 'title', e.target.value)}
                        placeholder="Title"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-bold"
                      />
                    )}
                    {'text' in pt && (
                      <input
                        type="text"
                        value={pt.text || ''}
                        onChange={(e) => onUpdatePoint(selectedPage, selectedSection, idx, 'text', e.target.value)}
                        placeholder="Text"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                      />
                    )}
                    {'desc' in pt && (
                      <textarea
                        rows={2}
                        value={pt.desc || ''}
                        onChange={(e) => onUpdatePoint(selectedPage, selectedSection, idx, 'desc', e.target.value)}
                        placeholder="Description"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
