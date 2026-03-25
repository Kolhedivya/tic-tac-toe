import {
  createUser,
  getUserByEmail,
  hashPassword,
  issueToken,
  json,
  sanitizeUser,
} from "../_lib/auth.js";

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

  if (password.length < 4) {
    json(response, 400, { message: "Password must be at least 4 characters." });
    return;
  }

  const existingUser = await getUserByEmail(email);

  if (existingUser) {
    json(response, 409, { message: "An account with this email already exists." });
    return;
  }

  const user = await createUser({
    email,
    passwordHash: hashPassword(password),
  });

  json(response, 201, {
    token: issueToken(user),
    user: await sanitizeUser(user),
  });
}
