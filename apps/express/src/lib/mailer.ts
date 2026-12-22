// mailer: for now it prints to the terminal, real email comes later
// demo mode = no real mailer key, so otp/invite links are shown in the ui
// SECURITY: once RESEND_API_KEY is set, dev_otp/dev_invite_link disappear
// from every api response. never expose them with a real mailer.
export function mailerConsoleOnly() {
  return !process.env.RESEND_API_KEY;
}

// send the otp code (dev: printed so we can test)
export async function sendOtpEmail(email: string, code: string) {

  console.log("");
  console.log(`[mail] OTP for ${email}: ${code}`);
  console.log("");
}

// send the invite link (dev: printed so we can test)
export async function sendInviteEmail(email: string, token: string) {

  console.log("");
  console.log(`[mail] Invite for ${email}: /accept-invite?token=${token}`);
  console.log("");
}

// send the welcome mail with temp password (dev: printed so we can test)
export async function sendWelcomeEmail(email: string, tempPassword: string) {

  console.log("");
  console.log(`[mail] Welcome ${email}, temp password: ${tempPassword}`);
  console.log("");
}
