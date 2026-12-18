import type { JSX } from "react";
import { AppDialog } from "@/shared/component/AppDialog";
import { FileDropZone } from "./FileDropZone";
import { FileOutput } from "./FileOutput";
import { useBoundedCompression } from "./use-bounded-compression";
import { ImageSizeInput } from "./ImageSizeInput";
import { BoundedImageList } from "./BoundedImageList";

export function BoundedCompressionTool(): JSX.Element {
  const tool = useBoundedCompression();
  const hasFiles = tool.items.length > 0;

  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col"
      aria-labelledby="bounded-title"
      aria-busy={tool.busy}
    >
      <h3 id="bounded-title" className="mb-3 shrink-0 text-lg font-semibold">
        定界压缩
      </h3>
      <FileDropZone
        inputLabel="选择待压缩图片"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.bmp"
        isBusy={tool.busy}
        hasFiles={hasFiles}
        selectLabel="选择或拖入多张图片"
        addLabel="添加图片"
        format="JPG / PNG / WebP / BMP → WebP（ZIP）"
        limits="最多 1,000 张 · 合计 8 GiB · 按文件名自然排序，首张为封面"
        onAdd={tool.addFiles}
      />
      {hasFiles && (
        <>
          <BoundedImageList
            items={tool.items}
            body={tool.body}
            cover={tool.cover}
            busy={tool.busy}
            changeLimit={tool.changeLimit}
            removeItem={tool.removeItem}
            onClear={tool.clearFiles}
          />
          <FileOutput
            outputName="定界压缩.zip"
            isBusy={tool.busy}
            result={tool.result}
            startLabel="开始压缩"
            downloadLabel="下载 ZIP"
            disabled={!tool.isValid}
            start={tool.start}
            cancel={tool.cancel}
            progress={`已处理 ${String(tool.completed)} / ${String(tool.items.length)} 张`}
            status={
              tool.isValid ? (
                tool.status
              ) : (
                <span className="text-destructive">请检查输出设置和图片上限，至少 1 KiB。</span>
              )
            }
            settings={(close) => (
              <AppDialog title="输出设置" onClose={close}>
                <div className="space-y-4">
                  <ImageSizeInput
                    label="默认正文大小"
                    value={tool.body}
                    disabled={tool.busy}
                    onChange={(value) => {
                      tool.changeDefault("body", value);
                    }}
                  />
                  <ImageSizeInput
                    label="默认封面大小"
                    value={tool.cover}
                    disabled={tool.busy}
                    onChange={(value) => {
                      tool.changeDefault("cover", value);
                    }}
                  />

                  <p className="text-xs text-muted-foreground">
                    为满足上限，可能降低画质与分辨率。
                  </p>
                </div>
              </AppDialog>
            )}
          />
        </>
      )}
    </section>
  );
}
