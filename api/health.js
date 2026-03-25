import { ensureSchema } from "./_lib/db.js";

export default async function handler(_request, response) {
  if (_request.method !== "GET") {
    response.status(405).json({ message: "Method not allowed." });
    return;
  }

  await ensureSchema();
  response.status(200).json({ ok: true });
}
