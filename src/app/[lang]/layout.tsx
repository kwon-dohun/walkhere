import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import '../globals.css';
import BottomNav from '@/components/BottomNav';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import HideOnWalkDetail from '@/components/HideOnWalkDetail';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { getDictionary, htmlLang, isLocale, locales, ogAlternateLocales, ogLocale } from '@/lib/i18n';
import { SITE_NAME, SITE_URL } from '@/lib/site';

// 이 레이아웃이 root layout 입니다 (<html lang> 을 언어별로 설정하기 위해).
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f766e',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${SITE_NAME} - ${t.siteTagline}`,
      template: `%s | ${SITE_NAME}`,
    },
    description: t.siteDescription,
    applicationName: SITE_NAME,
    manifest: '/manifest.webmanifest',
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'default' },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: `${SITE_NAME} - ${t.siteTagline}`,
      description: t.siteDescription,
      locale: ogLocale(lang),
      alternateLocale: ogAlternateLocales(lang),
    },
    icons: {
      icon: '/icons/icon-192.png',
      apple: '/icons/icon-192.png',
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={htmlLang(lang)}>
      <body className="min-h-screen font-sans">
        <Header lang={lang} />
        <main>{children}</main>
        <HideOnWalkDetail>
          <Footer lang={lang} />
        </HideOnWalkDetail>
        <BottomNav lang={lang} />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
