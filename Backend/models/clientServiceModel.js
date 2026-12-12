import mongoose from "mongoose";

const email = { type: String, required: true, lowercase: true, trim: true, maxlength: 254 };
const inquirySchema = new mongoose.Schema({
  email,
  name: { type: String, required: true, maxlength: 100 },
  subject: { type: String, required: true, maxlength: 160 },
  message: { type: String, required: true, maxlength: 4000 },
}, { timestamps: true });
const subscriberSchema = new mongoose.Schema({
  email: { ...email, unique: true },
}, { timestamps: true });

export const Inquiry = mongoose.model("Inquiry", inquirySchema);
export const Subscriber = mongoose.model("Subscriber", subscriberSchema);
