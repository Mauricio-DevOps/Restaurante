import type { EntityStatus } from "@/lib/auth/types";

type PreviewItem = {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
  imageUrl: string | null;
  status: EntityStatus;
};

type PreviewCategory = {
  id: string;
  name: string;
  status: EntityStatus;
  items: PreviewItem[];
};

type RestaurantMenuPreviewProps = {
  restaurantName: string;
  restaurantDescription?: string | null;
  coverImageUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  categories: PreviewCategory[];
  compact?: boolean;
  emptyMessage?: string;
};

export function RestaurantMenuPreview({
  restaurantName,
  restaurantDescription,
  coverImageUrl,
  primaryColor,
  secondaryColor,
  categories,
  compact = false,
  emptyMessage = "Nenhum item ativo publicado ainda.",
}: RestaurantMenuPreviewProps) {
  const visibleCategories = categories
    .filter((category) => category.status === "ACTIVE")
    .map((category) => ({
      ...category,
      items: category.items.filter((item) => item.status === "ACTIVE"),
    }))
    .filter((category) => category.items.length > 0);

  const titleSize = compact ? "text-2xl sm:text-3xl" : "text-4xl sm:text-5xl";
  const descriptionSize = compact
    ? "text-sm leading-6"
    : "text-sm leading-7 sm:text-base";
  const bodyPadding = compact ? "p-5" : "p-6 sm:p-8";
  const headerPadding = compact ? "px-5 py-6" : "px-6 py-10 sm:px-8 lg:px-10";
  const gridClass = compact
    ? "grid gap-4 md:grid-cols-2"
    : "grid gap-5 md:grid-cols-2 xl:grid-cols-3";

  return (
    <section
      className="overflow-hidden rounded-[1.75rem] border shadow-[0_24px_80px_rgba(41,24,17,0.12)]"
      style={{
        borderColor: `${primaryColor}33`,
        background: `
          radial-gradient(circle at top left, ${secondaryColor}88 0%, transparent 34%),
          radial-gradient(circle at top right, ${primaryColor}44 0%, transparent 28%),
          linear-gradient(180deg, ${secondaryColor}55 0%, ${primaryColor}1f 52%, ${secondaryColor}4f 100%)
        `,
      }}
    >
      <div
        className="relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
        }}
      >
        {coverImageUrl ? (
          <img
            src={coverImageUrl}
            alt={`Capa de ${restaurantName}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-br from-black/55 via-black/25 to-black/10" />

        <div className={`relative text-white ${headerPadding}`}>
          <h2 className={`font-semibold tracking-tight ${titleSize}`}>
            {restaurantName}
          </h2>
          {restaurantDescription ? (
            <p className={`mt-4 max-w-2xl text-white/85 ${descriptionSize}`}>
              {restaurantDescription}
            </p>
          ) : null}
        </div>
      </div>

      <div className={bodyPadding}>
        {visibleCategories.length > 0 ? (
          <div className="space-y-8">
            <div className="flex flex-wrap gap-2">
              {visibleCategories.map((category) => (
                <span
                  key={category.id}
                  className="rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-stone-800"
                  style={{
                    borderColor: `${primaryColor}40`,
                    backgroundColor: `${secondaryColor}66`,
                  }}
                >
                  {category.name}
                </span>
              ))}
            </div>

            {visibleCategories.map((category) => (
              <section key={category.id} className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xl font-semibold text-stone-950">
                    {category.name}
                  </h3>
                  <div
                    className="h-2 flex-1 rounded-full opacity-70"
                    style={{
                      background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
                    }}
                  />
                </div>

                <div className={gridClass}>
                  {category.items.map((item) => (
                    <article
                      key={item.id}
                      className="overflow-hidden rounded-[1.5rem] border backdrop-blur-sm"
                      style={{
                        borderColor: `${primaryColor}33`,
                        background: `linear-gradient(180deg, ${secondaryColor}80 0%, ${secondaryColor}4d 100%)`,
                      }}
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-stone-200">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm font-medium text-stone-500">
                            Imagem do item
                          </div>
                        )}
                      </div>
                      <div className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-lg font-semibold text-stone-950">
                            {item.name}
                          </h4>
                          <span
                            className="rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white"
                            style={{
                              background: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
                            }}
                          >
                            {item.priceLabel}
                          </span>
                        </div>
                        <p className="text-sm leading-6 text-stone-600">
                          {item.description}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div
            className="rounded-[1.5rem] border border-dashed px-5 py-10 text-center text-sm leading-6 text-stone-700"
            style={{
              borderColor: `${primaryColor}40`,
              backgroundColor: `${secondaryColor}52`,
            }}
          >
            {emptyMessage}
          </div>
        )}
      </div>
    </section>
  );
}
