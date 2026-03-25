import { json, requireAuth, sanitizeUser } from "../_lib/auth.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    json(response, 405, { message: "Method not allowed." });
    return;
  }

  const user = await requireAuth(request, response);

  if (!user) {
    return;
  }

  json(response, 200, { user: await sanitizeUser(user) });
}
