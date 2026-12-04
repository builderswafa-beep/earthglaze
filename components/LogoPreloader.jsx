'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function LogoPreloader() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  // Always start in 'idle' so SSR and initial client hydration match 100% (no hydration mismatch on refresh)
  const [phase, setPhase] = useState('idle'); // 'idle' | 'center' | 'flying' | 'done'
  const [logoCoords, setLogoCoords] = useState(null);
  const [progress, setProgress] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const preloaderLogoRef = useRef(null);

  useEffect(() => {
    if (isAdminRoute) {
      setPhase('done');
      return;
    }

    try {
      if (sessionStorage.getItem('eg_preloaded') === 'true') {
        setPhase('done');
        return;
      }
    } catch {}

    setPhase('center');
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let cancelled = false;
    let animFrame = null;
    let measureTimer = null;
    let flyTimer = null;
    let doneTimer = null;

    const finishPreloader = () => {
      if (cancelled) return;
      document.body.style.overflow = originalOverflow || '';
      const headerLogo = document.getElementById('header-brand-logo');
      if (headerLogo) {
        headerLogo.style.opacity = '1';
        headerLogo.style.transition = 'opacity 0.2s ease-in';
      }
      try {
        sessionStorage.setItem('eg_preloaded', 'true');
      } catch {}
      setPhase('done');
    };

    // Absolute safety timeout: force completion after 1.6s max
    const safetyTimer = setTimeout(finishPreloader, 1600);

    measureTimer = setTimeout(() => {
      if (cancelled || !preloaderLogoRef.current) return;
      const rect = preloaderLogoRef.current.getBoundingClientRect();
      setLogoCoords({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    }, 30);

    const startProgressTime = performance.now();
    const progressDuration = 550;

    const updateProgress = (now) => {
      if (cancelled) return;
      const elapsed = now - startProgressTime;
      const pct = Math.min(Math.round((elapsed / progressDuration) * 100), 100);
      setProgress(pct);

      if (pct < 100) {
        animFrame = requestAnimationFrame(updateProgress);
      } else {
        flyTimer = setTimeout(() => {
          if (cancelled) return;
          const headerLogo = document.getElementById('header-brand-logo');
          if (headerLogo) {
            const hRect = headerLogo.getBoundingClientRect();
            setTargetRect({
              top: hRect.top,
              left: hRect.left,
              width: hRect.width,
              height: hRect.height,
            });
            headerLogo.style.opacity = '0';
          }
          setPhase('flying');
          document.body.style.overflow = originalOverflow || '';
          doneTimer = setTimeout(finishPreloader, 450);
        }, 60);
      }
    };

    animFrame = requestAnimationFrame(updateProgress);

    return () => {
      cancelled = true;
      if (animFrame) cancelAnimationFrame(animFrame);
      clearTimeout(measureTimer);
      clearTimeout(flyTimer);
      clearTimeout(doneTimer);
      clearTimeout(safetyTimer);
      document.body.style.overflow = originalOverflow || '';
    };
  }, [isAdminRoute]);

  if (isAdminRoute || phase === 'idle' || phase === 'done') return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] pointer-events-auto transition-opacity duration-500 flex flex-col items-center justify-center ${
        phase === 'flying' ? 'bg-transparent pointer-events-none' : 'bg-[#FAF7F2]'
      }`}
      aria-hidden="true"
      aria-label="Loading EarthGlaze"
    >
      <div
        className={`absolute inset-0 bg-[#FAF7F2] transition-opacity duration-500 ease-out pointer-events-none ${
          phase === 'flying' ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {phase === 'center' && (
        <div className="relative z-10 flex flex-col items-center justify-center space-y-6 animate-fadeIn">
          <div ref={preloaderLogoRef} className="relative flex items-center justify-center p-2">
            <img
              src="/assets/earthglaze-logo-hd.png"
              alt="EarthGlaze Logo"
              className="h-24 sm:h-28 md:h-32 w-auto object-contain drop-shadow-[0_12px_28px_rgba(30,59,43,0.12)] animate-pulse-slow"
            />
          </div>

          <div className="w-48 sm:w-56 flex flex-col items-center space-y-2.5">
            <div className="w-full h-1 bg-[#E8DEC8]/70 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#235327] via-[#1E3B2B] to-[#C28328] rounded-full transition-all duration-100 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-serif uppercase tracking-[0.25em] text-[#1E3B2B]/80 font-semibold">
                Pure Botanicals
              </span>
              <span className="text-[10px] font-mono text-[#235327] font-bold">
                {progress}%
              </span>
            </div>
          </div>
        </div>
      )}

      {phase === 'flying' && logoCoords && targetRect && (
        <img
          src="/assets/earthglaze-logo-hd.png"
          alt="EarthGlaze"
          className="fixed z-[10000] object-contain pointer-events-none"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            transition: 'all 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      )}

      {phase === 'flying' && (!logoCoords || !targetRect) && (
        <img
          src="/assets/earthglaze-logo-hd.png"
          alt="EarthGlaze"
          className="h-24 w-auto object-contain opacity-0 transition-opacity duration-300"
        />
      )}

      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
