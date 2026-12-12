import { Resend } from "resend";

const TEST_SENDER = "onboarding@resend.dev";
let resendClient;
let resendClientKey;

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error("Resend API key is not configured.");
  if (resendClientKey !== apiKey) {
    resendClient = new Resend(apiKey);
    resendClientKey = apiKey;
  }
  return resendClient;
};

export const getBroadcastConfiguration = (env = process.env) => {
  const fromEmail = env.RESEND_FROM_EMAIL?.trim() || "";
  const apiKeyConfigured = Boolean(env.RESEND_API_KEY?.trim());
  const senderConfigured =
    Boolean(fromEmail) && fromEmail.toLowerCase() !== TEST_SENDER;

  return { apiKeyConfigured, senderConfigured };
};

export const sendBroadcastEmail = async ({ subject, html, text, audienceId }) => {
  try {
    const { apiKeyConfigured, senderConfigured } = getBroadcastConfiguration();
    if (!apiKeyConfigured || !senderConfigured) {
      return {
        success: false,
        error: new Error("Broadcast email configuration is incomplete."),
      };
    }

    const { data, error } = await getResendClient().broadcasts.create({
      audienceId,
      subject,
      html,
      text,
      from: process.env.RESEND_FROM_EMAIL,
      send: true,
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
    const { data, error } = await getResendClient().emails.send({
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
    if (!process.env.RESEND_API_KEY?.trim()) {
      return {
        success: false,
        error: new Error("Resend API key is not configured."),
      };
    }

    const resend = getResendClient();
    const { data: audiences, error: listError } = await resend.audiences.list();

    if (listError) {
      console.error("Resend audience list error:", listError);
      return { success: false, error: listError };
    }

    const existing = audiences?.data?.find((a) => a.name === name);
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
    const { data, error } = await getResendClient().contacts.create({
      email,
      audienceId,
    });

    if (error) {
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    return { success: false, error };
  }
};
