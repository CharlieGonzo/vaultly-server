const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  family: 4,       // force IPv4 — avoids ENETUNREACH on IPv6
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendPasswordReset(toEmail, resetToken) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetLink = `${clientUrl}/reset-password?token=${resetToken}`;

  await transporter.sendMail({
    from: `"Vaultly" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'Reset your Vaultly password',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:2rem;background:#012e28;color:#F9ECE5;border-radius:8px;">
        <h2 style="margin-bottom:0.5rem;">🏦 Vaultly</h2>
        <p style="color:#FFD6D1;margin-bottom:1.5rem;">Password Reset Request</p>
        <p>Someone requested a password reset for your account. Click the button below to set a new password. This link expires in <strong>1 hour</strong>.</p>
        <a href="${resetLink}" style="display:inline-block;margin:1.5rem 0;padding:0.75rem 1.5rem;background:#9C2113;color:#fff;text-decoration:none;border-radius:6px;font-weight:700;">
          Reset Password
        </a>
        <p style="font-size:0.8rem;color:#FFD6D1;">If you didn't request this, you can safely ignore this email.</p>
        <p style="font-size:0.75rem;color:#FFD6D1;margin-top:1rem;word-break:break-all;">Or copy this link: ${resetLink}</p>
      </div>
    `,
  });
}

module.exports = { sendPasswordReset };
