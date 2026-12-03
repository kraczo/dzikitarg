type StudioContent = { bio?: string | null; images?: string[] | null };

export function hasStudioContent(portfolio?: StudioContent | null) {
  return Boolean(portfolio?.bio?.trim() || portfolio?.images?.some(photo => photo.trim()));
}
