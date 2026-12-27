// Neon Object Storage smoke test: upload, list, read back.
// Run: node --env-file=.env.local scripts/neon-bucket-test.mjs
import { FetchHttpHandler } from "@smithy/fetch-http-handler";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

const adapter = neon({ bucket: "uploads" });
// Muse VM egress goes through a proxy that Node fetch honors but the AWS
// SDK's default Node HTTP handler does not, so swap in the fetch handler.
if (process.env.https_proxy || process.env.HTTPS_PROXY) {
  adapter.raw.config.requestHandler = new FetchHttpHandler();
}
const files = new Files({ adapter });

const key = "hello-placepath.txt";
const content = `Hello from PlacePath! Neon bucket test at ${new Date().toISOString()}\n`;

await files.upload(key, content, { contentType: "text/plain" });
console.log(`uploaded: ${key} (${content.length} bytes)`);

const listing = await files.list();
const items = listing.items ?? listing;
console.log("bucket contents:");
for (const item of items) {
  console.log(`- ${item.key} (${item.size ?? "?"} bytes)`);
}

const file = await files.download(key);
const text = await file.text();
console.log("read back:");
console.log(text.trim());
console.log(text === content ? "MATCH: contents identical" : "MISMATCH!");
