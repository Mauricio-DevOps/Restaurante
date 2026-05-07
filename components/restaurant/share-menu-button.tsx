"use client";

import { useState } from "react";

type ShareMenuButtonProps = {
  restaurantId: string;
};

export function ShareMenuButton({ restaurantId }: ShareMenuButtonProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleShare() {
    const url = `${window.location.origin}/cardapio/${restaurantId}`;

    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copiado.");
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback(url);
    }

    window.setTimeout(() => setFeedback(null), 2500);
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleShare}
        className="w-full rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
      >
        Compartilhar cardapio
      </button>

      {feedback ? (
        <div className="rounded-2xl border border-[var(--border)] bg-white/70 px-3 py-2 text-xs leading-5 text-stone-600">
          {feedback}
        </div>
      ) : null}
    </div>
  );
}
