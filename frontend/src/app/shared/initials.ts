/** "Casa Llevant Boutique" → "CL": the cover of a hotel, as the API has no photos. */
export function hotelInitials(name: string): string {
  const all = name.trim().split(/\s+/).filter(Boolean);
  const words = all.filter((w) => !/^(hotel|hostal|i|de|del|la|el)$/i.test(w));
  return (words.length ? words : all)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
}
