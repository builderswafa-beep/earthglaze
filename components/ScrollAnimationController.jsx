'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Universal Scroll & Entrance Animation Controller
 * Detects all page sections and elements with entrance animation classes
 * across every page in the application, applying smooth botanical reveals.
 */
export default function ScrollAnimationController() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let observer = null;
    const failsafeTimers = [];

    const timer = setTimeout(() => {
      const targets = document.querySelectorAll(
        'section:not(.no-auto-reveal), [data-reveal], .reveal-section, .page-header-banner, .animate-on-scroll'
      );

      if (!targets.length) return;

      if (!('IntersectionObserver' in window)) {
        targets.forEach((el) => el.classList.add('section-entered'));
        return;
      }

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('section-entered');
              observer?.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.05,
          rootMargin: '0px 0px -20px 0px',
        }
      );

      targets.forEach((el, index) => {
        if (!el.classList.contains('section-entered')) {
          el.classList.add('section-reveal-init');
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.95) {
            const t = setTimeout(() => el.classList.add('section-entered'), Math.min(index * 50, 200));
            failsafeTimers.push(t);
            return;
          }
          observer.observe(el);
        }
      });

      // Failsafe: ensure no section ever stays invisible after 1.2s
      const globalFailsafe = setTimeout(() => {
        targets.forEach((el) => el.classList.add('section-entered'));
      }, 1200);
      failsafeTimers.push(globalFailsafe);
    }, 50);

    return () => {
      clearTimeout(timer);
      failsafeTimers.forEach(clearTimeout);
      if (observer) observer.disconnect();
    };
  }, [pathname]);

  return null;
}
