import { FileListFrame } from "./FileListFrame";
import { type JSX, memo } from "react";
import { BoundedImageItem } from "./BoundedImageItem";
import { imageLimit, type BoundedImage } from "./bounded-images";
import type { BoundedItemActions } from "./bounded-compression-actions";

type Props = BoundedItemActions & {
  onClear: () => void;
  items: BoundedImage[];
  body: string;
  cover: string;
  busy: boolean;
};

function BoundedImageListView({
  onClear,
  items,
  body,
  cover,
  busy,
  changeLimit,
  removeItem,
}: Props): JSX.Element {
  return (
    <FileListFrame files={items.map((item) => item.file)} isBusy={busy} onClear={onClear}>
      {(start, end) => (
        <ol className="divide-y divide-border">
          {items.slice(start, end).map((item, index) => (
            <BoundedImageItem
              key={item.id}
              item={item}
              isCover={start + index === 0}
              value={imageLimit(item, start + index, body, cover)}
              busy={busy}
              changeLimit={changeLimit}
              removeItem={removeItem}
            />
          ))}
        </ol>
      )}
    </FileListFrame>
  );
}

export const BoundedImageList = memo(BoundedImageListView);
