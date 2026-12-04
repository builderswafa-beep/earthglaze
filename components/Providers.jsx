'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { SiteContentProvider } from '../context/SiteContentContext';
import Navbar from './Navbar';
import Footer from './Footer';
import MiniCart from './MiniCart';
import CartNotificationToast from './CartNotificationToast';
import StickyFloatingActions from './StickyFloatingActions';
import LogoPreloader from './LogoPreloader';
import ScrollAnimationController from './ScrollAnimationController';

export default function Providers({ initialContent, children }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  return (
    <SiteContentProvider initialContent={initialContent}>
      <AuthProvider>
        <CartProvider>
          {!isAdminRoute && <LogoPreloader />}
          {!isAdminRoute && <ScrollAnimationController />}
          {!isAdminRoute && <Navbar />}
          <main className="flex-grow">{children}</main>
          {!isAdminRoute && <Footer />}
          {!isAdminRoute && <MiniCart />}
          {!isAdminRoute && <CartNotificationToast />}
          {!isAdminRoute && <StickyFloatingActions />}
        </CartProvider>
      </AuthProvider>
    </SiteContentProvider>
  );
}
