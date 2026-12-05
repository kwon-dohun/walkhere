import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OnboardingPage } from '@/components/Onboarding';
import { getWalks } from '@/lib/data';
import { getDictionary, isLocale } from '@/lib/i18n';
import { toListItem } from '@/lib/walk-list';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getDictionary(lang).onboardTitle, robots: { index: false, follow: false } };
}

export default async function WelcomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const { walks } = await getWalks(false);
  const items = walks.filter((walk) => walk.is_trending).map((walk) => toListItem(walk));
  return <OnboardingPage walks={items} lang={lang} />;
}
