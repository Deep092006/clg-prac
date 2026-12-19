// jwt helpers: access token is short, refresh token is long
import jwt from "jsonwebtoken";
import crypto from "crypto";

const ACCESS_SECRET = process.env.ACCESS_SECRET || "dev-access-secret";
const REFRESH_SECRET = process.env.REFRESH_SECRET || "dev-refresh-secret";

// make a short access token (15 minutes)
export function signAccess(user: {
  id: string;
  role: string;
  collegeId: string | null;
}) {

  return jwt.sign(
    { sub: user.id, role: user.role, college_id: user.collegeId },
    ACCESS_SECRET,
    { expiresIn: "15m" },
  );
}

// check an access token, gives back the user info or null
export function verifyAccess(token: string) {

  try {
    return jwt.verify(token, ACCESS_SECRET) as {
      sub: string;
      role: string;
      college_id: string | null;
    };
  } catch {
    return null;
  }
}

// make a random refresh token (the real token goes in the cookie)
export function makeRefreshToken() {

  return crypto.randomBytes(32).toString("hex");
}

// hash a token before saving it, db never sees the real token
export function hashToken(token: string) {

  return crypto.createHash("sha256").update(token).digest("hex");
}
