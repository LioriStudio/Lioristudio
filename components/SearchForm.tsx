import { Search, X } from "lucide-react";
import Link from "next/link";

type SearchFormProps = {
  action: string;
  query: string;
  placeholder: string;
  hiddenFields?: Record<string, string | undefined>;
  clearHref: string;
};

export function SearchForm({ action, query, placeholder, hiddenFields = {}, clearHref }: SearchFormProps) {
  const inputId = `${action.replace(/[^a-z0-9]+/gi, "-")}-search`;

  return (
    <form action={action} className="ornate-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      {Object.entries(hiddenFields).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null
      )}
      <label className="sr-only" htmlFor={inputId}>
        Search
      </label>
      <div className="relative flex-1">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
        <input
          id={inputId}
          className="field-input mt-0 pl-11"
          type="search"
          name="q"
          defaultValue={query}
          placeholder={placeholder}
        />
      </div>
      <button type="submit" className="dark-button sm:w-auto">
        Search
      </button>
      {query ? (
        <Link href={clearHref} className="fine-button px-4 py-3">
          <X size={15} /> Clear
        </Link>
      ) : null}
    </form>
  );
}
