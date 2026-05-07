export function slugifyRestaurantName(name: string) {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "restaurante";
}

export function buildUniqueRestaurantSlug(
  baseSlug: string,
  existingSlugs: string[],
) {
  const existingSet = new Set(existingSlugs);

  if (!existingSet.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;

  while (existingSet.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }

  return `${baseSlug}-${suffix}`;
}

export function formatMasterDate(dateIso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(dateIso));
}

