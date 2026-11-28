import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { saveCustomerRequest, tryCustomerRequestEmailNow, tryCustomerConfirmationEmailNow } from "@/lib/customerRequestQueue";
import { readJsonRequest } from "@/lib/readJsonRequest";

export const runtime = "nodejs";
export const maxDuration = 10;

const services = ["PDI Inspection", "Used Car Inspection", "Roadside Assistance", "RTO Services", "Car Insurance", "Used Car Finance", "New Car Accessories", "Car Diagnostic Check", "Used Car Buying", "Used Car Selling", "Talk to Our Team"];
const allowedFields = new Set(["service", "rtoService", "insuranceType", "vehicle", "warning", "accessories", "budgetRange", "marketLocation", "make", "model", "year", "dealer", "location", "preferredDate", "preferredTime", "issue", "registration", "sellerContact", "message", "callback", "source"]);

function validText(value: unknown, max = 500): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max && !/[\u0000-\u001F\u007F]/.test(value);
}

export async function POST(request: Request) {
  const parsed = await readJsonRequest(request);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid or oversized request." }, { status: parsed.reason === "too_large" ? 413 : 400 });
  const body = parsed.value as Record<string, unknown>;
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { language, conversationId, service, answers, name, phone, email, consent } = body;
  if (language !== "en" && language !== "te") return NextResponse.json({ error: "Choose English or Telugu." }, { status: 400 });
  if (!validText(service, 80) || !services.includes(service)) return NextResponse.json({ error: "Choose a listed service." }, { status: 400 });
  if (consent !== true) return NextResponse.json({ error: "Please provide consent before submitting." }, { status: 400 });
  const normalizedPhone = typeof phone === "string" ? phone.replace(/[\s()-]/g, "") : "";
  if (!validText(name, 120) || !/^[6-9]\d{9}$/.test(normalizedPhone)) return NextResponse.json({ error: "Enter your name and valid 10-digit Indian mobile number." }, { status: 400 });
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (cleanEmail && (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))) return NextResponse.json({ error: "Enter a valid email address or leave it blank." }, { status: 400 });
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return NextResponse.json({ error: "Request details are missing." }, { status: 400 });
  const details: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers as Record<string, unknown>)) {
    if (!allowedFields.has(key) || typeof value !== "string" || value.trim().length > 500 || /[\u0000-\u001F\u007F]/.test(value)) return NextResponse.json({ error: "Check the request details and try again." }, { status: 400 });
    if (value.trim()) details[key] = value.trim();
  }
  details.service = service;
  details.source = "Chatbot";
  const required = service === "PDI Inspection" ? ["make", "model", "dealer", "location", "preferredDate", "preferredTime"]
    : service === "Used Car Inspection" ? ["make", "model", "year", "location", "preferredDate"]
    : service === "Roadside Assistance" ? ["location", "registration", "issue"]
    : service === "RTO Services" ? ["rtoService"]
    : service === "Car Insurance" ? ["insuranceType", "location"]
    : service === "Used Car Finance" ? ["vehicle", "location"]
    : service === "New Car Accessories" ? ["vehicle", "accessories"]
    : service === "Car Diagnostic Check" ? ["vehicle", "location"]
    : service === "Used Car Buying" ? ["budgetRange", "marketLocation"]
    : service === "Used Car Selling" ? ["make", "model", "year", "location"]
    : ["message"];
  if (required.some((key) => !details[key])) return NextResponse.json({ error: "Complete all required service details." }, { status: 400 });

  const id = randomUUID();
  const threadId = typeof conversationId === "string" && /^[0-9a-f-]{36}$/i.test(conversationId) ? conversationId : randomUUID();
  try {
    await saveCustomerRequest({ id, type: "chatbot", name: name.trim(), phone: normalizedPhone, email: cleanEmail, details, language, consentedAt: new Date().toISOString(), conversationId: threadId });
  } catch (error) {
    console.error("Chatbot lead could not be saved:", error);
    const databaseErrorCode = error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? error.code
      : error instanceof Error ? error.name : "unknown";
    return NextResponse.json({
      error: "We couldn't safely save your request. Please try again.",
      ...(process.env.NODE_ENV !== "production" ? { diagnostic: `Database error: ${databaseErrorCode}` } : {}),
    }, { status: 503 });
  }

  const sends = [tryCustomerRequestEmailNow(id)];
  if (cleanEmail) sends.push(tryCustomerConfirmationEmailNow(id));
  const notifications = await Promise.allSettled(sends);
  for (const result of notifications) if (result.status === "rejected") console.error("Chatbot notification remains queued for retry:", result.reason);
  return NextResponse.json({ ok: true, reference: id }, { status: 201 });
}
