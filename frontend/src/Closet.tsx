import { useEffect, useState } from "react";
import { deleteItem, listItems, type Item } from "./api";
import { CATEGORY_SUGGESTIONS, SEASONS, titleCase } from "./constants";
import ItemCard from "./ItemCard";
import ItemForm from "./ItemForm";

const PAGE_SIZE = 12;

type Filters = { q: string; category: string; color: string; season: string };
const EMPTY_FILTERS: Filters = { q: "", category: "", color: "", season: "" };

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function Closet() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const debounced = useDebounced(filters, 300);
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const hasFilters = Object.values(filters).some((v) => v !== "");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    // Ask for one extra row to find out if a next page exists
    listItems({ ...debounced, limit: PAGE_SIZE + 1, offset: page * PAGE_SIZE })
      .then((rows) => {
        if (cancelled) return;
        setItems(rows.slice(0, PAGE_SIZE));
        setHasNext(rows.length > PAGE_SIZE);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load items");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, page, reloadToken]);

  // If the last item on a page was deleted, step back a page
  useEffect(() => {
    if (!loading && items.length === 0 && page > 0) setPage((p) => p - 1);
  }, [loading, items, page]);

  function updateFilter(key: keyof Filters, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(0);
  }

  async function handleDelete(item: Item) {
    if (!window.confirm(`Delete "${item.name}"? This can't be undone.`)) return;
    try {
      await deleteItem(item.id);
      setReloadToken((t) => t + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function handleSaved(message?: string) {
    setEditing(null);
    setNotice(message ?? "");
    setReloadToken((t) => t + 1);
  }

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Search by name..."
          value={filters.q}
          onChange={(e) => updateFilter("q", e.target.value)}
        />
        <input
          list="filter-categories"
          placeholder="Category"
          value={filters.category}
          onChange={(e) => updateFilter("category", e.target.value)}
        />
        <datalist id="filter-categories">
          {CATEGORY_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <input
          placeholder="Color"
          value={filters.color}
          onChange={(e) => updateFilter("color", e.target.value)}
        />
        <select value={filters.season} onChange={(e) => updateFilter("season", e.target.value)}>
          <option value="">Any season</option>
          {SEASONS.map((s) => (
            <option key={s} value={s}>
              {titleCase(s)}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setPage(0);
            }}
          >
            Clear
          </button>
        )}
        <button type="button" className="primary" onClick={() => setEditing("new")}>
          + Add item
        </button>
      </div>

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}

      {loading && items.length === 0 ? (
        <p className="muted">Loading...</p>
      ) : items.length === 0 ? (
        <p className="muted">
          {hasFilters
            ? "No items match your filters."
            : "Your closet is empty. Add your first item."}
        </p>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              reloadToken={reloadToken}
              onEdit={setEditing}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {(page > 0 || hasNext) && (
        <div className="pagination">
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span>Page {page + 1}</span>
          <button type="button" disabled={!hasNext} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}

      {editing && (
        <ItemForm
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}