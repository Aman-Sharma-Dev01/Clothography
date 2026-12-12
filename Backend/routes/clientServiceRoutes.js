import express from "express";
import validator from "validator";
import { Inquiry, Subscriber } from "../models/clientServiceModel.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import wrapAsync from "../middlewares/wrapAsync.js";

const router = express.Router();
const clean = (value) => typeof value === "string" ? value.trim() : "";

router.post("/inquiries", wrapAsync(async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const name = clean(req.body.name);
  const subject = clean(req.body.subject);
  const message = clean(req.body.message);
  if (!validator.isEmail(email) || !name || name.length > 100 || !subject || subject.length > 160 || !message || message.length > 4000) {
    return res.status(400).json({ success: false, message: "Enter a valid name, email, subject and message." });
  }
  await Inquiry.create({ name, email, subject, message });
  res.status(201).json({ success: true });
}));

router.post("/subscribers", wrapAsync(async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  if (!validator.isEmail(email)) return res.status(400).json({ success: false, message: "Enter a valid email address." });
  try {
    await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  res.json({ success: true });
}));

router.get("/:list", wrapAsync(authorizeAdmin), wrapAsync(async (req, res) => {
  const model = req.params.list === "inquiries" ? Inquiry : req.params.list === "subscribers" ? Subscriber : null;
  if (!model) return res.sendStatus(404);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = 25;
  const rows = await model.find({}).sort({ _id: -1 }).skip((page - 1) * limit).limit(limit + 1).lean();
  res.json({ success: true, rows: rows.slice(0, limit), hasNext: rows.length > limit });
}));

export default router;
