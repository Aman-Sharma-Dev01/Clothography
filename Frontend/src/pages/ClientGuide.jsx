import { Link } from "react-router-dom";

const guides = {
  delivery: {
    title: "Shipping & returns",
    sections: [
      ["Delivery options", "Choose Standard or Express at checkout. The delivery step shows the fee and estimated arrival for each option before you pay."],
      ["Track a purchase", "Open My Orders, choose your purchase and view its tracking ID and latest fulfilment status."],
      ["Request a return or exchange", "Send the concierge your tracking ID, the item, its size and the reason for your request. The team can confirm the available options for that order."],
    ],
    action: "Ask about an order", subject: "Shipping or return inquiry",
  },
  privacy: {
    title: "Privacy & account data",
    sections: [
      ["Your account", "Your profile contains your name, sign-in email and any phone number, address or photo you add. You can edit your profile from Personal Account."],
      ["Shopping and checkout", "The store saves your signed-in bag and wishlist. Your browser keeps your sign-in token and shopping selections. Order records include your selected items, contact and delivery details, and payment status. Online payments use Razorpay."],
      ["Client services", "Contact inquiries and newsletter subscriptions are available to store administrators. For an account-data question or a subscription change, send the concierge the email address associated with your request."],
    ],
    action: "Contact client services", subject: "Account data inquiry",
  },
  ordering: {
    title: "Ordering information",
    sections: [
      ["Choose a variant", "Select a color and size on the product page. The available quantity depends on that selection. You can review and change it in your bag."],
      ["Review the total", "Checkout displays the merchandise subtotal, any accepted coupon discount, the shipping fee and the final amount in rupees."],
      ["Order confirmation", "After a successful cash-on-delivery order or verified online payment, your purchase appears in My Orders. Open the order for its items and status."],
    ],
    action: "Ask about checkout", subject: "Checkout inquiry",
  },
};

export default function ClientGuide({ guide }) {
  const { title, sections, action, subject } = guides[guide];
  return <main className="client-guide">
    <header><span className="contact-eyebrow">CLIENT SERVICES</span><h1>{title}</h1></header>
    {sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    <nav aria-label="Client service links">
      <Link to={`/contact?subject=${encodeURIComponent(subject)}`}>{action}</Link>
      <Link to={guide === "privacy" ? "/profile" : "/orders"}>{guide === "privacy" ? "Personal account" : "My orders"}</Link>
    </nav>
  </main>;
}
