import { apiServerFetch } from '@/lib/api-server';

type FeaturedPage = {
  id: string;
  slug: string;
  headerTitle: string;
  headerDescription: string;
};

export async function getFeaturedPages(): Promise<FeaturedPage[]> {
  try {
    const response = await apiServerFetch('/marketing/featured-pages', {
      method: 'GET',
      next: {
        revalidate: 600, // Revalidate every 10 minutes
      },
    });

    if (!response.ok) {
      return [];
    }

    return await response.json();
  } catch (error) {
    // The API may be unreachable (for example while building); show no pages.
    console.error('Failed to fetch featured pages', error);
    return [];
  }
}
