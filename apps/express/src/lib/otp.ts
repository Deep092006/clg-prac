// otp helpers: 6 digit code, only the hash goes to db
import crypto from "crypto";

// make a 6 digit code like "482913"
export function makeOtp() {

  return String(crypto.randomInt(100000, 1000000));
}

// hash the code before saving
export function hashOtp(code: string) {

  return crypto.createHash("sha256").update(code).digest("hex");
}
