// file storage: local disk for now, ImageKit can replace this later
import { promises as fs } from "fs";
import path from "path";
import { uuidv7 } from "uuidv7";

// vercel only allows writing to /tmp (ephemeral until ImageKit lands)
const uploadDir = process.env.VERCEL
  ? "/tmp/uploads"
  : path.join(process.cwd(), "uploads");

// save bytes, return the stored name
export async function saveFile(buffer: Buffer, originalName: string) {

  await fs.mkdir(uploadDir, { recursive: true });

  const ext = path.extname(originalName).toLowerCase();
  const storedName = `${uuidv7()}${ext}`;

  await fs.writeFile(path.join(uploadDir, storedName), buffer);

  return storedName;
}

// read bytes back
export async function readFile(storedName: string) {

  return fs.readFile(path.join(uploadDir, storedName));
}

// delete a stored file (missing file is fine)
export async function deleteFile(storedName: string) {

  try {
    await fs.unlink(path.join(uploadDir, storedName));
  } catch {
    // already gone
  }
}
