import { json, recordMatch, requireAuth, sanitizeUser } from "../_lib/auth.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    json(response, 405, { message: "Method not allowed." });
    return;
  }

  const user = await requireAuth(request, response);

  if (!user) {
    return;
  }

  const result = request.body?.result?.trim();

  if (!["win", "loss", "draw"].includes(result)) {
    json(response, 400, { message: "Result must be win, loss, or draw." });
    return;
  }

  await recordMatch({ userId: user.id, result });
  json(response, 200, { user: await sanitizeUser(user) });
}
