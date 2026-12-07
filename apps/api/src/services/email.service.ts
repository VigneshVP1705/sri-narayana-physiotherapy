
import nodemailer from "nodemailer";

const gmailUser = process.env.GMAIL_USER;
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

const transporter =
  gmailUser && gmailAppPassword
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailAppPassword,
        },
      })
    : null;

interface AppointmentConfirmationEmail {
  patientName: string;
  patientEmail: string;
  appointmentDate: string;
  appointmentTime: string;
  reason?: string | null;
  therapistName?: string | null;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

 async function sendAppointmentConfirmationEmail(
  appointment: AppointmentConfirmationEmail,
): Promise<void> {
  if (!transporter || !gmailUser) {
    throw new Error("Gmail email service is not configured.");
  }

  const formattedDate = new Date(
    `${appointment.appointmentDate}T00:00:00`,
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const [hours, minutes] = appointment.appointmentTime.split(":").map(Number);

  const formattedTime = new Date(
    2000, 0, 1, hours, minutes,
  ).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  await transporter.sendMail({
    from: `"Sri Narayana Physiotherapy Clinic" <${gmailUser}>`,
    to: appointment.patientEmail,
    subject: "Your physiotherapy appointment is confirmed",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#262626;line-height:1.6">
        <div style="background:#E30613;padding:24px;color:white">
          <h2>Sri Narayana Physiotherapy Clinic</h2>
        </div>
        <div style="padding:28px;border:1px solid #eee">
          <h2>Hello ${escapeHtml(appointment.patientName)},</h2>
          <p>Your appointment has been confirmed. We look forward to seeing you.</p>
          <div style="background:#f8f7f5;padding:20px;border-radius:10px">
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Time:</strong> ${formattedTime}</p>
            <p><strong>Treatment:</strong> ${escapeHtml(appointment.reason || "Physiotherapy consultation")}</p>
            ${
              appointment.therapistName
                ? `<p><strong>Therapist:</strong> ${escapeHtml(appointment.therapistName)}</p>`
                : ""
            }
          </div>
          <p><strong>Location:</strong> Sothupakkam, Tamil Nadu</p>
          <p>Please arrive 5–10 minutes before your appointment.</p>
          <p>For changes or queries, contact us at <strong>8072 554 569</strong>.</p>
          <p>Thank you for choosing our clinic.</p>
        </div>
      </div>
    `,
  });
}

export default sendAppointmentConfirmationEmail;

interface NewAppointmentNotificationEmail {
  patientName: string;
  patientEmail: string;
  appointmentDate: string;
  appointmentTime: string;
  reason?: string | null;
  therapistName?: string | null;
}

export async function sendNewAppointmentNotificationEmail(
  appointment: NewAppointmentNotificationEmail,
): Promise<void> {
  const clinicEmail = process.env.CLINIC_NOTIFICATION_EMAIL;

  if (!transporter || !gmailUser || !clinicEmail) {
    throw new Error("Clinic notification email is not configured.");
  }

  const formattedDate = new Date(
    `${appointment.appointmentDate}T00:00:00`,
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const [hours, minutes] = appointment.appointmentTime
    .split(":")
    .map(Number);

  const formattedTime = new Date(
    2000, 0, 1, hours, minutes,
  ).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const adminLoginUrl =
    "https://sri-narayana-physiotherapy-theta.vercel.app/admin/login";

  await transporter.sendMail({
    from: `"Sri Narayana Physiotherapy Clinic" <${gmailUser}>`,
    to: clinicEmail,
    subject: "New Appointment Request - Sri Narayana Physiotherapy Clinic",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#262626;line-height:1.6">
        <div style="background:#E30613;padding:24px;color:white">
          <h2>New Appointment Request</h2>
          <p>Sri Narayana Physiotherapy Clinic</p>
        </div>

        <div style="padding:28px;border:1px solid #eee">
          <p>A new appointment request has been received.</p>

          <div style="background:#f8f7f5;padding:20px;border-radius:10px">
            <p><strong>Patient:</strong> ${escapeHtml(appointment.patientName)}</p>
            <p><strong>Email:</strong> ${escapeHtml(appointment.patientEmail)}</p>
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Time:</strong> ${formattedTime}</p>
            <p><strong>Treatment:</strong> ${escapeHtml(appointment.reason || "Physiotherapy consultation")}</p>
            <p><strong>Therapist:</strong> ${escapeHtml(appointment.therapistName || "Not selected")}</p>
            <p><strong>Status:</strong> Pending</p>
          </div>

          <p>Please log in to the admin dashboard to review this request.</p>

          <p>
            <a href="${adminLoginUrl}"
              style="display:inline-block;background:#E30613;color:white;padding:12px 22px;text-decoration:none;border-radius:6px">
              Open Admin Login
            </a>
          </p>

          <p>Clinic contact: <strong>8072 554 569</strong></p>
        </div>
      </div>
    `,
  });
}
