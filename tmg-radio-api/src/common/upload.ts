import { diskStorage } from 'multer';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/** Upload em disco (nunca em memória) com nome gerado — sem path traversal. */
export function audioUploadOptions(maxSizeMb: number, destination?: string) {
  const dest = destination || path.join(os.tmpdir(), 'tmg-uploads');
  fs.mkdirSync(dest, { recursive: true });
  return {
    storage: diskStorage({
      destination: dest,
      filename: (_req: any, _file: any, cb: any) => cb(null, `upload_${Date.now()}_${crypto.randomUUID()}`),
    }),
    limits: { fileSize: maxSizeMb * 1024 * 1024, files: 1 },
  };
}

export async function removeQuietly(filePath?: string | null): Promise<void> {
  if (!filePath) return;
  await fs.promises.unlink(filePath).catch(() => undefined);
}
