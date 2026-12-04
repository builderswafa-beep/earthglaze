'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DEFAULT_SITE_CONTENT, saveStoredContent } from '../lib/siteContent';
import api from '../lib/api';

const SiteContentContext = createContext({
  content: DEFAULT_SITE_CONTENT,
  loading: false,
  getSection: () => ({}),
  refreshContent: async () => {},
});

export function SiteContentProvider({ initialContent, children }) {
  const [content, setContent] = useState(initialContent || DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(!initialContent);

  const refreshContent = useCallback(async () => {
    try {
      const res = await api.admin.getContent('published');
      if (res && res.success && res.content) {
        setContent(res.content);
        saveStoredContent(res.content);
      }
    } catch {
      // Keep current content on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialContent) {
      refreshContent();
    }

    const handleUpdate = (e) => {
      if (e?.detail && typeof e.detail === 'object') {
        setContent(e.detail);
      } else {
        refreshContent();
      }
    };

    window.addEventListener('earthglaze:content-updated', handleUpdate);
    return () => {
      window.removeEventListener('earthglaze:content-updated', handleUpdate);
    };
  }, [initialContent, refreshContent]);

  const getSection = useCallback(
    (pageKey, sectionKey) => {
      return content?.[pageKey]?.[sectionKey] || DEFAULT_SITE_CONTENT?.[pageKey]?.[sectionKey] || {};
    },
    [content]
  );

  return (
    <SiteContentContext.Provider value={{ content, loading, getSection, refreshContent }}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContentContext() {
  return useContext(SiteContentContext);
}
