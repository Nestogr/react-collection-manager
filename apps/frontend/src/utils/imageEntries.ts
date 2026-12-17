export type ImageEntry =
  | { key: string; kind: "remote"; path: string }
  | { key: string; kind: "file"; file: File; previewUrl: string };

let nextKey = 0;

export function remoteImage(path: string): ImageEntry {
  return { key: `image-${nextKey++}`, kind: "remote", path };
}

export function fileImage(file: File): ImageEntry {
  return {
    key: `image-${nextKey++}`,
    kind: "file",
    file,
    previewUrl: URL.createObjectURL(file),
  };
}
