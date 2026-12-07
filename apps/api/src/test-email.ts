import "dotenv/config";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

async function testEmail() {
  await transporter.verify();
  console.log("Gmail SMTP connection successful!");

  const result = await transporter.sendMail({
    from: process.env.GMAIL_USER,
    to: process.env.GMAIL_USER,
    subject: "Sri Narayana Clinic - Email Test",
    text: "Your clinic email notification system is working!",
  });

  console.log("Email sent:", result.messageId);
}

testEmail().catch(console.error);