import { getUserByEmail, issueToken, json, sanitizeUser, verifyPassword } from "../_lib/auth.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    json(response, 405, { message: "Method not allowed." });
    return;
  }

  const email = request.body?.email?.trim().toLowerCase();
  const password = request.body?.password?.trim();

  if (!email || !password) {
    json(response, 400, { message: "Email and password are required." });
    return;
  }

  const user = await getUserByEmail(email);

  if (!user || !verifyPassword(password, user.password_hash)) {
    json(response, 401, { message: "Invalid email or password." });
    return;
  }

  json(response, 200, {
    token: issueToken(user),
    user: await sanitizeUser(user),
  });
}
