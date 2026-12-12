import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendBroadcastEmail = async ({ subject, html, text, audienceId }) => {
  try {
    const { data, error } = await resend.broadcasts.create({
      audience_id: audienceId,
      subject,
      html,
      text,
      from: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
    });

    if (error) {
      console.error("Resend broadcast error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Resend broadcast error:", error);
    return { success: false, error };
  }
};

export const sendSingleEmail = async ({ to, subject, html, text }) => {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
      to,
      subject,
      html,
      text,
    });

    if (error) {
      console.error("Resend single email error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Resend single email error:", error);
    return { success: false, error };
  }
};

export const getOrCreateAudience = async (name = "Clothography Customers") => {
  try {
    const { data: audiences, error: listError } = await resend.audiences.list();

    if (listError) {
      console.error("Resend audience list error:", listError);
      return { success: false, error: listError };
    }

    const existing = audiences?.find((a) => a.name === name);
    if (existing) {
      return { success: true, audienceId: existing.id };
    }

    const { data: created, error: createError } = await resend.audiences.create({
      name,
    });

    if (createError) {
      console.error("Resend audience create error:", createError);
      return { success: false, error: createError };
    }

    return { success: true, audienceId: created.id };
  } catch (error) {
    console.error("Resend audience error:", error);
    return { success: false, error };
  }
};

export const addEmailToAudience = async ({ email, audienceId }) => {
  try {
    const { data, error } = await resend.contacts.create({
      email,
      audience_id: audienceId,
    });

    if (error) {
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    return { success: false, error };
  }
};
