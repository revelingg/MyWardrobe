import { useEffect, useState } from "react";
import { fetchImageUrl, type Item } from "./api";
import { titleCase } from "./constants";

function ItemImage({ item, reloadToken }: { item: Item; reloadToken: number }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!item.has_image) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    let objectUrl: string | null = null;

    fetchImageUrl(item.id)
      .then((u) => {
        if (cancelled) URL.revokeObjectURL(u);
        else {
          objectUrl = u;
          setUrl(u);
        }
      })
      .catch(() => setUrl(null));

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item.id, item.has_image, reloadToken]);

  return url ? (
    <img src={url} alt={item.name} />
  ) : (
    <div className="placeholder">No photo</div>
  );
}

type Props = {
  item: Item;
  reloadToken: number;
  onEdit: (item: Item) => void;
  onDelete: (item: Item) => void;
};

export default function ItemCard({ item, reloadToken, onEdit, onDelete }: Props) {
  return (
    <article className="card item-card">
      <div className="item-image">
        <ItemImage item={item} reloadToken={reloadToken} />
      </div>
      <div className="item-body">
        <h3>{item.name}</h3>
        {item.brand && <p className="muted">{item.brand}</p>}
        <div className="tags">
          <span className="tag">{titleCase(item.category)}</span>
          {item.color && <span className="tag">{titleCase(item.color)}</span>}
          {item.season && <span className="tag">{titleCase(item.season)}</span>}
        </div>
        <div className="item-actions">
          <button type="button" onClick={() => onEdit(item)}>Edit</button>
          <button type="button" className="danger" onClick={() => onDelete(item)}>
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}