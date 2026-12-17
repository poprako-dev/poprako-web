import type { ApiClient } from "@/api/client";
import type { Result } from "@/shared/utility/result";
import type { UploadHeaders } from "@/api/upload-header";

const artworkExtension = "tar.zst";

export type ArtworkAllocation = {
  artworkVersion: number;
  slot: { putUrl: string; headers: UploadHeaders } | null;
};
export function allocArtwork(
  client: ApiClient,
  chapterId: string,
  artworkHash: string,
  byteLength: number,
  signal?: AbortSignal,
): Promise<Result<ArtworkAllocation>> {
  return client.post<ArtworkAllocation>(
    `/chapters/${chapterId}/artwork/alloc`,
    { artworkHash, newByteLen: byteLength, ext: artworkExtension },
    { ...(signal ? { signal } : {}) },
  );
}
export function markArtworkUploaded(
  client: ApiClient,
  chapterId: string,
  artworkVersion: number,
  signal?: AbortSignal,
): Promise<Result<undefined>> {
  return client.post<undefined>(
    `/chapters/${chapterId}/artwork/mark-uploaded`,
    { artworkVersion },
    { ...(signal ? { signal } : {}) },
  );
}

export type ArtworkExport = {
  artworkVersion: number;
  artworkHash: string;
  ext: string;
  downloadUrl: string;
};
export async function exportArtwork(
  client: ApiClient,
  chapterId: string,
  signal?: AbortSignal,
): Promise<Result<ArtworkExport>> {
  const result = await client.get<ArtworkExport>("/chapters/" + chapterId + "/artwork/export", {
    ...(signal ? { signal } : {}),
  });
  if (!result.success) return result;
  const url = URL.parse(result.data.downloadUrl);
  if (result.data.ext !== artworkExtension || !url?.pathname.endsWith(`.${artworkExtension}`)) {
    return { success: false, failureKind: "protocol", error: "嵌稿下载格式错误" };
  }
  return result;
}
