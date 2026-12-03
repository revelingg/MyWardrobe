import { useState, type FormEvent } from "react";
import { createItem, updateItem, uploadImage, type Item } from "./api";
import { CATEGORY_SUGGESTIONS, MAX_IMAGE_BYTES, SEASONS, titleCase } from "./constants";

type Props = {
  item: Item | null; // null = create a new item
  onClose: () => void;
  onSaved: (notice?: string) => void;
};

export default function ItemForm({ item, onClose, onSaved }: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [color, setColor] = useState(item?.color ?? "");
  const [brand, setBrand] = useState(item?.brand ?? "");
  const [season, setSeason] = useState(item?.season ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (file && file.size > MAX_IMAGE_BYTES) {
      setError("Photo must be 5 MB or smaller");
      return;
    }

    setBusy(true);
    const input = {
      name: name.trim(),
      category: category.trim(),
      color: color.trim() || null,
      brand: brand.trim() || null,
      season: season || null,
    };

    try {
      const saved = item ? await updateItem(item.id, input) : await createItem(input);

      if (file) {
        try {
          await uploadImage(saved.id, file);
        } catch (err) {
          const msg = err instanceof Error ? err.message : "unknown error";
          onSaved(`Item saved, but the photo failed: ${msg}`);
          return;
        }
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form
        className="card modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2>{item ? "Edit item" : "Add item"}</h2>

        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
        </label>

        <label>
          Category
          <input
            list="category-options"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={50}
            required
          />
          <datalist id="category-options">
            {CATEGORY_SUGGESTIONS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>

        <div className="row">
          <label>
            Color
            <input value={color} onChange={(e) => setColor(e.target.value)} maxLength={50} />
          </label>
          <label>
            Brand
            <input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={80} />
          </label>
        </div>

        <label>
          Season
          <select value={season} onChange={(e) => setSeason(e.target.value)}>
            <option value="">None</option>
            {SEASONS.map((s) => (
              <option key={s} value={s}>
                {titleCase(s)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Photo {item?.has_image && <small>(choose a file to replace the current one)</small>}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="modal-actions">
          <button type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" disabled={busy}>
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}