/** Pictures of maps and items (`npm run previews`). The one-file game carries its own, because it has nowhere to fetch them from. */
export const picture = (name: string): string => (globalThis as { ahPictures?: Record<string, string> }).ahPictures?.[name] ?? `/previews/${name}.webp`;
