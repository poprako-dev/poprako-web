import type { JSX } from "react";
import { FileDropZone } from "./FileDropZone";
import type { ArchiveMode } from "@/route/_authenticated/_shell/utilities/business/archive";
import { useArchiveTool } from "@/route/_authenticated/_shell/utilities/business/use-archive-tool";
import { ArchiveFileList } from "@/route/_authenticated/_shell/utilities/business/ArchiveFileList";
import { ArchiveOutput } from "@/route/_authenticated/_shell/utilities/business/ArchiveOutput";
type Props = { mode: ArchiveMode };

export function ArchiveTool({ mode }: Props): JSX.Element {
  const tool = useArchiveTool(mode);
  const hasFiles = tool.files.length > 0;
  const isCompress = mode === "compress";
  const isBusy = tool.phase === "busy";

  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col"
      aria-labelledby={`${mode}-title`}
      aria-busy={isBusy}
    >
      <h3 id={`${mode}-title`} className="mb-3 shrink-0 text-lg font-semibold">
        {isCompress ? "打包并压缩嵌稿" : "解压并解包嵌稿"}
      </h3>

      <FileDropZone
        inputLabel="选择嵌稿文件"
        multiple={isCompress}
        accept={isCompress ? undefined : ".tar.zst"}
        isBusy={isBusy}
        hasFiles={hasFiles}
        selectLabel="选择或拖入文件"
        addLabel={isCompress ? "添加文件" : "重新选择文件"}
        format={isCompress ? "多个文件 → TAR.ZST" : "TAR.ZST → ZIP"}
        limits={isCompress ? "最多 1,000 个文件 · 合计 8 GiB" : "解包后最多 1,000 项 · 合计 8 GiB"}
        onAdd={tool.addFiles}
      />
      {hasFiles && (
        <>
          <ArchiveFileList files={tool.files} isBusy={isBusy} onChange={tool.updateFiles} />
          <ArchiveOutput tool={tool} isCompress={isCompress} />
        </>
      )}
    </section>
  );
}
