import { Outfit } from 'next/font/google';
import './globals.css';
import Providers from '../components/Providers';
import { getCmsContent } from '../lib/db';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  try {
    const { content } = getCmsContent('published');
    const seo = content?.seo?.global || {};
    return {
      title: seo.site_title || 'EarthGlaze • Skincare That Feels Personal',
      description:
        seo.meta_description ||
        'Pure, botanical and artisanal skincare crafted with natural herbs, cold-pressed oils and Ayurvedic wisdom.',
      keywords: seo.keywords || undefined,
      openGraph: seo.og_image ? { images: [seo.og_image] } : undefined,
      icons: {
        icon: content?.navbar?.brand?.logo || '/assets/earthglaze-logo-hd.png',
      },
    };
  } catch {
    return {
      title: 'EarthGlaze • Skincare That Feels Personal',
      description:
        'Pure, botanical and artisanal skincare crafted with natural herbs, cold-pressed oils and Ayurvedic wisdom.',
      icons: {
        icon: '/assets/earthglaze-logo-hd.png',
      },
    };
  }
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#FAF7F2',
};

export default function RootLayout({ children }) {
  let initialContent = null;
  try {
    initialContent = getCmsContent('published').content;
  } catch {
    initialContent = null;
  }

  return (
    <html lang="en" className={`scroll-smooth ${outfit.variable}`}>
      <body className="bg-[#FAF7F2] text-[#1E3B2B] font-sans antialiased selection:bg-[#235327] selection:text-white min-h-screen flex flex-col font-normal">
        <Providers initialContent={initialContent}>{children}</Providers>
      </body>
    </html>
  );
}
