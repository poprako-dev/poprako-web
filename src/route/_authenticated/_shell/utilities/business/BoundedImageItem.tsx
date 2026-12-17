import { type JSX, memo } from "react";
import { File, RotateCcw, X } from "lucide-react";
import { Button } from "@/shared/component/Button";
import { formatSize } from "@/route/_authenticated/_shell/utilities/business/archive";
import type { BoundedImage } from "@/route/_authenticated/_shell/utilities/business/bounded-images";
import type { BoundedItemActions } from "./bounded-compression-actions";
import { ImageSizeInput } from "@/route/_authenticated/_shell/utilities/business/ImageSizeInput";

type Props = BoundedItemActions & {
  item: BoundedImage;
  isCover: boolean;
  value: string;
  busy: boolean;
};

function BoundedImageItemView({
  item,
  isCover,
  value,
  busy,
  changeLimit,
  removeItem,
}: Props): JSX.Element {
  return (
    <li className="flex h-[32px] items-center gap-2 text-sm sm:gap-3">
      <File size={16} className="hidden shrink-0 text-muted-foreground sm:block" />
      <span className="min-w-0 flex-1 truncate" title={item.file.name}>
        {item.file.name}
      </span>
      {isCover && <span className="shrink-0 text-xs text-text-green">封面</span>}
      <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
        {formatSize(item.file.size)}
      </span>
      <ImageSizeInput
        compact
        label={`${item.file.name} 压缩上限`}
        value={value}
        disabled={busy}
        onChange={(value) => {
          changeLimit(item.id, value);
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={`恢复 ${item.file.name} 默认上限`}
        disabled={busy || item.limitKiB === null}
        onClick={() => {
          changeLimit(item.id, null);
        }}
      >
        <RotateCcw size={14} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={`移除 ${item.file.name}`}
        disabled={busy}
        onClick={() => {
          removeItem(item.id);
        }}
      >
        <X size={14} />
      </Button>
    </li>
  );
}

export const BoundedImageItem = memo(BoundedImageItemView);
