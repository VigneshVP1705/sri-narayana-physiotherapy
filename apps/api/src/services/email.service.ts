
const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const BREVO_API_KEY = process.env.BREVO_API_KEY;
const BREVO_SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL;

const CLINIC_NAME = "Sri Narayana Physiotherapy Clinic";

interface EmailRecipient {
  email: string;
}

interface AppointmentEmail {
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

function formatAppointmentDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatAppointmentTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    },
  );
}

async function sendEmail(
  to: EmailRecipient,
  subject: string,
  htmlContent: string,
): Promise<void> {
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    throw new Error("Brevo email service is not configured.");
  }

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: CLINIC_NAME,
        email: BREVO_SENDER_EMAIL,
      },
      to: [{ email: to.email }],
      subject,
      htmlContent,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();

    console.error("Brevo API error:", response.status, errorBody);

    throw new Error(
      `Brevo email delivery failed with status ${response.status}`,
    );
  }
}

async function sendAppointmentConfirmationEmail(
  appointment: AppointmentEmail,
): Promise<void> {
  const formattedDate = formatAppointmentDate(
    appointment.appointmentDate,
  );

  const formattedTime = formatAppointmentTime(
    appointment.appointmentTime,
  );

  await sendEmail(
    { email: appointment.patientEmail },
    "Your physiotherapy appointment is confirmed",
    `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#262626;line-height:1.6">
        <div style="background:#E30613;padding:24px;color:white">
          <h2>${CLINIC_NAME}</h2>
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
  );
}

export default sendAppointmentConfirmationEmail;

export async function sendNewAppointmentNotificationEmail(
  appointment: AppointmentEmail,
): Promise<void> {
  const clinicEmail = process.env.CLINIC_NOTIFICATION_EMAIL;

  if (!clinicEmail) {
    throw new Error("Clinic notification email is not configured.");
  }

  const formattedDate = formatAppointmentDate(
    appointment.appointmentDate,
  );

  const formattedTime = formatAppointmentTime(
    appointment.appointmentTime,
  );

  const adminLoginUrl =
    "https://sri-narayana-physiotherapy-theta.vercel.app/admin/login";

  await sendEmail(
    { email: clinicEmail },
    "New Appointment Request - Sri Narayana Physiotherapy Clinic",
    `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#262626;line-height:1.6">
        <div style="background:#E30613;padding:24px;color:white">
          <h2>New Appointment Request</h2>
          <p>${CLINIC_NAME}</p>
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
  );
}
