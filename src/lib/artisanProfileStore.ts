import type { Artisan } from "../types/index.ts";

const STORAGE_KEY = "kalasetu_artisan_profile_overrides_v1";

export type ArtisanProfileOverride = Partial<
  Pick<
    Artisan,
    | "name"
    | "businessName"
    | "cluster"
    | "state"
    | "craftFocus"
    | "bio"
    | "yearsOfExperience"
    | "productsManufactured"
    | "productionCapacity"
    | "contactPhone"
    | "certifications"
    | "avatarUrl"
    | "preferredLanguage"
  >
>;

function readAll(): Record<string, ArtisanProfileOverride> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getArtisanProfileOverride(artisanId: string): ArtisanProfileOverride | null {
  if (!artisanId) return null;
  const all = readAll();
  return all[artisanId] || null;
}

export function saveArtisanProfileOverride(
  artisanId: string,
  patch: ArtisanProfileOverride
): boolean {
  if (!artisanId || typeof window === "undefined") return false;
  try {
    const all = readAll();
    all[artisanId] = {
      ...(all[artisanId] || {}),
      ...patch,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export function mergeArtisanWithOverride(artisan: Artisan): Artisan {
  const override = getArtisanProfileOverride(artisan.id);
  if (!override) return artisan;
  return {
    ...artisan,
    ...override,
  };
}
