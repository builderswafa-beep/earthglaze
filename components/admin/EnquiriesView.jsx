'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';

export default function EnquiriesView({ notify }) {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.admin.getEnquiries();
      if (res?.success && Array.isArray(res.enquiries)) {
        setEnquiries(res.enquiries);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const updateStatus = async (id, status) => {
    const res = await api.admin.updateEnquiry(id, { status });
    if (res?.success) {
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      notify?.(`Enquiry marked as ${status}.`);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this enquiry?')) return;
    const res = await api.admin.deleteEnquiry(id);
    if (res?.success) {
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      notify?.('Enquiry deleted.');
    }
  };

  const filtered = enquiries.filter((e) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'unread') return e.status === 'unread' || e.status === 'new';
    return e.status === statusFilter;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-xl text-[#1E3B2B]">Customer Contact Enquiries</h3>
          <p className="text-xs text-stone-500">Manage messages submitted through the Contact Us page.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-xs font-bold"
        >
          <option value="all">All ({enquiries.length})</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="p-6 bg-white rounded-2xl border border-stone-200 text-xs text-stone-500">Loading enquiries...</div>
      ) : filtered.length === 0 ? (
        <div className="p-8 bg-white rounded-2xl border border-stone-200 text-xs text-stone-500 text-center">
          No contact enquiries in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((enq) => (
            <div key={enq.id} className="bg-white rounded-2xl p-5 border border-stone-200 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#1E3B2B]">{enq.name}</span>
                    <span className="text-xs text-stone-500">{enq.email}</span>
                    {enq.phone && <span className="text-xs text-stone-400">• {enq.phone}</span>}
                  </div>
                  <p className="text-xs font-semibold text-emerald-800 mt-0.5">{enq.subject || 'General Enquiry'}</p>
                </div>
                <select
                  value={enq.status === 'new' ? 'unread' : enq.status}
                  onChange={(e) => updateStatus(enq.id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold"
                >
                  <option value="unread">Unread</option>
                  <option value="read">Read</option>
                  <option value="replied">Replied</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <p className="text-xs text-stone-700 bg-[#FAF7F2] p-3 rounded-xl border border-stone-100">{enq.message}</p>
              <div className="flex items-center justify-between text-[11px] text-stone-400">
                <span>Received: {enq.created_at}</span>
                <button
                  type="button"
                  onClick={() => handleDelete(enq.id)}
                  className="text-red-600 font-bold hover:underline cursor-pointer"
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
