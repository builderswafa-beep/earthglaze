'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';

const EMPTY_POST = {
  title: '',
  slug: '',
  category: 'Skincare Tips',
  author: 'EarthGlaze Botanical Team',
  published_at: new Date().toISOString().split('T')[0],
  read_time: '4 min read',
  excerpt: '',
  content: '',
  image_url: '/assets/blog_featured_aloe_clean.png',
  image_alt: '',
  social_image: '',
  tags: '',
  seo_title: '',
  meta_description: '',
  is_published: true,
  is_featured: false,
};

export default function BlogManagerView({ notify, onOpenMediaPicker }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.admin.getBlogPosts();
      if (res?.success && Array.isArray(res.posts)) {
        setPosts(res.posts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing?.title?.trim()) {
      notify?.('Article title is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = editing.id
        ? await api.admin.updateBlogPost(editing.id, editing)
        : await api.admin.createBlogPost(editing);
      if (res?.success) {
        notify?.(res.message || 'Article saved.');
        setEditing(null);
        await loadPosts();
      } else {
        notify?.(res?.message || 'Failed to save article.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this blog article permanently?')) return;
    const res = await api.admin.deleteBlogPost(id);
    if (res?.success) {
      notify?.('Article deleted.');
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } else {
      notify?.(res?.message || 'Delete failed.', 'error');
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 border border-stone-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <h3 className="font-serif font-bold text-xl text-[#1E3B2B]">
            {editing.id ? `Edit Article: ${editing.title}` : 'Create New Blog Article'}
          </h3>
          <div className="flex items-center gap-2">
            {editing.slug && (
              <a
                href={`/blog/${editing.slug}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-stone-100 text-xs font-bold text-stone-700"
              >
                👁️ Preview
              </a>
            )}
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3.5 py-2 rounded-xl bg-stone-100 text-xs font-bold text-stone-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#1E3B2B] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Article'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block text-xs font-bold text-stone-700">
            Title *
            <input
              type="text"
              required
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            URL Slug
            <input
              type="text"
              value={editing.slug}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              placeholder="auto-generated-from-title"
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-mono"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            Category
            <input
              type="text"
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            Author
            <input
              type="text"
              value={editing.author}
              onChange={(e) => setEditing({ ...editing, author: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            Publication Date
            <input
              type="text"
              value={editing.published_at || ''}
              onChange={(e) => setEditing({ ...editing, published_at: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            Read Time
            <input
              type="text"
              value={editing.read_time || ''}
              onChange={(e) => setEditing({ ...editing, read_time: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-stone-700">Featured Image URL</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={editing.image_url || ''}
                onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-mono"
              />
              {onOpenMediaPicker && (
                <button
                  type="button"
                  onClick={() => onOpenMediaPicker((url) => setEditing((prev) => ({ ...prev, image_url: url })))}
                  className="px-3 py-2 rounded-xl bg-[#E3EBE4] text-[#1E3B2B] text-xs font-bold cursor-pointer"
                >
                  Media
                </button>
              )}
            </div>
          </div>
          <label className="block text-xs font-bold text-stone-700">
            Image Alt Text
            <input
              type="text"
              value={editing.image_alt || ''}
              onChange={(e) => setEditing({ ...editing, image_alt: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
        </div>

        <label className="block text-xs font-bold text-stone-700">
          Excerpt / Summary
          <textarea
            rows={2}
            value={editing.excerpt || ''}
            onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
            className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
          />
        </label>

        <label className="block text-xs font-bold text-stone-700">
          Article Content
          <textarea
            rows={8}
            value={editing.content || ''}
            onChange={(e) => setEditing({ ...editing, content: e.target.value })}
            className="mt-1 w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs leading-relaxed"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block text-xs font-bold text-stone-700">
            Tags (comma separated)
            <input
              type="text"
              value={editing.tags || ''}
              onChange={(e) => setEditing({ ...editing, tags: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            SEO Title
            <input
              type="text"
              value={editing.seo_title || ''}
              onChange={(e) => setEditing({ ...editing, seo_title: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            Meta Description
            <input
              type="text"
              value={editing.meta_description || ''}
              onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1E3B2B] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editing.is_published)}
              onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
            />
            <span>Published (visible on /blog)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1E3B2B] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editing.is_featured)}
              onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
            />
            <span>Featured Article</span>
          </label>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-xl text-[#1E3B2B]">Blog &amp; Journal Management</h3>
          <p className="text-xs text-stone-500">
            Create, edit, draft, and publish articles directly to the live /blog page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_POST })}
          className="px-4 py-2.5 rounded-xl bg-[#1E3B2B] hover:bg-[#14291E] text-white text-xs font-bold cursor-pointer"
        >
          + New Article
        </button>
      </div>

      {loading ? (
        <div className="p-8 bg-white rounded-2xl border border-stone-200 text-xs text-stone-500">Loading articles...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((post) => (
            <div key={post.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="h-36 bg-stone-100 relative overflow-hidden">
                  <img
                    src={post.image_url || '/assets/blog_featured_aloe_clean.png'}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2 right-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      post.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {post.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-emerald-800">{post.category}</span>
                  <h4 className="font-serif font-bold text-sm text-[#1E3B2B] line-clamp-2">{post.title}</h4>
                  <p className="text-xs text-stone-500 line-clamp-2">{post.excerpt}</p>
                </div>
              </div>
              <div className="p-3 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ ...post })}
                  className="flex-1 py-1.5 rounded-lg bg-[#E3EBE4] text-[#1E3B2B] text-xs font-bold cursor-pointer"
                >
                  Edit
                </button>
                <a
                  href={`/blog/${post.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold"
                >
                  View
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
