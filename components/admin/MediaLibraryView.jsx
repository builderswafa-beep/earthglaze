'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';

function formatBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaLibraryView({ onSelect, onClose, notify }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('all');
  const [dragActive, setDragActive] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.admin.getMedia();
      if (res?.success && Array.isArray(res.items)) {
        setItems(res.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploading(true);
    let uploadedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadProgress(`Uploading ${i + 1} of ${files.length}: ${file.name}`);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('page_tag', tagFilter !== 'all' ? tagFilter : 'uploads');
      const res = await api.admin.uploadMedia(formData);
      if (res?.success) {
        uploadedCount++;
        if (onSelect && files.length === 1 && res.url) {
          onSelect(res.url);
        }
      } else {
        notify?.(res?.message || `Failed to upload ${file.name}`, 'error');
      }
    }

    setUploading(false);
    setUploadProgress('');
    if (uploadedCount > 0) {
      notify?.(`Uploaded ${uploadedCount} image${uploadedCount > 1 ? 's' : ''} to persistent storage.`);
      await loadMedia();
    }
  };

  const handleDelete = async (item) => {
    if (item.usages && item.usages.length > 0) {
      notify?.(`Cannot delete: used by ${item.usages.join(', ')}`, 'error');
      return;
    }
    const res = await api.admin.deleteMedia(item.id);
    if (res?.success) {
      notify?.('Unused image deleted.');
      setItems((prev) => prev.filter((i) => i.id !== item.id));
    } else {
      notify?.(res?.message || 'Delete failed', 'error');
    }
  };

  const handleAltUpdate = async (item, altText) => {
    const res = await api.admin.updateMedia(item.id, { alt_text: altText });
    if (res?.success && res.item) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? res.item : i)));
      notify?.('Updated alt text.');
    }
  };

  const filtered = items.filter((item) => {
    if (tagFilter !== 'all' && item.page_tag !== tagFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (item.filename || '').toLowerCase().includes(q) ||
        (item.alt_text || '').toLowerCase().includes(q) ||
        (item.url || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-xl text-[#1E3B2B]">Central Media Library</h3>
          <p className="text-xs text-stone-500">
            Persistent image storage for products, CMS sections, and blog posts. Images in use are protected from deletion.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
          >
            ✕ Close Picker
          </button>
        )}
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
          dragActive ? 'border-[#1E3B2B] bg-[#E3EBE4]/50' : 'border-stone-300 bg-white'
        }`}
      >
        <p className="text-xs font-semibold text-[#1E3B2B]">
          Drag &amp; drop PNG, JPG, WebP, or SVG images here (supports multiple files, max 6 MB each)
        </p>
        {uploadProgress && (
          <p className="text-xs font-bold text-emerald-700 mt-1.5">{uploadProgress}</p>
        )}
        <label className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E3B2B] hover:bg-[#14291E] text-white text-xs font-bold cursor-pointer">
          <span>{uploading ? 'Uploading...' : '📁 Choose Images to Upload'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            multiple
            disabled={uploading}
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </label>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-stone-200">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search filename, alt text, or URL..."
          className="flex-1 min-w-[200px] px-3.5 py-2 text-xs rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:border-[#1E3B2B]"
        />
        <select
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-stone-300 bg-stone-50 font-semibold"
        >
          <option value="all">All Folders ({items.length})</option>
          <option value="uploads">Uploaded Media</option>
          <option value="assets">Original Assets</option>
        </select>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-48 rounded-2xl bg-white border border-stone-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border border-stone-200 text-xs text-stone-500">
          No media items match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((item) => {
            const inUse = Array.isArray(item.usages) && item.usages.length > 0;
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-stone-200 p-3 flex flex-col justify-between gap-2.5 shadow-2xs"
              >
                <div className="relative h-28 rounded-xl bg-[#FAF7F2] border border-stone-100 flex items-center justify-center overflow-hidden p-2">
                  <img
                    src={item.url}
                    alt={item.alt_text || item.filename}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                  {inUse && (
                    <span
                      title={item.usages.join('\n')}
                      className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold"
                    >
                      In Use ({item.usages.length})
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-[#1E3B2B] truncate" title={item.filename}>
                    {item.filename}
                  </p>
                  <p className="text-[10px] text-stone-400 font-mono">
                    {formatBytes(item.size_bytes)}
                  </p>
                  {!onSelect && (
                    <input
                      type="text"
                      defaultValue={item.alt_text || ''}
                      onBlur={(e) => {
                        if (e.target.value !== (item.alt_text || '')) {
                          handleAltUpdate(item, e.target.value);
                        }
                      }}
                      placeholder="Alt text..."
                      className="w-full text-[10px] px-2 py-1 rounded-lg border border-stone-200 bg-stone-50"
                    />
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-1 border-t border-stone-100">
                  {onSelect ? (
                    <button
                      type="button"
                      onClick={() => onSelect(item.url)}
                      className="flex-1 py-1.5 rounded-lg bg-[#1E3B2B] hover:bg-[#14291E] text-white text-[11px] font-bold cursor-pointer"
                    >
                      Select Image
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(item.url);
                          notify?.(`Copied ${item.url}`);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-stone-100 hover:bg-[#E3EBE4] text-[#1E3B2B] text-[10px] font-bold cursor-pointer"
                      >
                        Copy URL
                      </button>
                      <button
                        type="button"
                        disabled={inUse}
                        onClick={() => handleDelete(item)}
                        title={inUse ? `Protected: ${item.usages.join(', ')}` : 'Delete unused image'}
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
