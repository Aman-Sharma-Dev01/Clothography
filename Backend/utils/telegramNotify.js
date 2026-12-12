const TELEGRAM_API_BASE = "https://api.telegram.org/bot";

const getConfig = () => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return { enabled: false };
  }

  return { enabled: true, botToken, chatId };
};

export const sendTelegramNotification = async (message, options = {}) => {
  const { retries = 2, timeoutMs = 8000 } = options;
  const config = getConfig();

  if (!config.enabled) {
    console.warn("Telegram notifications disabled: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set.");
    return { success: false, reason: "not_configured" };
  }

  const url = `${TELEGRAM_API_BASE}${config.botToken}/sendMessage`;

  const payload = {
    chat_id: config.chatId,
    text: message,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };

  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new Error(`Telegram API responded ${response.status}: ${body}`);
      }

      const result = await response.json();

      if (!result.ok) {
        throw new Error(`Telegram API error: ${result.description || JSON.stringify(result)}`);
      }

      return { success: true, data: result };
    } catch (error) {
      lastError = error;
      console.error(`[Telegram] Attempt ${attempt} failed:`, error.message);

      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  console.error("[Telegram] All attempts failed:", lastError.message);
  return { success: false, error: lastError.message };
};

export const notifyNewUserSignup = ({ name, email, method = "Regular" }) =>
  sendTelegramNotification(
    `<b>🆕 New User Signed Up</b>\n` +
    `<b>Method:</b> ${method}\n` +
    `<b>Name:</b> ${name}\n` +
    `<b>Email:</b> ${email}`
  );

export const notifyNewAdminSignup = ({ name, email }) =>
  sendTelegramNotification(
    `<b>🔐 New Admin Signup Detected</b>\n` +
    `<b>Name:</b> ${name}\n` +
    `<b>Email:</b> ${email}`
  );

export const notifyNewOrder = ({ order, items }) => {
  const itemsList = items
    .map(
      (item) =>
        `• ${item.name} (${item.color || "N/A"}) (${item.size || "N/A"}) x${item.quantity}`
    )
    .join("\n");

  return sendTelegramNotification(
    `<b>🛒 New Order Placed</b>\n` +
    `<b>Order ID:</b> ${order._id}\n` +
    `<b>Tracking ID:</b> ${order.trackingId}\n` +
    `<b>Amount:</b> ₹${order.amount}\n` +
    `<b>Payment:</b> ${order.paymentMethod} (${order.payment})\n\n` +
    `<b>Customer:</b>\n` +
    `${order.customer.name}\n${order.customer.email}\n${order.customer.phone || "N/A"}\n\n` +
    `<b>Shipping:</b>\n${order.shippingMethod}\n${order.deliveryAddress}\n\n` +
    `<b>Items:</b>\n${itemsList}`
  );
};
