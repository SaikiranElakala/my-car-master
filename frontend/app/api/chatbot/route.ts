import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { saveCustomerRequest, tryCustomerRequestEmailNow, tryCustomerConfirmationEmailNow } from "@/lib/customerRequestQueue";
import { readJsonRequest } from "@/lib/readJsonRequest";
import { newCarPdiPrices, usedCarEvaluationPrices } from "@/config/inspectionPricing";

export const runtime = "nodejs";
export const maxDuration = 10;

const services = ["PDI Inspection", "Used Car Inspection", "Roadside Assistance", "RTO Services", "Car Insurance", "Used Car Finance", "New Car Accessories", "Car Diagnostic Check", "Used Car Buying", "Used Car Selling", "Talk to Our Team"];
const allowedFields = new Set(["service", "rtoService", "insuranceType", "vehicle", "vehicleSegment", "warning", "accessories", "budgetRange", "marketLocation", "make", "model", "year", "dealer", "location", "preferredDate", "preferredTime", "issue", "registration", "area", "sellerContact", "message", "callback", "source"]);

function validEmail(email: string): boolean {
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return false;
  const topLevelDomain = email.split(".").pop() ?? "";
  return !/^comm+$/.test(topLevelDomain) && !/^(con|cmo)$/.test(topLevelDomain);
}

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
  const phoneText = typeof phone === "string" ? phone.trim() : "";
  const normalizedPhone = /^[\d\s()-]+$/.test(phoneText) ? phoneText.replace(/\D/g, "") : "";
  if (!validText(name, 120) || !/^[6-9]\d{9}$/.test(normalizedPhone)) return NextResponse.json({ error: "Enter your name and valid 10-digit Indian mobile number." }, { status: 400 });
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (cleanEmail && (cleanEmail.length > 254 || !validEmail(cleanEmail))) return NextResponse.json({ error: "Enter a valid email address or leave it blank." }, { status: 400 });
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return NextResponse.json({ error: "Request details are missing." }, { status: 400 });
  const details: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers as Record<string, unknown>)) {
    if (!allowedFields.has(key) || typeof value !== "string" || value.trim().length > 500 || /[\u0000-\u001F\u007F]/.test(value)) return NextResponse.json({ error: "Check the request details and try again." }, { status: 400 });
    if (value.trim()) details[key] = value.trim();
  }
  details.service = service;
  details.source = "Chatbot";
  if (details.make && details.model && ["Car Insurance", "Used Car Finance", "New Car Accessories", "Car Diagnostic Check"].includes(service)) {
    details.vehicle = `${details.make} ${details.model}`;
  }
  const required = service === "PDI Inspection" ? ["make", "model", "dealer", "location", "preferredDate", "preferredTime", "vehicleSegment"]
    : service === "Used Car Inspection" ? ["make", "model", "year", "location", "preferredDate", "vehicleSegment"]
    : service === "Roadside Assistance" ? ["location", "area", "registration", "issue"]
    : service === "RTO Services" ? ["rtoService"]
    : service === "Car Insurance" ? ["insuranceType", "make", "model", "location"]
    : service === "Used Car Finance" ? ["make", "model", "location"]
    : service === "New Car Accessories" ? ["make", "model", "accessories"]
    : service === "Car Diagnostic Check" ? ["make", "model", "location"]
    : service === "Used Car Buying" ? ["budgetRange", "marketLocation"]
    : service === "Used Car Selling" ? ["make", "model", "year", "location"]
    : ["message"];
  if (required.some((key) => !details[key])) return NextResponse.json({ error: "Complete all required service details." }, { status: 400 });
  if (service === "PDI Inspection" || service === "Used Car Inspection") {
    const prices = service === "PDI Inspection" ? newCarPdiPrices : usedCarEvaluationPrices;
    const selectedSegment = prices.find(({ segment }) => segment === details.vehicleSegment);
    if (details.vehicleSegment !== "Other" && !selectedSegment) {
      return NextResponse.json({ error: "Choose a valid vehicle segment." }, { status: 400 });
    } else if (details.vehicleSegment === "Hatchback cars" && selectedSegment) {
      details.vehicleSegmentPrice = `INR ${selectedSegment.price.toLocaleString("en-IN")} starting price`;
    } else {
      details.vehicleSegmentPrice = "Final price to be confirmed based on vehicle type, location, and travel distance";
    }
  }
  if (service === "Roadside Assistance" && !/^(?:[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{1,4}|\d{2}BH\d{4}[A-Z]{1,2})$/i.test(details.registration)) {
    return NextResponse.json({ error: "Enter a valid vehicle registration number (for example, TS09AB1234)." }, { status: 400 });
  }

  if (details.preferredDate) {
    const date = details.preferredDate;
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    const todayParts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const today = `${todayParts.find((part) => part.type === "year")?.value}-${todayParts.find((part) => part.type === "month")?.value}-${todayParts.find((part) => part.type === "day")?.value}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date || date < today) {
      return NextResponse.json({ error: "Choose a valid inspection date today or later." }, { status: 400 });
    }
  }
  if (details.year) {
    const year = Number(details.year);
    const currentYear = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric" }).format(new Date()));
    if (!/^\d{4}$/.test(details.year) || !Number.isInteger(year) || year < 1886 || year > currentYear) {
      return NextResponse.json({ error: "Enter a valid manufacturing year." }, { status: 400 });
    }
  }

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
