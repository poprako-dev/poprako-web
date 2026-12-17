import type { JSX } from "react";
import { FileOutput } from "./FileOutput";
import { formatSize } from "@/route/_authenticated/_shell/utilities/business/archive";
import type { useArchiveTool } from "@/route/_authenticated/_shell/utilities/business/use-archive-tool";
import { ArchiveOutputSettings } from "@/route/_authenticated/_shell/utilities/business/ArchiveOutputSettings";
type Props = { tool: ReturnType<typeof useArchiveTool>; isCompress: boolean };

export function ArchiveOutput({ tool, isCompress }: Props): JSX.Element {
  return (
    <FileOutput
      outputName={tool.outputName}
      isBusy={tool.phase === "busy"}
      result={tool.result}
      startLabel={tool.phase === "error" ? "重试" : "开始处理"}
      downloadLabel="下载文件"
      start={tool.start}
      cancel={tool.cancel}
      progress={`已处理 ${String(tool.progress.completedFiles)} 项 · ${formatSize(tool.progress.processedBytes)}`}
      status={
        tool.phase === "done" ? "已完成" : tool.phase === "cancelled" ? "已取消，可重新开始" : null
      }
      settings={(close) => (
        <ArchiveOutputSettings tool={tool} isCompress={isCompress} onClose={close} />
      )}
    />
  );
}
