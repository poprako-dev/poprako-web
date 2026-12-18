import type { JSX } from "react";
import { File, X } from "lucide-react";
import { FileListFrame } from "./FileListFrame";
import { Button } from "@/shared/component/Button";
import { formatSize } from "@/route/_authenticated/_shell/utilities/business/archive";
type Props = {
  files: File[];
  isBusy: boolean;
  onChange: (files: File[]) => void;
};

export function ArchiveFileList({ files, isBusy, onChange }: Props): JSX.Element {
  return (
    <FileListFrame
      files={files}
      isBusy={isBusy}
      onClear={() => {
        onChange([]);
      }}
    >
      {(start, end) => (
        <ul className="divide-y divide-border">
          {files.slice(start, end).map((file) => (
            <li key={file.name} className="flex h-[32px] items-center gap-3 text-sm">
              <File size={16} className="shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate" title={file.name}>
                {file.name}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatSize(file.size)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={isBusy}
                aria-label={`移除 ${file.name}`}
                onClick={() => {
                  onChange(files.filter((item) => item !== file));
                }}
              >
                <X size={14} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </FileListFrame>
  );
}
