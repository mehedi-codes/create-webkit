const BINARY_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".bmp",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".eot",
  ".pdf",
  ".zip",
  ".gz",
  ".7z",
  ".mp3",
  ".mp4",
  ".wav",
  ".ogg",
]);

export const isBinaryPath = (filePath: string): boolean => {
  const lower = filePath.toLowerCase();
  for (const ext of BINARY_EXT) if (lower.endsWith(ext)) return true;
  return false;
};
