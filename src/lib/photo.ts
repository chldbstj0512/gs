const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export function photoUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${url}/storage/v1/object/public/photos/${path}`;
}
