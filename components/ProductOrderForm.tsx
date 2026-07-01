"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ShoppingBag } from "lucide-react";
import { addToCartAction } from "@/lib/actions/cart";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

type ProductOrderFormProps = {
  productId: string;
  sizes: string[];
  sizeStocks: Record<string, number>;
  cartQuantities: Record<string, number>;
  isLoggedIn: boolean;
};

const initialState = { error: "", success: "" };

export function ProductOrderForm({
  productId,
  sizes,
  sizeStocks,
  cartQuantities,
  isLoggedIn
}: ProductOrderFormProps) {
  const [state, formAction] = useActionState(addToCartAction.bind(null, productId), initialState);
  const [selectedSize, setSelectedSize] = useState("");
  const [customSizeNote, setCustomSizeNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const showCustom = selectedSize === "Custom";

  const selectedStock = selectedSize ? Math.max(0, sizeStocks[selectedSize] || 0) : 0;
  const selectedInCart = selectedSize ? Math.max(0, cartQuantities[selectedSize] || 0) : 0;
  const selectedRemaining = Math.max(0, selectedStock - selectedInCart);

  const quantityOptions = useMemo(() => {
    const max = Math.max(1, selectedRemaining || 1);
    return Array.from({ length: Math.min(max, 10) }, (_, index) => index + 1);
  }, [selectedRemaining]);

  useEffect(() => {
    setQuantity(1);
  }, [selectedSize]);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="selectedSize" value={selectedSize} />
      <div>
        <p className="field-label">Choose Size</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {sizes.map((size) => {
            const stock = Math.max(0, sizeStocks[size] || 0);
            const inCart = Math.max(0, cartQuantities[size] || 0);
            const remaining = Math.max(0, stock - inCart);
            const isSoldOut = stock <= 0;
            const cannotAddMore = remaining <= 0;

            return (
              <button
                key={size}
                type="button"
                disabled={isSoldOut || cannotAddMore}
                onClick={() => setSelectedSize(size)}
                className={clsx(
                  "relative min-h-16 border px-4 py-3 text-sm font-semibold uppercase tracking-[0.14em] transition",
                  selectedSize === size
                    ? "border-charcoal bg-charcoal text-card"
                    : "border-gold/45 bg-card/80 text-ink hover:border-charcoal",
                  (isSoldOut || cannotAddMore) && "cursor-not-allowed border-neutral-300 bg-neutral-100 text-neutral-400 hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-400"
                )}
              >
                <span>{size}</span>
                {isSoldOut ? (
                  <span className="absolute right-1.5 top-1.5 text-[10px] font-medium tracking-normal text-neutral-400">
                    sold out
                  </span>
                ) : null}
                {!isSoldOut && cannotAddMore ? (
                  <span className="absolute right-1.5 top-1.5 text-[10px] font-medium tracking-normal text-neutral-400">
                    in cart
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        {selectedSize ? (
          <p className="mt-3 text-xs text-muted">
            Stock: {selectedStock}. In cart: {selectedInCart}. Can add now: {selectedRemaining}.
          </p>
        ) : null}
      </div>

      {showCustom ? (
        <label className="block">
          <span className="field-label">Custom Measurements</span>
          <textarea
            className="field-input min-h-32"
            name="customSizeNote"
            value={customSizeNote}
            onChange={(event) => setCustomSizeNote(event.target.value)}
            placeholder="Thumb, Index, Middle, Ring, Pinky measurements"
          />
        </label>
      ) : null}

      <label className="block max-w-40">
        <span className="field-label">Quantity</span>
        <select
          className="field-input"
          name="quantity"
          value={quantity}
          disabled={!selectedSize || selectedRemaining <= 0}
          onChange={(event) => setQuantity(Number(event.target.value))}
        >
          {quantityOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>

      <StatusMessage error={state.error} success={state.success} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SubmitButton pendingLabel="Adding..." className="w-full sm:flex-1">
          <ShoppingBag size={16} /> Add to Cart
        </SubmitButton>
        <Link href={isLoggedIn ? "/cart" : "/login?next=/cart"} className="fine-button w-full sm:w-auto">
          View Cart
        </Link>
      </div>
    </form>
  );
}
