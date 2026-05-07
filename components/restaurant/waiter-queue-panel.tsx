"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import type {
  OperationalEventStatus,
  WaiterDashboardView,
  WaiterQueueEventView,
} from "@/lib/restaurant/types";

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatElapsed(startIso: string, endIso?: string | null) {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const totalMinutes = Math.max(0, Math.round((end - start) / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}min`;
  }

  return `${minutes}min`;
}

function getStatusBadgeClass(status: OperationalEventStatus) {
  switch (status) {
    case "PENDENTE":
      return "border-amber-200 bg-amber-50 text-amber-900";
    case "EM_ATENDIMENTO":
      return "border-sky-200 bg-sky-50 text-sky-900";
    case "RESOLVIDO":
      return "border-emerald-200 bg-emerald-50 text-emerald-900";
    default:
      return "border-stone-200 bg-stone-50 text-stone-800";
  }
}

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(payload?.error ?? "Nao foi possivel concluir a operacao.");
  }
}

export function WaiterQueuePanel({ initialView }: { initialView: WaiterDashboardView }) {
  const [view, setView] = useState(initialView);
  const [selectedEventId, setSelectedEventId] = useState(initialView.queue[0]?.id ?? null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setView(initialView);
    setSelectedEventId((current) => current ?? initialView.queue[0]?.id ?? null);
  }, [initialView]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void fetch("/api/garcom/queue", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Nao foi possivel atualizar a fila do garcom.");
          }

          return response.json() as Promise<WaiterDashboardView>;
        })
        .then((nextView) => {
          setView(nextView);
          setSelectedEventId((current) => {
            if (current && nextView.queue.some((event) => event.id === current)) {
              return current;
            }

            return nextView.queue[0]?.id ?? null;
          });
        })
        .catch((nextError) => {
          setError(nextError instanceof Error ? nextError.message : "Falha ao atualizar a fila.");
        });
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!feedback && !error) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setFeedback(null);
      setError(null);
    }, 3200);

    return () => window.clearTimeout(timeoutId);
  }, [error, feedback]);

  const selectedEvent = useMemo(
    () => view.queue.find((event) => event.id === selectedEventId) ?? null,
    [selectedEventId, view.queue],
  );

  function refreshQueue() {
    return fetch("/api/garcom/queue", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Nao foi possivel atualizar a fila do garcom.");
        }

        return response.json() as Promise<WaiterDashboardView>;
      })
      .then((nextView) => {
        setView(nextView);
        setSelectedEventId((current) => {
          if (current && nextView.queue.some((event) => event.id === current)) {
            return current;
          }

          return nextView.queue[0]?.id ?? null;
        });
      });
  }

  function updateStatus(event: WaiterQueueEventView, nextStatus: OperationalEventStatus) {
    startTransition(() => {
      void postJson("/api/garcom/events/status", {
        eventKind: event.eventKind,
        eventId: event.id,
        nextStatus,
      })
        .then(() => refreshQueue())
        .then(() => {
          setFeedback("Evento atualizado com sucesso.");
        })
        .catch((nextError) => {
          setError(
            nextError instanceof Error
              ? nextError.message
              : "Nao foi possivel atualizar o evento.",
          );
        });
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Fila operacional
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-950">
              Eventos do salao
            </h2>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-3 text-sm text-stone-700">
            {view.queue.length} evento(s)
          </div>
        </div>

        {feedback ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {feedback}
          </div>
        ) : null}

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {view.queue.length === 0 ? (
          <div className="glass-card rounded-[1.5rem] p-6 text-sm leading-6 text-stone-600">
            Nenhum pedido ou solicitacao chegou ainda para este restaurante.
          </div>
        ) : (
          <div className="space-y-3">
            {view.queue.map((event) => (
              <button
                key={event.id}
                type="button"
                onClick={() => setSelectedEventId(event.id)}
                className={`glass-card block w-full rounded-[1.5rem] p-5 text-left transition hover:-translate-y-0.5 ${
                  selectedEvent?.id === event.id ? "ring-2 ring-[var(--brand)]/35" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--brand-deep)]">
                      Mesa {event.tableNumber}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-stone-950">{event.title}</h3>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${getStatusBadgeClass(event.status)}`}
                  >
                    {event.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border border-[var(--border)] bg-white/80 px-3 py-1 text-stone-700">
                    {event.ownership.label}
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-white/80 px-3 py-1 text-stone-700">
                    Criado ha {formatElapsed(event.createdAt)}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-6 text-stone-600">{event.summary}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="glass-card rounded-[1.75rem] p-6">
        {!selectedEvent ? (
          <div className="text-sm leading-6 text-stone-600">
            Selecione um evento na fila para ver os detalhes da mesa.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Detalhe do evento
                </p>
                <h2 className="mt-2 text-3xl font-semibold text-stone-950">
                  Mesa {selectedEvent.tableNumber}
                </h2>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {selectedEvent.title}
                </p>
              </div>

              <span
                className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] ${getStatusBadgeClass(selectedEvent.status)}`}
              >
                {selectedEvent.status.replaceAll("_", " ")}
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm text-stone-700">
                Criado em <strong>{formatTimestamp(selectedEvent.createdAt)}</strong>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm text-stone-700">
                Tempo total: <strong>{formatElapsed(selectedEvent.createdAt)}</strong>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm text-stone-700">
                Inicio do atendimento:{" "}
                <strong>
                  {selectedEvent.acknowledgedAt
                    ? `${formatTimestamp(selectedEvent.acknowledgedAt)} (${formatElapsed(
                        selectedEvent.createdAt,
                        selectedEvent.acknowledgedAt,
                      )})`
                    : "Ainda nao iniciado"}
                </strong>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm text-stone-700">
                Responsabilidade: <strong>{selectedEvent.ownership.label}</strong>
              </div>
            </div>

            {selectedEvent.eventKind === "ORDER" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm text-stone-700">
                  Total do pedido: <strong>{selectedEvent.detail.totalLabel}</strong>
                  {selectedEvent.detail.handledByWaiterName ? (
                    <span>
                      {" "}
                      - atendendo: <strong>{selectedEvent.detail.handledByWaiterName}</strong>
                    </span>
                  ) : null}
                </div>

                <div className="space-y-3">
                  {selectedEvent.detail.items.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-stone-950">{item.name}</h3>
                          <p className="mt-1 text-sm text-stone-600">
                            {item.quantity}x {item.unitPriceLabel}
                          </p>
                        </div>
                        <div className="text-sm font-semibold text-stone-950">
                          {item.lineTotalLabel}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm leading-6 text-stone-700">
                  {selectedEvent.detail.requestType === "PEDIR_CONTA"
                    ? "O cliente pediu o fechamento da conta."
                    : "O cliente solicitou atendimento do garcom na mesa."}
                  {selectedEvent.detail.handledByWaiterName ? (
                    <span>
                      {" "}
                      Em atendimento por{" "}
                      <strong>{selectedEvent.detail.handledByWaiterName}</strong>.
                    </span>
                  ) : null}
                </div>

                {selectedEvent.detail.openTab ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-[var(--border)] bg-stone-950 px-4 py-4 text-sm text-white">
                      Comanda aberta: <strong>{selectedEvent.detail.openTab.totalLabel}</strong>
                    </div>

                    {selectedEvent.detail.openTab.orders.map((order) => (
                      <article
                        key={order.orderId}
                        className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-stone-950">
                              Pedido de {formatTimestamp(order.createdAt)}
                            </h3>
                            <p className="mt-1 text-sm text-stone-600">
                              Status: {order.status.replaceAll("_", " ")}
                            </p>
                          </div>
                          <div className="text-sm font-semibold text-stone-950">
                            {order.totalLabel}
                          </div>
                        </div>

                        <div className="mt-4 space-y-2">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-3 text-sm text-stone-700"
                            >
                              <span>
                                {item.quantity}x {item.name}
                              </span>
                              <strong className="text-stone-950">{item.lineTotalLabel}</strong>
                            </div>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {selectedEvent.status === "PENDENTE" ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => updateStatus(selectedEvent, "EM_ATENDIMENTO")}
                  className="rounded-2xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPending ? "Atualizando..." : "Iniciar atendimento"}
                </button>
              ) : null}

              {selectedEvent.status !== "RESOLVIDO" ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => updateStatus(selectedEvent, "RESOLVIDO")}
                  className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPending ? "Atualizando..." : "Resolver"}
                </button>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
