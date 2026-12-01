/**
 * Student reviews shown on the paywall. Only add real reviews that students
 * agreed to share; the reviews row stays hidden while this list is empty.
 */
export type PaywallReview = {
  name: string;
  rating: 1 | 2 | 3 | 4 | 5;
  textAr: string;
  textEn: string;
};

export const PAYWALL_REVIEWS: PaywallReview[] = [];
