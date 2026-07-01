"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronsUp, Edit, GripVertical, Trash2 } from "lucide-react";
import type { DragEvent } from "react";
import { useEffect, useState, useTransition } from "react";
import {
  deleteProductAction,
  moveProductAction,
  reorderProductsAction,
  setProductRankAction,
  topProductAction
} from "@/lib/actions/admin-products";

type ProductEditorItem = {
  id: string;
  name: string;
  imageSrc: string;
  imageIsUploaded: boolean;
  status: string;
  prices: string[];
  sizes: string[];
};

type DropTarget = {
  id: string;
  position: "before" | "after";
};

export function ProductReorderEditor({ products }: { products: ProductEditorItem[] }) {
  const [items, setItems] = useState(products);
  const [draggingId, setDraggingId] = useState("");
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    setItems(products);
  }, [products]);

  function persistOrder(nextItems: ProductEditorItem[]) {
    setItems(nextItems);
    startTransition(async () => {
      await reorderProductsAction(nextItems.map((item) => item.id));
      router.refresh();
    });
  }

  function moveLocal(productId: string, direction: "up" | "down") {
    const index = items.findIndex((item) => item.id === productId);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return;

    const nextItems = [...items];
    [nextItems[index], nextItems[targetIndex]] = [nextItems[targetIndex], nextItems[index]];
    setItems(nextItems);
    startTransition(async () => {
      await moveProductAction(productId, direction);
      router.refresh();
    });
  }

  function moveTop(productId: string) {
    const nextItems = [
      ...items.filter((item) => item.id === productId),
      ...items.filter((item) => item.id !== productId)
    ];
    setItems(nextItems);
    startTransition(async () => {
      await topProductAction(productId);
      router.refresh();
    });
  }

  function updateDropTarget(productId: string, event: DragEvent<HTMLTableRowElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    if (!draggingId || draggingId === productId) {
      setDropTarget(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    setDropTarget((current) =>
      current?.id === productId && current.position === position ? current : { id: productId, position }
    );
  }

  function dropOn(targetId: string) {
    if (!draggingId || draggingId === targetId) return;
    const draggedItem = items.find((item) => item.id === draggingId);
    if (!draggedItem) return;

    const nextItems = items.filter((item) => item.id !== draggingId);
    const targetIndex = nextItems.findIndex((item) => item.id === targetId);
    const insertIndex = dropTarget?.position === "after" ? targetIndex + 1 : targetIndex;
    nextItems.splice(insertIndex, 0, draggedItem);
    setDraggingId("");
    setDropTarget(null);
    persistOrder(nextItems);
  }

  function deleteProduct(productId: string, productName: string) {
    const firstConfirm = window.confirm(`Delete ${productName}?`);
    if (!firstConfirm) return;
    const secondConfirm = window.confirm("Confirm deletion. This product will be removed from the catalog.");
    if (!secondConfirm) return;

    setItems((current) => current.filter((item) => item.id !== productId));
    startTransition(async () => {
      await deleteProductAction(productId);
      router.refresh();
    });
  }

  return (
    <section className="ornate-panel overflow-hidden">
      <div className="border-b border-gold/30 p-5">
        <p className="section-kicker">edit mode</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Drag products, move them with controls, set a rank number, or delete products after confirmation.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-5 py-4">Rank</th>
              <th className="px-5 py-4">Product</th>
              <th className="px-5 py-4">Prices</th>
              <th className="px-5 py-4">Sizes</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Controls</th>
            </tr>
          </thead>
          <tbody>
            {items.map((product, index) => {
              const isDropBefore = dropTarget?.id === product.id && dropTarget.position === "before";
              const isDropAfter = dropTarget?.id === product.id && dropTarget.position === "after";

              return (
              <tr
                key={product.id}
                draggable
                onDragStart={(event) => {
                  setDraggingId(product.id);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", product.id);
                }}
                onDragOver={(event) => updateDropTarget(product.id, event)}
                onDrop={(event) => {
                  event.preventDefault();
                  dropOn(product.id);
                }}
                onDragEnd={() => {
                  setDraggingId("");
                  setDropTarget(null);
                }}
                className={`cursor-move border-b border-gold/20 transition-colors ${
                  draggingId === product.id ? "bg-paper opacity-60" : ""
                } ${isDropBefore ? "bg-card shadow-[inset_0_3px_0_rgba(199,164,107,0.9)]" : ""} ${
                  isDropAfter ? "bg-card shadow-[inset_0_-3px_0_rgba(199,164,107,0.9)]" : ""
                }`}
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <GripVertical size={17} className="text-muted" />
                    <span className="font-semibold">{index + 1}</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 overflow-hidden border border-gold/30 bg-paper">
                      <Image
                        src={product.imageSrc}
                        alt={product.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                        unoptimized={product.imageIsUploaded}
                      />
                    </div>
                    <p className="font-serif text-2xl">{product.name}</p>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="space-y-1">
                    {product.prices.map((price) => (
                      <p key={price} className="text-muted">{price}</p>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((size) => (
                      <span key={size} className="border border-gold/25 bg-card/70 px-2 py-1 text-xs">
                        {size}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4"><span className="status-pill">{product.status}</span></td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      className="fine-button px-3 py-2"
                      title="Move up"
                      disabled={isPending || index === 0}
                      onClick={() => moveLocal(product.id, "up")}
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      className="fine-button px-3 py-2"
                      title="Move down"
                      disabled={isPending || index === items.length - 1}
                      onClick={() => moveLocal(product.id, "down")}
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      className="fine-button px-3 py-2"
                      title="Move to top"
                      disabled={isPending || index === 0}
                      onClick={() => moveTop(product.id)}
                    >
                      <ChevronsUp size={15} />
                    </button>
                    <form
                      action={(formData) => {
                        const rank = Number(formData.get("rank"));
                        if (Number.isFinite(rank)) {
                          const nextItems = items.filter((item) => item.id !== product.id);
                          const targetIndex = Math.min(nextItems.length, Math.max(0, Math.floor(rank) - 1));
                          nextItems.splice(targetIndex, 0, product);
                          setItems(nextItems);
                        }
                        startTransition(async () => {
                          await setProductRankAction(product.id, formData);
                          router.refresh();
                        });
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        className="field-input w-20 px-3 py-2"
                        name="rank"
                        type="number"
                        min="1"
                        max={items.length}
                        defaultValue={index + 1}
                        aria-label={`Rank for ${product.name}`}
                      />
                      <button type="submit" className="fine-button px-3 py-2" disabled={isPending}>
                        Apply
                      </button>
                    </form>
                    <Link href={`/admin/products/${product.id}/edit`} className="fine-button px-3 py-2" title="Edit product">
                      <Edit size={15} />
                    </Link>
                    <button
                      type="button"
                      className="fine-button px-3 py-2"
                      title="Delete product"
                      disabled={isPending}
                      onClick={() => deleteProduct(product.id, product.name)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
            {!items.length ? (
              <tr>
                <td className="px-5 py-10 text-center text-muted" colSpan={6}>No products yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
