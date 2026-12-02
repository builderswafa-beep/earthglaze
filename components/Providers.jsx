'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import MiniCart from './MiniCart';
import CartNotificationToast from './CartNotificationToast';
import StickyFloatingActions from './StickyFloatingActions';
import LogoPreloader from './LogoPreloader';
import ScrollAnimationController from './ScrollAnimationController';

export default function Providers({ children }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  return (
    <AuthProvider>
      <CartProvider>
        {!isAdminRoute && <LogoPreloader />}
        <ScrollAnimationController />
        {children}
        <MiniCart />
        <CartNotificationToast />
        {!isAdminRoute && <StickyFloatingActions />}
      </CartProvider>
    </AuthProvider>
  );
}
