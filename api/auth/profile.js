import { json, requireAuth, sanitizeUser, updateUserProfile } from "../_lib/auth.js";

export default async function handler(request, response) {
  if (request.method !== "PUT") {
    json(response, 405, { message: "Method not allowed." });
    return;
  }

  const user = await requireAuth(request, response);

  if (!user) {
    return;
  }

  const profileName = request.body?.profileName?.trim();
  const avatar = request.body?.avatar?.trim();

  if (!profileName || !avatar) {
    json(response, 400, { message: "Profile name and avatar are required." });
    return;
  }

  const updatedUser = await updateUserProfile({
    userId: user.id,
    profileName,
    avatar,
  });

  json(response, 200, { user: await sanitizeUser(updatedUser) });
}
