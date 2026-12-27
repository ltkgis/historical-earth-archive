export function articlePhotoKey(url: string) {
  try {
    const decoded = decodeURIComponent(url);
    return decoded.match(/\/images\/([a-z0-9-]+)_/i)?.[1] ?? decoded;
  } catch {
    return url;
  }
}
