'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';

export default function ReviewsManagerView({ products = [], notify }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [newReview, setNewReview] = useState({
    customer_name: '',
    product_id: products[0]?.slug || 'manjistha-soap',
    rating: 5,
    review_text: '',
    verified_buyer: true,
    status: 'approved',
  });

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.admin.getReviews();
      if (res?.success && Array.isArray(res.reviews)) {
        setReviews(res.reviews);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await api.admin.createReview(newReview);
    if (res?.success) {
      notify?.('Review added.');
      setNewReview({ ...newReview, customer_name: '', review_text: '' });
      loadReviews();
    } else {
      notify?.(res?.message || 'Failed to add review.', 'error');
    }
  };

  const handleStatusChange = async (rev, nextStatus) => {
    const res = await api.admin.updateReview(rev.id, { status: nextStatus });
    if (res?.success) {
      setReviews((prev) => prev.map((r) => (r.id === rev.id ? { ...r, status: nextStatus } : r)));
      notify?.(`Review marked as ${nextStatus}.`);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this review?')) return;
    const res = await api.admin.deleteReview(id);
    if (res?.success) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      notify?.('Review deleted.');
    }
  };

  const filtered = reviews.filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-xl text-[#1E3B2B]">Reviews &amp; Ratings Moderation</h3>
          <p className="text-xs text-stone-500">Approve, hide, reorder, or record verified customer reviews.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-xs font-bold"
        >
          <option value="all">All Reviews ({reviews.length})</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      {/* Add Verified Review Form */}
      <form onSubmit={handleCreate} className="bg-white rounded-2xl p-5 border border-stone-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <label className="block text-xs font-bold text-stone-700">
          Customer Name
          <input
            type="text"
            required
            value={newReview.customer_name}
            onChange={(e) => setNewReview({ ...newReview, customer_name: e.target.value })}
            placeholder="e.g. Meera P."
            className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
          />
        </label>
        <label className="block text-xs font-bold text-stone-700">
          Product
          <select
            value={newReview.product_id}
            onChange={(e) => setNewReview({ ...newReview, product_id: e.target.value })}
            className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
          >
            {products.map((p) => (
              <option key={p.slug || p.id} value={p.slug || p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-bold text-stone-700">
          Rating
          <select
            value={newReview.rating}
            onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
            className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n} ★</option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[#1E3B2B] text-white text-xs font-bold cursor-pointer h-[38px]"
        >
          + Add Review
        </button>
        <label className="md:col-span-4 block text-xs font-bold text-stone-700">
          Review Comment
          <input
            type="text"
            required
            value={newReview.review_text}
            onChange={(e) => setNewReview({ ...newReview, review_text: e.target.value })}
            placeholder="Authentic customer feedback..."
            className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs"
          />
        </label>
      </form>

      {/* Reviews List */}
      {loading ? (
        <div className="p-6 bg-white rounded-2xl border border-stone-200 text-xs text-stone-500">Loading reviews...</div>
      ) : filtered.length === 0 ? (
        <div className="p-6 bg-white rounded-2xl border border-stone-200 text-xs text-stone-500 text-center">
          No database reviews yet. Submitted customer reviews or entries added above will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl p-4 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#1E3B2B]">{r.customer_name}</span>
                  <span className="text-amber-500 text-xs">{'★'.repeat(r.rating || 5)}</span>
                  <span className="text-[11px] bg-stone-100 px-2 py-0.5 rounded-full text-stone-700">
                    {r.product_name || r.product_id}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      r.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="text-xs text-stone-600">{r.review_text}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {r.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(r, 'approved')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                )}
                {r.status !== 'hidden' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(r, 'hidden')}
                    className="px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer"
                  >
                    Hide
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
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
