"use client";

type MasterDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
};

export function MasterDialog({
  open,
  title,
  description,
  onClose,
  children,
}: MasterDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 px-4 py-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="glass-card w-full max-w-xl rounded-[1.75rem] p-6 shadow-[0_28px_80px_rgba(15,23,42,0.28)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold text-stone-950">{title}</h3>
            {description ? (
              <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border)] bg-white/85 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-white"
          >
            Fechar
          </button>
        </div>

        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

