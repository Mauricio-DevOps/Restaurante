"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { saveRestaurantMenuAction } from "@/app/restaurante/cardapio/actions";
import { RestaurantMenuPreview } from "@/components/restaurant/menu-preview";
import type {
  MenuCategoryDraft,
  MenuItemDraft,
  RestaurantMenuActionState,
  RestaurantMenuDraft,
  RestaurantMenuEditorView,
} from "@/lib/restaurant/types";
import { initialRestaurantMenuActionState } from "@/lib/restaurant/types";
import {
  createTempId,
  formatPriceInCents,
  isPersistedId,
  mapViewToDraft,
  moveArrayItem,
  normalizePreviewCategories,
  parsePriceInputToCents,
} from "@/lib/restaurant/utils";

function buildPreviewCategories(
  draft: RestaurantMenuDraft,
  itemPreviewUrls: Record<string, string>,
) {
  return normalizePreviewCategories(draft.categories).map((category) => ({
    id: category.id,
    name: category.name || "Categoria sem nome",
    status: category.status,
    items: category.items.map((item) => {
      let priceLabel = "R$ 0,00";

      try {
        priceLabel = formatPriceInCents(parsePriceInputToCents(item.priceInput || "0"));
      } catch {
        priceLabel = "Valor inválido";
      }

      return {
        id: item.id,
        name: item.name || "Item sem nome",
        description: item.description || "Descrição do item",
        priceLabel,
        imageUrl: itemPreviewUrls[item.id] ?? item.imageUrl,
        status: item.status,
      };
    }),
  }));
}

function StatusBadge({ status }: { status: "ACTIVE" | "INACTIVE" }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${
        status === "ACTIVE"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-stone-200 bg-stone-100 text-stone-700"
      }`}
    >
      {status === "ACTIVE" ? "Ativo" : "Inativo"}
    </span>
  );
}

function SaveFeedback({ state }: { state: RestaurantMenuActionState }) {
  if (!state.message || state.status === "idle") {
    return null;
  }

  return (
    <div
      className={`rounded-2xl px-4 py-3 text-sm ${
        state.status === "success"
          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {state.message}
    </div>
  );
}

