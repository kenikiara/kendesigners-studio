import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Copy a picked/captured image into the app's private documents folder, compressed.
 * Returns the permanent file URI to store in the database.
 */
export async function saveImage(srcUri: string, folder: 'charts' | 'selfies' | 'certificates' | 'misc'): Promise<string> {
  const dir = new Directory(Paths.document, folder);
  if (!dir.exists) dir.create({ intermediates: true });

  let uri = srcUri;
  try {
    const ctx = ImageManipulator.manipulate(srcUri);
    ctx.resize({ width: 1280 });
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
    uri = out.uri;
  } catch {
    // Fall back to copying the original if compression fails.
  }
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const dest = new File(dir, name);
  new File(uri).copySync(dest);
  return dest.uri;
}

/** Copy any file (PDF certificate etc.) into the app folder without changing it. */
export function saveFile(srcUri: string, folder: 'certificates' | 'misc', ext: string): string {
  const dir = new Directory(Paths.document, folder);
  if (!dir.exists) dir.create({ intermediates: true });
  const dest = new File(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
  new File(srcUri).copySync(dest);
  return dest.uri;
}

export function deleteFile(uri: string | null | undefined): void {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // ignore
  }
}
