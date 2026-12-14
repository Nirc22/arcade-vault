"use server";

import { Resend } from "resend";
import {
  validateContact,
  type ContactState,
  type ContactValues,
} from "@/lib/contact";

function readField(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

export async function sendContactMessage(
  prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Lo escrito, sin recortar, para devolverlo al formulario si algo falla.
  const values: ContactValues = {
    name: readField(formData, "name"),
    email: readField(formData, "email"),
    message: readField(formData, "message"),
  };

  const name = values.name.trim();
  const email = values.email.trim();
  // El navegador envía los saltos de línea como CRLF y contarían doble.
  const message = values.message.replace(/\r\n/g, "\n").trim();

  // Honeypot: a un bot se le responde como si todo hubiera ido bien.
  if (readField(formData, "website")) return { status: "sent", name };

  const code = validateContact({ name, email, message });
  if (code) return { status: "error", code, values };

  const failed: ContactState = {
    status: "error",
    code: "send_failed",
    values,
  };

  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
    console.error(
      "[contacto] Faltan RESEND_API_KEY, CONTACT_TO_EMAIL o CONTACT_FROM_EMAIL.",
    );
    return failed;
  }

  const subjectName = name.replace(/[\r\n]+/g, " ");

  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${subjectName}`,
      text: `Nombre: ${subjectName}\nCorreo: ${email}\n\n${message}`,
    });

    if (error) {
      console.error("[contacto] Resend rechazó el envío:", error);
      return failed;
    }
  } catch (error) {
    console.error("[contacto] No se pudo enviar el correo:", error);
    return failed;
  }

  return { status: "sent", name };
}