export function RestaurantMenuEditor({
  initialView,
}: {
  initialView: RestaurantMenuEditorView;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    saveRestaurantMenuAction,
    initialRestaurantMenuActionState,
  );
  const [draft, setDraft] = useState(() => mapViewToDraft(initialView));
  const [clientMessage, setClientMessage] = useState<string | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [itemPreviewUrls, setItemPreviewUrls] = useState<Record<string, string>>({});
  const [draggingCategoryId, setDraggingCategoryId] = useState<string | null>(null);
  const [draggingItem, setDraggingItem] = useState<{
    categoryId: string;
    itemId: string;
  } | null>(null);

  useEffect(() => {
    setDraft(mapViewToDraft(initialView));
    setClientMessage(null);
    setCoverPreviewUrl(null);
    setItemPreviewUrls((currentPreviews) => {
      Object.values(currentPreviews).forEach((url) => URL.revokeObjectURL(url));
      return {};
    });
  }, [initialView]);

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
    }
  }, [router, state.status]);

  useEffect(() => {
    return () => {
      if (coverPreviewUrl) {
        URL.revokeObjectURL(coverPreviewUrl);
      }

      Object.values(itemPreviewUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [coverPreviewUrl, itemPreviewUrls]);

  function setCoverFile(file: File | null) {
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }

    setCoverPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  function setItemFile(itemId: string, file: File | null) {
    setItemPreviewUrls((current) => {
      const next = { ...current };

      if (next[itemId]) {
        URL.revokeObjectURL(next[itemId]);
      }

      if (file) {
        next[itemId] = URL.createObjectURL(file);
      } else {
        delete next[itemId];
      }

      return next;
    });
  }

  function updateCategory(
    categoryId: string,
    updater: (category: MenuCategoryDraft) => MenuCategoryDraft,
  ) {
    setDraft((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === categoryId ? updater(category) : category,
      ),
    }));
  }

  function updateItem(
    categoryId: string,
    itemId: string,
    updater: (item: MenuItemDraft) => MenuItemDraft,
  ) {
    updateCategory(categoryId, (category) => ({
      ...category,
      items: category.items.map((item) => (item.id === itemId ? updater(item) : item)),
    }));
  }

  function addCategory() {
    setClientMessage(null);
    setDraft((current) => ({
      ...current,
      categories: [
        ...current.categories,
        {
          id: createTempId("cat"),
          name: "",
          status: "ACTIVE",
          items: [],
        },
      ],
    }));
  }

  function addItem(categoryId: string) {
    setClientMessage(null);
    updateCategory(categoryId, (category) => ({
      ...category,
      items: [
        ...category.items,
        {
          id: createTempId("item"),
          name: "",
          description: "",
          priceInput: "",
          imageUrl: null,
          imagePath: null,
          status: "ACTIVE",
        },
      ],
    }));
  }

  function removeCategory(categoryId: string) {
    const category = draft.categories.find((entry) => entry.id === categoryId);

    if (!category) {
      return;
    }

    if (category.items.length > 0) {
      setClientMessage(
        "Não é possível excluir uma categoria que ainda possui itens vinculados.",
      );
      return;
    }

    setClientMessage(null);

    setDraft((current) => ({
      ...current,
      categories: current.categories.filter((entry) => entry.id !== categoryId),
      deletedCategoryIds: isPersistedId(categoryId)
        ? [...new Set([...current.deletedCategoryIds, categoryId])]
        : current.deletedCategoryIds,
    }));
  }

  function removeItem(categoryId: string, itemId: string) {
    setClientMessage(null);
    setItemFile(itemId, null);

    setDraft((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              items: category.items.filter((item) => item.id !== itemId),
            }
          : category,
      ),
      deletedItemIds: isPersistedId(itemId)
        ? [...new Set([...current.deletedItemIds, itemId])]
        : current.deletedItemIds,
    }));
  }

  function reorderCategories(sourceId: string, targetId: string) {
    setDraft((current) => {
      const sourceIndex = current.categories.findIndex((category) => category.id === sourceId);
      const targetIndex = current.categories.findIndex((category) => category.id === targetId);

      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
        return current;
      }

      return {
        ...current,
        categories: moveArrayItem(current.categories, sourceIndex, targetIndex),
      };
    });
  }

  function reorderItems(categoryId: string, sourceId: string, targetId: string) {
    updateCategory(categoryId, (category) => {
      const sourceIndex = category.items.findIndex((item) => item.id === sourceId);
      const targetIndex = category.items.findIndex((item) => item.id === targetId);

      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
        return category;
      }

      return {
        ...category,
        items: moveArrayItem(category.items, sourceIndex, targetIndex),
      };
    });
  }

  const previewCategories = buildPreviewCategories(draft, itemPreviewUrls);

  return (
    <form
      action={formAction}
      className="grid gap-6 xl:grid-cols-[minmax(0,1.18fr)_minmax(360px,0.82fr)]"
    >
      <input
        type="hidden"
        name="draft"
        value={JSON.stringify({
          restaurantId: draft.restaurantId,
          restaurantName: draft.restaurantName,
          publicDescription: draft.publicDescription.trim() || null,
          coverImageUrl: draft.coverImageUrl,
          coverImagePath: draft.coverImagePath,
          primaryColor: draft.primaryColor,
          secondaryColor: draft.secondaryColor,
          categories: draft.categories,
          deletedItemIds: draft.deletedItemIds,
          deletedCategoryIds: draft.deletedCategoryIds,
        })}
      />

      <div className="space-y-6">
        <section className="glass-card rounded-[1.75rem] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                Publicação imediata
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                Aparência e capa
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                Troque as cores da identidade visual e a imagem de capa do
                cardápio. A prévia ao lado muda em tempo real antes de salvar.
              </p>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {pending ? "Salvando..." : "Salvar e publicar"}
            </button>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
            <div className="space-y-4">
              <label className="block space-y-2">
                <span className="text-sm font-medium text-stone-800">
                  Nome do restaurante
                </span>
                <input
                  type="text"
                  value={draft.restaurantName}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      restaurantName: event.target.value,
                    }))
                  }
                  placeholder="Ex.: Brilho da Estancia"
                  className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm font-medium text-stone-800">
                  Descricao do cardapio
                </span>
                <textarea
                  value={draft.publicDescription}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      publicDescription: event.target.value,
                    }))
                  }
                  rows={4}
                  maxLength={280}
                  placeholder="Ex.: Cozinha autoral, drinks da casa e pratos para compartilhar."
                  className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm font-medium text-stone-800">
                  Capa do restaurante
                </span>
                <input
                  name="coverImage"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    setCoverFile(event.currentTarget.files?.[0] ?? null)
                  }
                  className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-700 file:mr-4 file:rounded-full file:border-0 file:bg-stone-950 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-sm font-medium text-stone-800">
                    Cor primária
                  </span>
                  <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3">
                    <input
                      type="color"
                      value={draft.primaryColor}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          primaryColor: event.target.value,
                        }))
                      }
                      className="h-10 w-12 rounded-xl border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={draft.primaryColor}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          primaryColor: event.target.value,
                        }))
                      }
                      className="w-full bg-transparent text-sm text-stone-900 outline-none"
                    />
                  </div>
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-medium text-stone-800">
                    Cor secundária
                  </span>
                  <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3">
                    <input
                      type="color"
                      value={draft.secondaryColor}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          secondaryColor: event.target.value,
                        }))
                      }
                      className="h-10 w-12 rounded-xl border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={draft.secondaryColor}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          secondaryColor: event.target.value,
                        }))
                      }
                      className="w-full bg-transparent text-sm text-stone-900 outline-none"
                    />
                  </div>
                </label>
              </div>
            </div>

            <div className="overflow-hidden rounded-[1.5rem] border border-[var(--border)] bg-stone-100">
              {coverPreviewUrl || draft.coverImageUrl ? (
                <img
                  src={coverPreviewUrl ?? draft.coverImageUrl ?? ""}
                  alt="Prévia da capa"
                  className="h-full min-h-52 w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full min-h-52 items-center justify-center px-4 text-center text-sm font-medium text-white"
                  style={{
                    background: `linear-gradient(135deg, ${draft.primaryColor} 0%, ${draft.secondaryColor} 100%)`,
                  }}
                >
                  A capa do restaurante aparece aqui
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="glass-card rounded-[1.75rem] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                Estrutura do cardápio
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                Categorias e itens
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                Arraste para reordenar categorias e itens. Itens precisam de
                foto, nome, descrição e valor para serem publicados.
              </p>
            </div>

            <button
              type="button"
              onClick={addCategory}
              className="rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Adicionar categoria
            </button>
          </div>

          <div className="mt-6 space-y-5">
            {draft.categories.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-[var(--border)] bg-stone-50 px-5 py-10 text-center text-sm leading-6 text-stone-600">
                Nenhuma categoria criada ainda. Adicione a primeira categoria
                para começar a montar o cardápio.
              </div>
            ) : null}

            {draft.categories.map((category) => (
              <article
                key={category.id}
                draggable
                onDragStart={() => setDraggingCategoryId(category.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (draggingCategoryId) {
                    reorderCategories(draggingCategoryId, category.id);
                  }
                  setDraggingCategoryId(null);
                }}
                onDragEnd={() => setDraggingCategoryId(null)}
                className="rounded-[1.5rem] border border-[var(--border)] bg-white/80 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                      Categoria arrastável
                    </div>
                    <StatusBadge status={category.status} />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateCategory(category.id, (currentCategory) => ({
                          ...currentCategory,
                          status:
                            currentCategory.status === "ACTIVE"
                              ? "INACTIVE"
                              : "ACTIVE",
                        }))
                      }
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                    >
                      {category.status === "ACTIVE" ? "Inativar" : "Reativar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCategory(category.id)}
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 transition hover:bg-red-100"
                    >
                      Excluir categoria
                    </button>
                    <button
                      type="button"
                      onClick={() => addItem(category.id)}
                      className="rounded-xl border border-[var(--border)] bg-stone-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
                    >
                      Adicionar item
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block space-y-2">
                    <span className="text-sm font-medium text-stone-800">
                      Nome da categoria
                    </span>
                    <input
                      type="text"
                      value={category.name}
                      onChange={(event) =>
                        updateCategory(category.id, (currentCategory) => ({
                          ...currentCategory,
                          name: event.target.value,
                        }))
                      }
                      placeholder="Ex.: Entradas"
                      className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                    />
                  </label>
                </div>

                <div className="mt-5 space-y-4">
                  {category.items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--border)] bg-stone-50 px-4 py-6 text-sm text-stone-600">
                      Essa categoria ainda não possui itens.
                    </div>
                  ) : null}

                  {category.items.map((item) => (
                    <section
                      key={item.id}
                      draggable
                      onDragStart={() =>
                        setDraggingItem({
                          categoryId: category.id,
                          itemId: item.id,
                        })
                      }
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => {
                        if (
                          draggingItem &&
                          draggingItem.categoryId === category.id
                        ) {
                          reorderItems(category.id, draggingItem.itemId, item.id);
                        }
                        setDraggingItem(null);
                      }}
                      onDragEnd={() => setDraggingItem(null)}
                      className="rounded-[1.35rem] border border-[var(--border)] bg-stone-50 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand-deep)]">
                            Item arrastável
                          </div>
                          <StatusBadge status={item.status} />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(category.id, item.id, (currentItem) => ({
                                ...currentItem,
                                status:
                                  currentItem.status === "ACTIVE"
                                    ? "INACTIVE"
                                    : "ACTIVE",
                              }))
                            }
                            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                          >
                            {item.status === "ACTIVE" ? "Inativar" : "Reativar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(category.id, item.id)}
                            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 transition hover:bg-red-100"
                          >
                            Excluir item
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
                        <div className="space-y-4">
                          <label className="block space-y-2">
                            <span className="text-sm font-medium text-stone-800">
                              Nome do item
                            </span>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(event) =>
                                updateItem(category.id, item.id, (currentItem) => ({
                                  ...currentItem,
                                  name: event.target.value,
                                }))
                              }
                              placeholder="Ex.: Bruschetta da casa"
                              className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                            />
                          </label>

                          <label className="block space-y-2">
                            <span className="text-sm font-medium text-stone-800">
                              Descrição
                            </span>
                            <textarea
                              value={item.description}
                              onChange={(event) =>
                                updateItem(category.id, item.id, (currentItem) => ({
                                  ...currentItem,
                                  description: event.target.value,
                                }))
                              }
                              rows={3}
                              placeholder="Descreva o prato para o cliente."
                              className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                            />
                          </label>

                          <label className="block space-y-2">
                            <span className="text-sm font-medium text-stone-800">
                              Valor
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={item.priceInput}
                              onChange={(event) =>
                                updateItem(category.id, item.id, (currentItem) => ({
                                  ...currentItem,
                                  priceInput: event.target.value,
                                }))
                              }
                              placeholder="0,00"
                              className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                            />
                          </label>
                        </div>

                        <div className="space-y-3">
                          <div className="overflow-hidden rounded-[1.25rem] border border-[var(--border)] bg-white">
                            {itemPreviewUrls[item.id] || item.imageUrl ? (
                              <img
                                src={itemPreviewUrls[item.id] ?? item.imageUrl ?? ""}
                                alt={item.name || "Imagem do item"}
                                className="aspect-[4/3] w-full object-cover"
                              />
                            ) : (
                              <div className="flex aspect-[4/3] items-center justify-center px-4 text-center text-sm text-stone-500">
                                A foto do item aparece aqui
                              </div>
                            )}
                          </div>

                          <label className="block space-y-2">
                            <span className="text-sm font-medium text-stone-800">
                              Foto do item
                            </span>
                            <input
                              name={`itemImage__${item.id}`}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(event) =>
                                setItemFile(item.id, event.currentTarget.files?.[0] ?? null)
                              }
                              className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-700 file:mr-4 file:rounded-full file:border-0 file:bg-stone-950 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                            />
                          </label>
                        </div>
                      </div>
                    </section>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {clientMessage ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {clientMessage}
          </div>
        ) : null}

        <SaveFeedback state={state} />
      </div>

      <div className="space-y-6 xl:sticky xl:top-5 xl:self-start">
        <RestaurantMenuPreview
          restaurantName={draft.restaurantName}
          restaurantDescription={draft.publicDescription.trim() || null}
          coverImageUrl={coverPreviewUrl ?? draft.coverImageUrl}
          primaryColor={draft.primaryColor}
          secondaryColor={draft.secondaryColor}
          categories={previewCategories}
          emptyMessage="Ative categorias e itens para publicar o cardápio."
        />

        <div className="glass-card rounded-[1.5rem] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Acesso rápido
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/restaurante"
              className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Resumo do restaurante
            </Link>
            <Link
              href={`/cardapio/${draft.restaurantId}`}
              className="rounded-2xl bg-stone-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
              target="_blank"
              rel="noreferrer"
            >
              Abrir cardápio público
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
