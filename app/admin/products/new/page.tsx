import { ProductForm } from "@/components/ProductForm";

export default function NewProductPage() {
  return (
    <div>
      <div className="mb-6">
        <p className="section-kicker">new set</p>
        <h2 className="font-serif text-5xl font-semibold">Create Product</h2>
      </div>
      <ProductForm />
    </div>
  );
}
