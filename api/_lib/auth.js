import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { ensureSchema, query } from "./db.js";

const SECRET = process.env.JWT_SECRET || "demo-secret-key";

export function json(response, status, payload) {
  response.status(status).json(payload);
}

export function issueToken(user) {
  return jwt.sign({ userId: user.id, email: user.email }, SECRET, { expiresIn: "7d" });
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedValue) {
  const [salt, storedHash] = storedValue.split(":");
  const computedHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(storedHash, "hex"), Buffer.from(computedHash, "hex"));
}

export async function getUserByEmail(email) {
  await ensureSchema();
  const result = await query("SELECT * FROM users WHERE email = $1 LIMIT 1", [email]);
  return result.rows[0] || null;
}

export async function getUserById(id) {
  await ensureSchema();
  const result = await query("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
  return result.rows[0] || null;
}

export async function createUser({ email, passwordHash }) {
  await ensureSchema();
  const id = crypto.randomUUID();

  const result = await query(
    `
      INSERT INTO users (id, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [id, email, passwordHash],
  );

  return result.rows[0];
}

export async function updateUserProfile({ userId, profileName, avatar }) {
  await ensureSchema();
  const result = await query(
    `
      UPDATE users
      SET profile_name = $2, avatar = $3
      WHERE id = $1
      RETURNING *
    `,
    [userId, profileName, avatar],
  );

  return result.rows[0] || null;
}

export async function recordMatch({ userId, result }) {
  await ensureSchema();

  await query(
    `
      INSERT INTO matches (id, user_id, result)
      VALUES ($1, $2, $3)
    `,
    [crypto.randomUUID(), userId, result],
  );
}

export async function getHistoryForUser(userId) {
  await ensureSchema();

  const [summaryResult, matchesResult] = await Promise.all([
    query(
      `
        SELECT
          COUNT(*) FILTER (WHERE result = 'win')::int AS wins,
          COUNT(*) FILTER (WHERE result = 'loss')::int AS losses,
          COUNT(*) FILTER (WHERE result = 'draw')::int AS draws
        FROM matches
        WHERE user_id = $1
      `,
      [userId],
    ),
    query(
      `
        SELECT result, played_at
        FROM matches
        WHERE user_id = $1
        ORDER BY played_at DESC
        LIMIT 8
      `,
      [userId],
    ),
  ]);

  const summary = summaryResult.rows[0] || { wins: 0, losses: 0, draws: 0 };

  return {
    wins: summary.wins || 0,
    losses: summary.losses || 0,
    draws: summary.draws || 0,
    matches: matchesResult.rows.map((match) => ({
      result: match.result,
      playedAt: match.played_at,
    })),
  };
}

export async function sanitizeUser(user) {
  const history = await getHistoryForUser(user.id);

  return {
    id: user.id,
    email: user.email,
    profileName: user.profile_name || "",
    avatar: user.avatar || "",
    profileComplete: Boolean(user.profile_name && user.avatar),
    history,
  };
}

export async function requireAuth(request, response) {
  const authHeader = request.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    json(response, 401, { message: "Missing authorization token." });
    return null;
  }

  try {
    const payload = jwt.verify(authHeader.split(" ")[1], SECRET);
    const user = await getUserById(payload.userId);

    if (!user) {
      json(response, 401, { message: "User not found." });
      return null;
    }

    return user;
  } catch {
    json(response, 401, { message: "Invalid or expired token." });
    return null;
  }
}
