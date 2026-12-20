// mailer: for now it prints to the terminal, real email comes later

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
