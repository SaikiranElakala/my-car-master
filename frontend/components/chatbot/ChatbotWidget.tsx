"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, ChevronDown, ChevronLeft, MessageCircle, Minus, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { customerErrorMessage, readApiResponse } from "@/lib/apiResponse";
import { client, whatsappHref } from "@/config/client";
import { locationGroups, neighborhoodsByLocation } from "@/config/locations";
import { getBrands, getModels } from "@/services/vehicleCatalog";
import { newCarPdiDescription, newCarPdiPrices, usedCarEvaluationDescription, usedCarEvaluationPrices } from "@/config/inspectionPricing";
import { PrivacyPolicyContent } from "@/components/legal/PrivacyPolicyContent";

type Language = "en" | "te";
type Field = { key: string; label: string; type?: string; optional?: boolean; options?: string[] };
type ContactFieldErrors = { name?: string; phone?: string; email?: string };
const copy = {
  en: {
    welcome: "Welcome to My Car Master! How can we help you today?", choose: "Choose a service to get started.", services: ["PDI Inspection", "Used Car Inspection", "Roadside Assistance", "RTO Services", "Car Insurance", "Used Car Finance", "New Car Accessories", "Car Diagnostic Check", "Used Car Buying", "Used Car Selling", "Talk to Our Team"],
    fields: { make: "Car brand / manufacturer (e.g. Toyota)", model: "Car model", dealer: "Dealer name or location", location: "Vehicle / current location", area: "Area / locality", marketLocation: "Preferred location / city", preferredDate: "Preferred inspection date", preferredTime: "Preferred time", year: "Manufacturing year", registration: "Vehicle registration number", issue: "Breakdown or issue description", rtoService: "Which RTO service do you need?", message: "How can our team help?", sellerContact: "Seller contact (optional)", callback: "Request a callback", insuranceType: "What do you need?", vehicle: "Vehicle (make, model and year)", accessories: "Which accessories or add-ons do you need?", warning: "Warning light or issue (optional)", budgetRange: "Budget range / expected price", vehicleSegment: "Vehicle segment" },
    name: "Your name", phone: "Mobile number", email: "Email (optional)", consent: "My Car Master may contact me about this enquiry.", summary: "Review your request", submit: "Submit Request", edit: "Edit", back: "Back", next: "Continue", send: "Send", error: "We couldn't send that. Please try again.", success: "Your request has been received. Our team will contact you shortly.", fallback: "I'm sorry, I don't have confirmed information about that. Our team can help you with this enquiry.", urgent: "For urgent roadside help, contact our team directly. Submitting this request does not guarantee immediate roadside assistance.", talk: "You can contact a person at any time.", human: "Talk to our team", done: "Request received", change: "Change language",
  },
  te: {
    welcome: "My Car Master ki swagatam! Meeku ye service kavali?", choose: "ప్రారంభించడానికి ఒక సేవను ఎంచుకోండి.", services: ["PDI Inspection", "Used Car Inspection", "Roadside Assistance", "RTO Services", "Car Insurance", "Used Car Finance", "New Car Accessories", "Car Diagnostic Check", "Used Car Buying", "Used Car Selling", "Talk to Our Team"],
    fields: { make: "కారు తయారీదారు", model: "కారు మోడల్", dealer: "డీలర్ పేరు లేదా ప్రాంతం", location: "వాహనం / ప్రస్తుత ప్రాంతం", preferredDate: "తనిఖీకి అనుకూలమైన తేదీ", preferredTime: "అనుకూలమైన సమయం", year: "తయారీ సంవత్సరం", registration: "వాహన రిజిస్ట్రేషన్ నంబర్", issue: "సమస్య వివరాలు", rtoService: "మీకు ఏ RTO సేవ కావాలి?", message: "మా బృందం మీకు ఎలా సహాయం చేయాలి?", sellerContact: "విక్రేత సంప్రదింపు (ఐచ్ఛికం)", callback: "తిరిగి కాల్ అభ్యర్థించండి" },
    name: "మీ పేరు", phone: "మొబైల్ నంబర్", email: "ఈమెయిల్ (ఐచ్ఛికం)", consent: "ఈ విచారణ గురించి My Car Master నన్ను సంప్రదించవచ్చు.", summary: "మీ అభ్యర్థనను పరిశీలించండి", submit: "అభ్యర్థన పంపండి", edit: "సవరించండి", back: "వెనుకకు", next: "కొనసాగించండి", send: "పంపండి", error: "పంపడం సాధ్యపడలేదు. మళ్లీ ప్రయత్నించండి.", success: "మీ అభ్యర్థన అందింది. మా బృందం త్వరలో మిమ్మల్ని సంప్రదిస్తుంది.", fallback: "క్షమించండి, దీని గురించి ధృవీకరించిన సమాచారం నా వద్ద లేదు. మా బృందం ఈ విచారణలో మీకు సహాయం చేయగలదు.", urgent: "అత్యవసర రోడ్సైడ్ సహాయం కోసం మా బృందాన్ని నేరుగా సంప్రదించండి. ఈ అభ్యర్థన పంపడం వల్ల తక్షణ సహాయం నిర్ధారించబడదు.", talk: "మీరు ఎప్పుడైనా మా బృందాన్ని సంప్రదించవచ్చు.", human: "మా బృందంతో మాట్లాడండి", done: "అభ్యర్థన అందింది", change: "భాష మార్చండి",
  },
} as const;

const flow: Record<string, Field[]> = {
  "PDI Inspection": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "dealer", label: "dealer" }, { key: "location", label: "location" }, { key: "preferredDate", label: "preferredDate", type: "date" }, { key: "preferredTime", label: "preferredTime", type: "time" }],
  "Used Car Inspection": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "year", label: "year", type: "number" }, { key: "location", label: "location" }, { key: "preferredDate", label: "preferredDate", type: "date" }, { key: "sellerContact", label: "sellerContact", optional: true }],
  "Roadside Assistance": [{ key: "location", label: "location" }, { key: "area", label: "area", type: "suggest" }, { key: "registration", label: "registration" }, { key: "issue", label: "issue", type: "suggest", options: ["Engine will not start", "Flat tyre", "Battery problem", "Accident or breakdown", "Other issue"] }],
  "RTO Services": [{ key: "rtoService", label: "rtoService", type: "select" }],
  "Car Insurance": [{ key: "insuranceType", label: "insuranceType", type: "select", options: ["New car", "Used car", "Renewal", "Claim assistance"] }, { key: "make", label: "make" }, { key: "model", label: "model" }, { key: "location", label: "location" }],
  "Used Car Finance": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "location", label: "location" }],
  "New Car Accessories": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "accessories", label: "accessories", type: "suggest", options: ["Dash camera", "Seat covers", "Floor mats", "Infotainment system", "Reverse camera", "Parking sensors", "Other accessory"] }],
  "Car Diagnostic Check": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "warning", label: "warning", optional: true }, { key: "location", label: "location" }],
  "Used Car Buying": [{ key: "budgetRange", label: "budgetRange", type: "suggest", options: ["Under INR 3 lakh", "INR 3-5 lakh", "INR 5-8 lakh", "INR 8-12 lakh", "INR 12-20 lakh", "Above INR 20 lakh", "Other budget"] }, { key: "marketLocation", label: "marketLocation" }],
  "Used Car Selling": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "year", label: "year", type: "number" }, { key: "location", label: "location" }],
  "Talk to Our Team": [{ key: "message", label: "message" }],
};

const cityNames = [...new Set(locationGroups.flatMap((group) => [...group.cities]))];
const locationNames = [...new Set([
  ...cityNames,
  ...Object.values(neighborhoodsByLocation).flat(),
])];

function isValidEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(normalized)) return false;
  const topLevelDomain = normalized.split(".").pop() ?? "";
  return !/^comm+$/.test(topLevelDomain) && !/^(con|cmo)$/.test(topLevelDomain);
}

function getIndianMobile(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed || !/^[\d\s()-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function newConversationId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [language, setLanguage] = useState<Language | null>(null);
  const [service, setService] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [step, setStep] = useState(-1);
  const [value, setValue] = useState("");
  const [editingRequest, setEditingRequest] = useState(false);
  const [brandCatalog, setBrandCatalog] = useState<{ id: string; name: string }[]>([]);
  const [modelNames, setModelNames] = useState<string[]>([]);
  const [showBrandSuggestions, setShowBrandSuggestions] = useState(false);
  const [showModelSuggestions, setShowModelSuggestions] = useState(false);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [contact, setContact] = useState({ name: "", phone: "", email: "" });
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [contactErrors, setContactErrors] = useState<ContactFieldErrors>({});
  const [consentError, setConsentError] = useState(false);
  const [consent, setConsent] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [conversationId, setConversationId] = useState(newConversationId);
  const t = language ? copy[language] : copy.en;
  const activeFlow = useMemo(() => flow[service] ?? [], [service]);
  const activePricing = service === "PDI Inspection"
    ? { description: newCarPdiDescription, prices: newCarPdiPrices }
    : service === "Used Car Inspection"
      ? { description: usedCarEvaluationDescription, prices: usedCarEvaluationPrices }
      : null;
  const pricingStep = Boolean(activePricing) && step === activeFlow.length;
  const contactStepIndex = activeFlow.length + (activePricing ? 1 : 0);
  const contactStep = step === contactStepIndex;
  const reviewStep = step > contactStepIndex;
  const field = activeFlow[step];
  const hasValidVehicleSegment = answers.vehicleSegment === "Other" || Boolean(activePricing?.prices.some(({ segment }) => segment === answers.vehicleSegment));
  const label = (key: string) => t.fields[key as keyof typeof t.fields] ?? copy.en.fields[key as keyof typeof copy.en.fields] ?? key;
  const matchingBrands = brandCatalog.filter((brand) => !value.trim() || brand.name.toLowerCase().includes(value.trim().toLowerCase()));
  const matchingModels = modelNames.filter((model) => !value.trim() || model.toLowerCase().includes(value.trim().toLowerCase()));
  const matchingLocations = (service === "Roadside Assistance" && field?.key === "location" ? cityNames : locationNames).filter((location) => !value.trim() || location.toLowerCase().includes(value.trim().toLowerCase()));
  const fieldOptions = field?.key === "area" ? Object.entries(neighborhoodsByLocation).find(([city]) => city.toLowerCase() === (answers.location ?? "").trim().toLowerCase())?.[1] ?? [] : field?.options ?? [];
  const matchingFieldOptions = fieldOptions.filter((option) => !value.trim() || option.toLowerCase().includes(value.trim().toLowerCase()));

  useEffect(() => {
    getBrands().then(setBrandCatalog);
  }, []);

  useEffect(() => {
    let active = true;
    setModelNames([]);
    const brand = brandCatalog.find((item) => item.name.toLowerCase() === (answers.make ?? "").trim().toLowerCase());
    if (!brand) return () => { active = false; };
    getModels(brand.id).then((models) => { if (active) setModelNames(models.map((model) => model.name)); });
    return () => { active = false; };
  }, [answers.make, brandCatalog]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      setService(""); setAnswers({}); setStep(-1); setValue(""); setEditingRequest(false);
      setContact({ name: "", phone: "", email: "" }); setContactErrors({}); setConsentError(false); setConsent(false);
      setError(""); setSuccess(false); setConversationId(newConversationId());
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [success]);

  function startService(original: string) {
    const chosen = copy.en.services.find((serviceName) => serviceName === original) ?? "Talk to Our Team";
    if (chosen === "Roadside Assistance") setAnswers({ callback: "yes" });
    setService(chosen); setStep(0); setValue(""); setEditingRequest(false); setError("");
  }

  function advance() {
    if (!field) return;
    const entered = value.trim();
    let invalid = !field.optional && !entered ? "Please enter this information." : "";
    if (!invalid && field.key === "preferredDate" && entered) {
      const parsed = new Date(`${entered}T00:00:00`);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(entered) || Number.isNaN(parsed.getTime()) || (parsed.getFullYear() !== Number(entered.slice(0, 4)) || parsed.getMonth() + 1 !== Number(entered.slice(5, 7)) || parsed.getDate() !== Number(entered.slice(8, 10)))) invalid = "Choose a valid inspection date.";
      else if (parsed < today) invalid = "Choose today or a future inspection date.";
    }
    if (!invalid && field.key === "registration" && entered && !/^(?:[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{1,4}|\d{2}BH\d{4}[A-Z]{1,2})$/i.test(entered)) invalid = "Enter a valid vehicle registration number (for example, TS09AB1234).";
    if (!invalid && field.key === "year" && entered) {
      const year = Number(entered);
      if (!/^\d{4}$/.test(entered) || !Number.isInteger(year) || year < 1886 || year > new Date().getFullYear()) invalid = `Enter a valid manufacturing year (1886-${new Date().getFullYear()}).`;
    }
    if (invalid) { setFieldError(invalid); return; }
    setAnswers((prev) => ({ ...prev, [field.key]: entered }));
    const nextStep = step + 1;
    setValue(editingRequest ? answers[activeFlow[nextStep]?.key] ?? "" : "");
    setFieldError(""); setError(""); setStep(nextStep);
  }

  function validateContactDetails() {
    const mobile = getIndianMobile(contact.phone);
    const nextErrors: ContactFieldErrors = {};
    if (!contact.name.trim()) nextErrors.name = language === "te" ? "మీ పేరును నమోదు చేయండి." : "Enter your name.";
    if (!mobile) nextErrors.phone = language === "te" ? "సరైన 10 అంకెల భారతీయ మొబైల్ నంబర్ నమోదు చేయండి." : "Invalid phone number. Enter a valid 10-digit Indian mobile number.";
    if (contact.email && !isValidEmail(contact.email)) nextErrors.email = language === "te" ? "సరైన ఈమెయిల్ నమోదు చేయండి." : "Invalid email address. Correct it or leave it blank.";
    setContactErrors(nextErrors);
    setConsentError(!consent);
    return Object.keys(nextErrors).length === 0 && consent;
  }

  function validateContactField(fieldName: keyof ContactFieldErrors) {
    const message = fieldName === "name"
      ? (!contact.name.trim() ? "Name is required." : undefined)
      : fieldName === "phone"
        ? (!getIndianMobile(contact.phone) ? "Invalid phone number. Enter a valid 10-digit Indian mobile number." : undefined)
        : (contact.email && !isValidEmail(contact.email) ? "Invalid email address. Correct it or leave it blank." : undefined);
    setContactErrors((prev) => ({ ...prev, [fieldName]: message }));
  }

  function findInvalidServiceFieldIndex() {
    return activeFlow.findIndex((item) => {
      const answer = answers[item.key]?.trim() ?? "";
      if (!item.optional && !answer) return true;
      if (item.key === "preferredDate" && answer) {
        const date = new Date(`${answer}T00:00:00`); const today = new Date(); today.setHours(0, 0, 0, 0);
        return !/^\d{4}-\d{2}-\d{2}$/.test(answer) || Number.isNaN(date.getTime()) || (date.getFullYear() !== Number(answer.slice(0, 4)) || date.getMonth() + 1 !== Number(answer.slice(5, 7)) || date.getDate() !== Number(answer.slice(8, 10))) || date < today;
      }
      if (item.key === "registration" && answer && !/^(?:[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{1,4}|\d{2}BH\d{4}[A-Z]{1,2})$/i.test(answer)) return true;
      if (item.key === "year" && answer) return !/^\d{4}$/.test(answer) || Number(answer) < 1886 || Number(answer) > new Date().getFullYear();
      return false;
    });
  }

  function editRequest() {
    setEditingRequest(true);
    const invalidIndex = findInvalidServiceFieldIndex();
    if (invalidIndex >= 0) {
      const invalidField = activeFlow[invalidIndex];
      setStep(invalidIndex); setValue(answers[invalidField.key] ?? "");
      setFieldError(invalidField.key === "preferredDate" ? "Choose a valid date today or later." : invalidField.key === "year" ? "Enter a valid manufacturing year." : invalidField.key === "registration" ? "Enter a valid vehicle registration number (for example, TS09AB1234)." : "Please enter this information.");
      return;
    }
    if (activePricing && !hasValidVehicleSegment) {
      setStep(activeFlow.length); setFieldError("Choose a vehicle segment to see the inspection price."); return;
    }
    if (!validateContactDetails()) { setStep(contactStepIndex); setFieldError(""); return; }
    setStep(0); setValue(answers[activeFlow[0]?.key] ?? ""); setFieldError("");
  }

  async function submit() {
    if (!validateContactDetails()) return;
    const invalidIndex = findInvalidServiceFieldIndex();
    if (invalidIndex >= 0) {
      const invalidField = activeFlow[invalidIndex];
      setStep(invalidIndex); setValue(answers[invalidField.key] ?? "");
      setFieldError(invalidField.key === "preferredDate" ? "Choose a valid date today or later." : invalidField.key === "year" ? "Enter a valid manufacturing year." : invalidField.key === "registration" ? "Enter a valid vehicle registration number (for example, TS09AB1234)." : "Please enter this information.");
      return;
    }
    if (activePricing && !hasValidVehicleSegment) {
      setStep(activeFlow.length); setFieldError("Choose a vehicle segment to see the inspection price."); return;
    }
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/chatbot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, conversationId, service, answers: { ...answers, source: "Chatbot" }, ...contact, consent }) });
      await readApiResponse(response, t.error);
      setSuccess(true);
    } catch (submitError) { setError(customerErrorMessage(submitError, t.error)); } finally { setBusy(false); }
  }

  function reset() { setIntroComplete(false); setLanguage(null); setService(""); setAnswers({}); setStep(-1); setValue(""); setEditingRequest(false); setFieldError(""); setContact({ name: "", phone: "", email: "" }); setContactErrors({}); setConsentError(false); setConsent(false); setShowPrivacyPolicy(false); setShowBrandSuggestions(false); setShowModelSuggestions(false); setShowLocationSuggestions(false); setSuccess(false); setError(""); setConversationId(newConversationId()); }

  function closeChat() {
    reset();
    setOpen(false);
    setMinimized(false);
  }

  function goBack() {
    if (service) { setService(""); setAnswers({}); setStep(-1); setError(""); return; }
    if (language) { setLanguage(null); return; }
    setIntroComplete(false);
  }

  return <>
    <button type="button" onClick={() => { setOpen(true); setMinimized(false); }} aria-label="Chat with My Car Master" className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-amber text-white shadow-lift transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber/30 md:bottom-6 md:right-6 md:h-12 md:w-auto md:gap-2 md:px-4 md:text-sm md:font-bold"><MessageCircle className="h-6 w-6 md:h-5 md:w-5" /><span className="hidden md:inline">Chat with My Car Master</span></button>
    {open && <section aria-label="My Car Master chat" aria-live="polite" onClick={(event) => { if ((event.target as HTMLElement).closest("[data-suggestion-toggle]")) return; setShowBrandSuggestions(false); setShowModelSuggestions(false); setShowLocationSuggestions(false); }} className={`fixed inset-x-3 bottom-[5.5rem] z-50 flex w-auto max-w-none flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-lift md:inset-x-auto md:bottom-24 md:right-6 md:w-[400px] md:rounded-3xl ${minimized ? "h-[60px]" : "h-[min(680px,calc(100dvh-7rem))] md:h-[min(620px,calc(100dvh-6rem))]"}`}>
      <header className="flex shrink-0 items-center gap-0.5 bg-ink px-2 py-2.5 text-white sm:gap-1.5 sm:px-3">{introComplete && <button type="button" onClick={goBack} aria-label="Go back" className="grid h-10 w-8 shrink-0 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white"><ChevronLeft className="h-5 w-5" /></button>}<Image src="/images/brand/my-car-master-logo-night.webp" alt="My Car Master — Inspect, Evaluate, Drive with Confidence" width={160} height={54} className="h-10 min-w-0 w-0 flex-1 object-contain" /><button type="button" onClick={reset} disabled={busy} aria-label="Refresh chat" title="Start a new chat" className="grid h-10 w-8 shrink-0 place-items-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-40"><RotateCcw className="h-4 w-4" /></button>{language && <label className="sr-only" htmlFor="chat-language">{t.change}</label>}<select id="chat-language" aria-label={t.change} value={language ?? ""} disabled={!introComplete} onChange={(e) => setLanguage(e.target.value as Language)} className="w-[58px] shrink-0 rounded-lg bg-white/10 px-1 py-2 text-[11px] text-white disabled:opacity-70 sm:w-[68px] sm:px-1.5 sm:text-xs"><option className="text-ink" value="" disabled>Lang</option><option className="text-ink" value="en">English</option><option className="text-ink" value="te">తెలుగు</option></select><button type="button" onClick={() => setMinimized(!minimized)} aria-label="Minimize chat" className="grid h-10 w-8 shrink-0 place-items-center rounded-lg hover:bg-white/10"><Minus className="h-4 w-4" /></button><button type="button" onClick={closeChat} aria-label="Close chat" className="grid h-10 w-8 shrink-0 place-items-center rounded-lg hover:bg-white/10"><X className="h-5 w-5" /></button></header>
      {showPrivacyPolicy && <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/75 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPrivacyPolicy(false); }}><section role="dialog" aria-modal="true" aria-labelledby="chat-policy-title" className="flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-white text-ink shadow-2xl"><header className="flex shrink-0 items-center justify-between gap-3 border-b border-line p-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-amber">My Car Master</p><h2 id="chat-policy-title" className="text-lg font-bold">Privacy Policy</h2></div><button type="button" autoFocus onClick={() => setShowPrivacyPolicy(false)} aria-label="Close Privacy Policy" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-steel transition hover:bg-bone hover:text-ink"><X className="h-5 w-5" /></button></header><div className="min-h-0 overflow-y-auto p-4"><PrivacyPolicyContent /></div></section></div>}
      {!minimized && <div className="flex min-h-0 flex-1 flex-col">
        <div className={`${introComplete ? "chatbot-surface" : "chatbot-welcome-surface"} flex-1 space-y-3 overflow-y-auto p-3 ${introComplete && !language ? "flex flex-col justify-center" : ""}`} key={language ?? "select"}>
          {!introComplete ? <div className="flex min-h-full flex-col items-center justify-center px-4 py-6 text-center text-white"><Image src="/images/brand/my-car-master-logo-night.webp" alt="My Car Master — Inspect, Evaluate, Drive with Confidence" width={440} height={172} className="h-[82px] w-[220px] object-contain drop-shadow-[0_8px_24px_rgba(225,29,72,0.25)]" /><span className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-200"><Sparkles className="h-3.5 w-3.5" />AI Assistant</span><h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">My<span className="text-amber">ChatBot</span>Master</h2><p className="mt-2 text-sm font-medium text-white/65">Welcome to your car care assistant</p><p className="mt-3 max-w-xs text-sm leading-6 text-white/75">Find the right service and send a request to our team.</p><button type="button" onClick={() => setIntroComplete(true)} className="mt-7 inline-flex min-h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-amber px-5 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(225,29,72,0.7)] transition hover:-translate-y-0.5 hover:bg-amber-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Continue <ArrowRight className="h-4 w-4" /></button></div> : <>
          {!language ? <div className="mx-auto w-full max-w-sm rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.03] p-5 text-center shadow-2xl shadow-black/20"><div className="grid h-[88px] place-items-center rounded-2xl border border-white/10 bg-black/20"><Image src="/images/brand/my-car-master-logo-night.webp" alt="My Car Master" width={440} height={172} className="h-[68px] w-[190px] object-contain" /></div><h2 className="mt-4 text-xl font-bold tracking-tight text-white">Welcome to <span className="text-amber">My Car Master</span></h2><p className="mt-1 text-sm leading-5 text-white/65">Trusted car inspection and assistance, all in one place.</p><p className="mt-5 text-sm font-semibold text-white/85">Choose your language <span className="text-white/50">/ భాషను ఎంచుకోండి</span></p><div className="mt-3 flex justify-center gap-3"><button onClick={() => setLanguage("en")} className="min-h-11 rounded-xl border border-white/20 bg-white/[0.08] px-6 text-sm font-semibold text-white transition hover:border-amber hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber">English</button><button onClick={() => setLanguage("te")} className="min-h-11 rounded-xl border border-white/20 bg-white/[0.08] px-6 text-sm font-semibold text-white transition hover:border-amber hover:bg-amber/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber">తెలుగు</button></div></div> : <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.08] p-3 text-sm leading-6 text-white shadow-lg shadow-black/10 backdrop-blur-sm">{t.welcome}</div>}
          {success ? <div role="status" className="chatbot-success-card rounded-2xl border border-emerald-200/80 p-5 text-emerald-950 shadow-[0_18px_45px_-28px_rgba(5,150,105,0.45)]"><div className="chatbot-success-check mb-3 grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-700/20"><Check className="h-8 w-8" strokeWidth={3} /></div><p className="text-base font-bold">{t.done}</p><p className="mt-1 text-sm leading-6">{t.success}</p><button onClick={reset} className="mt-4 inline-flex min-h-10 items-center rounded-full bg-emerald-800 px-4 text-sm font-bold text-white transition hover:bg-emerald-900">{language === "te" ? "మరొక అభ్యర్థన" : "Start another request"}</button><p className="mt-2 text-[11px] text-emerald-800/70">{language === "te" ? "కొత్త అభ్యర్థన ప్రారంభమవుతుంది…" : "Starting a fresh request shortly…"}</p></div> : <>

            {language && !service && <><div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.08] p-3 text-sm text-white shadow-sm">{t.choose}</div><div className="grid gap-1.5">{t.services.map((name, i) => <button key={name} onClick={() => startService(copy.en.services[i])} className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-left text-sm font-semibold text-white transition hover:border-amber/60 hover:bg-amber/10 hover:text-rose-100">{name}</button>)}</div><p className="text-xs text-white/55">{t.talk}</p></>}
            {language && service && !reviewStep && !success && <>
              <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.08] p-3 text-sm font-semibold text-white shadow-sm">{pricingStep ? (service === "PDI Inspection" ? "Choose your vehicle segment" : "Choose your used car segment") : contactStep ? (language === "te" ? "మీ సంప్రదింపు వివరాలు" : "Your contact details") : label(field?.label ?? "")}</div>
              {service === "Roadside Assistance" && <p className="rounded-xl border border-amber/20 bg-amber/5 p-3 text-xs leading-5 text-steel">{t.urgent}</p>}
              {pricingStep ? <div className="grid gap-3"><p className="text-sm leading-5 text-white/70">Choose the segment that matches your vehicle.</p><p className="-mt-2 text-xs leading-5 text-white/55">{activePricing?.description}</p>{(!answers.vehicleSegment || answers.vehicleSegment === "Hatchback cars") ? <p className="rounded-xl border border-rose-300/25 bg-rose-300/10 px-3 py-2 text-sm font-bold text-rose-100">Hatchback starting price: {"₹"}{activePricing?.prices[0]?.price.toLocaleString("en-IN")}/-. Final pricing may vary by location and travel distance.</p> : <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-5 text-white/65">Final pricing may vary by vehicle type, location, and travel distance. We will confirm the quote with you.</p>}<div className="grid gap-2">{activePricing?.prices.map(({ segment }) => <button key={segment} type="button" onClick={() => { setAnswers((current) => ({ ...current, vehicleSegment: segment })); setFieldError(""); }} aria-pressed={answers.vehicleSegment === segment} className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${answers.vehicleSegment === segment ? "border-amber bg-amber/15 text-white ring-1 ring-amber" : "border-white/15 bg-white/[0.06] text-white hover:border-amber/60 hover:bg-amber/10"}`}><span className="text-sm font-semibold">{segment}</span></button>)}</div><button type="button" onClick={() => { setAnswers((current) => ({ ...current, vehicleSegment: "Other" })); setFieldError(""); }} aria-pressed={answers.vehicleSegment === "Other"} className={`flex items-center justify-between gap-3 rounded-xl border border-dashed p-3 text-left transition ${answers.vehicleSegment === "Other" ? "border-amber bg-amber/15 text-white ring-1 ring-amber" : "border-white/20 bg-white/[0.04] text-white/80 hover:border-amber/60 hover:bg-amber/10"}`}><span className="text-sm font-semibold">Other</span><span className="text-xs text-white/55">Price to be confirmed by our team</span></button><button type="button" onClick={() => { if (!hasValidVehicleSegment) { setFieldError("Choose a vehicle segment to continue."); return; } setFieldError(""); setStep(step + 1); }} className="rounded-xl bg-amber px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-deep">{t.next}</button></div> : !contactStep ? field?.type === "select" ? <div className="grid gap-2">{(field.options ?? ["RC-related work", "Ownership transfer", "Documentation assistance", "Other RTO-related enquiry"]).map((option) => <button key={option} onClick={() => { setValue(editingRequest ? answers[activeFlow[step + 1]?.key] ?? "" : ""); setAnswers((p) => ({ ...p, [field.key]: option })); setStep(step + 1); }} aria-pressed={answers[field.key] === option} className={`rounded-xl border p-3 text-left text-sm transition ${answers[field.key] === option ? "border-amber bg-amber/15 font-semibold text-white" : "border-white/15 bg-white/[0.06] text-white hover:border-amber/60 hover:bg-amber/10"}`}>{option}</button>)}</div> : field?.type === "suggest" ? <div className="flex gap-2"><div className="relative min-w-0 flex-1"><input autoFocus type="text" value={value} onBlur={() => window.setTimeout(() => setShowLocationSuggestions(false), 150)} onChange={(e) => { setValue(e.target.value); setFieldError(""); setShowLocationSuggestions(true); }} placeholder={label(field.label)} autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={showLocationSuggestions} aria-controls="chat-field-suggestions" aria-invalid={Boolean(fieldError)} className={`min-w-0 w-full rounded-xl border bg-white px-3 py-3 text-sm ${fieldError ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} /><button type="button" data-suggestion-toggle aria-label="Show suggestions" aria-expanded={showLocationSuggestions} onPointerDown={(event) => event.preventDefault()} onClick={() => setShowLocationSuggestions((open) => !open)} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-steel hover:bg-amber/10"><ChevronDown className={`h-4 w-4 transition-transform ${showLocationSuggestions ? "rotate-180" : ""}`} /></button>{showLocationSuggestions && <div id="chat-field-suggestions" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-2 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1.5 text-ink shadow-2xl"><p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-steel">{value.trim() ? "Matching suggestions" : "Suggestions"}</p>{matchingFieldOptions.length ? matchingFieldOptions.map((option) => <button type="button" role="option" aria-selected={value === option} key={option} onPointerDown={(event) => { event.preventDefault(); setValue(option); setFieldError(""); setShowLocationSuggestions(false); }} onClick={() => { setValue(option); setFieldError(""); setShowLocationSuggestions(false); }} className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-amber/10">{option}</button>) : <p className="px-3 py-2 text-sm text-steel">No matching suggestions.</p>}<button type="button" onPointerDown={(event) => event.preventDefault()} onClick={() => { setValue(""); setShowLocationSuggestions(false); }} className="mt-1 block min-h-10 w-full rounded-lg border-t border-line px-3 py-2 text-left text-sm font-semibold text-amber-deep hover:bg-amber/10">Other (enter manually)</button></div>}</div><button type="button" onClick={advance} aria-label={t.next} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber text-white"><Send className="h-4 w-4" /></button></div> : <div className="flex gap-2">{field?.type === "textarea" || field?.key === "issue" || field?.key === "message" ? <textarea autoFocus value={value} onChange={(e) => { setValue(e.target.value); setFieldError(""); }} maxLength={500} placeholder={label(field?.label ?? "")} aria-invalid={Boolean(fieldError)} className={`min-h-12 flex-1 resize-y rounded-xl border bg-white px-3 py-3 text-sm ${fieldError ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} />  : field?.key === "model" ? <div className="relative min-w-0 flex-1"><input autoFocus type="text" value={value} onBlur={() => window.setTimeout(() => setShowModelSuggestions(false), 150)} onChange={(e) => { setValue(e.target.value); setFieldError(""); setShowModelSuggestions(true); }} maxLength={500} placeholder={label(field.label)} autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={showModelSuggestions} aria-controls="chat-model-suggestions" aria-invalid={Boolean(fieldError)} className={`min-w-0 w-full rounded-xl border bg-white py-3 pl-3 pr-10 text-sm ${fieldError ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} /><button type="button" data-suggestion-toggle aria-label={showModelSuggestions ? "Hide model suggestions" : "Show available models"} aria-expanded={showModelSuggestions} onPointerDown={(event) => event.preventDefault()} onClick={() => setShowModelSuggestions((open) => !open)} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-steel hover:bg-amber/10"><ChevronDown className={`h-4 w-4 transition-transform ${showModelSuggestions ? "rotate-180" : ""}`} /></button>{showModelSuggestions && <div id="chat-model-suggestions" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-2 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1.5 text-ink shadow-2xl"><p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-steel">{value.trim() ? "Matching models" : `Models for ${answers.make || "your vehicle"}`}</p>{matchingModels.map((model) => <button type="button" role="option" aria-selected={value === model} key={model} onPointerDown={(event) => { event.preventDefault(); setValue(model); setShowModelSuggestions(false); }} onClick={() => { setValue(model); setShowModelSuggestions(false); }} className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-amber/10 focus-visible:bg-amber/10">{model}</button>)}{value.trim() && !matchingModels.length && <p className="px-3 py-2 text-sm text-steel">No matching model.</p>}<button type="button" role="option" aria-selected={false} onPointerDown={(event) => { event.preventDefault(); setValue(""); setShowModelSuggestions(false); }} onClick={() => { setValue(""); setShowModelSuggestions(false); }} className="mt-1 block min-h-10 w-full rounded-lg border-t border-line px-3 py-2 text-left text-sm font-semibold text-amber-deep hover:bg-amber/10">Other (enter model manually)</button></div>}</div> : field?.key === "make" ? <div className="relative min-w-0 flex-1"><input autoFocus type="text" value={value} onBlur={() => window.setTimeout(() => setShowBrandSuggestions(false), 150)} onChange={(e) => { setValue(e.target.value); setFieldError(""); setShowBrandSuggestions(true); }} maxLength={500} placeholder={label(field.label)} autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={showBrandSuggestions} aria-controls="chat-brand-suggestions" aria-invalid={Boolean(fieldError)} className={`min-w-0 w-full rounded-xl border bg-white py-3 pl-3 pr-10 text-sm ${fieldError ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} /><button type="button" data-suggestion-toggle aria-label={showBrandSuggestions ? "Hide available brands" : "Show available brands"} aria-expanded={showBrandSuggestions} onPointerDown={(event) => event.preventDefault()} onClick={() => setShowBrandSuggestions((open) => !open)} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-steel hover:bg-amber/10"><ChevronDown className={`h-4 w-4 transition-transform ${showBrandSuggestions ? "rotate-180" : ""}`} /></button>{showBrandSuggestions && <div id="chat-brand-suggestions" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-2 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1.5 text-ink shadow-2xl"><p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-steel">{value.trim() ? "Matching brands" : "Available brands"}</p>{matchingBrands.length ? matchingBrands.map((brand) => <button type="button" role="option" aria-selected={value === brand.name} key={brand.id} onPointerDown={(event) => { event.preventDefault(); setValue(brand.name); setShowBrandSuggestions(false); }} onClick={() => { setValue(brand.name); setShowBrandSuggestions(false); }} className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-amber/10 focus-visible:bg-amber/10">{brand.name}</button>) : <p className="px-3 py-2 text-sm text-steel">No match. You can enter any brand.</p>}<button type="button" role="option" aria-selected={false} onPointerDown={(event) => { event.preventDefault(); setValue(""); setShowBrandSuggestions(false); }} onClick={() => { setValue(""); setShowBrandSuggestions(false); }} className="mt-1 block min-h-10 w-full rounded-lg border-t border-line px-3 py-2 text-left text-sm font-semibold text-amber-deep hover:bg-amber/10">Other (enter brand manually)</button></div>}</div> : field?.key === "dealer" || field?.key === "location" || field?.key === "marketLocation" ? <div className="relative min-w-0 flex-1"><input autoFocus type="text" value={value} onBlur={() => window.setTimeout(() => setShowLocationSuggestions(false), 150)} onChange={(e) => { setValue(e.target.value); setFieldError(""); setShowLocationSuggestions(true); }} maxLength={500} placeholder={label(field.label)} autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={showLocationSuggestions} aria-controls="chat-location-suggestions" aria-invalid={Boolean(fieldError)} className={`min-w-0 w-full rounded-xl border bg-white py-3 pl-3 pr-10 text-sm ${fieldError ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} /><button type="button" data-suggestion-toggle aria-label={showLocationSuggestions ? "Hide location suggestions" : "Show available locations"} aria-expanded={showLocationSuggestions} onPointerDown={(event) => event.preventDefault()} onClick={() => setShowLocationSuggestions((open) => !open)} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-steel hover:bg-amber/10"><ChevronDown className={`h-4 w-4 transition-transform ${showLocationSuggestions ? "rotate-180" : ""}`} /></button>{showLocationSuggestions && <div id="chat-location-suggestions" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-2 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1.5 text-ink shadow-2xl"><p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-steel">{value.trim() ? "Matching locations" : "Available locations"}</p>{matchingLocations.length ? matchingLocations.map((location) => <button type="button" role="option" aria-selected={value === location} key={location} onPointerDown={(event) => { event.preventDefault(); setValue(location); setShowLocationSuggestions(false); }} onClick={() => { setValue(location); setShowLocationSuggestions(false); }} className="block min-h-10 w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-amber/10 focus-visible:bg-amber/10">{location}</button>) : <p className="px-3 py-2 text-sm text-steel">No matching location. You can enter a dealer name or location.</p>}<button type="button" role="option" aria-selected={false} onPointerDown={(event) => { event.preventDefault(); setValue(""); setShowLocationSuggestions(false); }} onClick={() => { setValue(""); setShowLocationSuggestions(false); }} className="mt-1 block min-h-10 w-full rounded-lg border-t border-line px-3 py-2 text-left text-sm font-semibold text-amber-deep hover:bg-amber/10">Other (enter manually)</button></div>}</div> : <input autoFocus type={field?.type ?? "text"} value={value} onChange={(e) => { setValue(e.target.value); setFieldError(""); }} maxLength={500} placeholder={label(field?.label ?? "")} aria-invalid={Boolean(fieldError)} className={`min-w-0 flex-1 rounded-xl border bg-white px-3 py-3 text-sm ${fieldError ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} />}<button type="button" onClick={advance} aria-label={t.next} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber text-white"><Send className="h-4 w-4" /></button></div>  : <div className="grid gap-2"><div className="grid gap-1"><input value={contact.name} onChange={(e) => { setContact({ ...contact, name: e.target.value }); setContactErrors((prev) => ({ ...prev, name: undefined })); }} placeholder={t.name} autoComplete="name" maxLength={120} onBlur={() => validateContactField("name")} aria-invalid={Boolean(contactErrors.name)} aria-describedby={contactErrors.name ? "chat-name-error" : undefined} className={`rounded-xl border bg-white px-3 py-3 text-sm ${contactErrors.name ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} />{contactErrors.name && <p id="chat-name-error" role="alert" className="text-xs font-medium text-red-400">{contactErrors.name}</p>}</div><div className="grid gap-1"><input value={contact.phone} onChange={(e) => { setContact({ ...contact, phone: e.target.value }); setContactErrors((prev) => ({ ...prev, phone: undefined })); }} placeholder={t.phone} autoComplete="tel" inputMode="tel" maxLength={15} onBlur={() => validateContactField("phone")} aria-invalid={Boolean(contactErrors.phone)} aria-describedby={contactErrors.phone ? "chat-phone-error" : undefined} className={`rounded-xl border bg-white px-3 py-3 text-sm ${contactErrors.phone ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} />{contactErrors.phone && <p id="chat-phone-error" role="alert" className="text-xs font-medium text-red-400">{contactErrors.phone}</p>}</div><div className="grid gap-1"><input value={contact.email} onChange={(e) => { setContact({ ...contact, email: e.target.value }); setContactErrors((prev) => ({ ...prev, email: undefined })); }} placeholder={t.email} autoComplete="email" type="email" maxLength={254} onBlur={() => validateContactField("email")} aria-invalid={Boolean(contactErrors.email)} aria-describedby={contactErrors.email ? "chat-email-error" : undefined} className={`rounded-xl border bg-white px-3 py-3 text-sm ${contactErrors.email ? "border-red-500 ring-2 ring-red-500/20" : "border-line"}`} />{contactErrors.email && <p id="chat-email-error" role="alert" className="text-xs font-medium text-red-400">{contactErrors.email}</p>}</div><div className={`flex items-start gap-2 text-xs leading-5 ${consentError ? "text-red-300" : "text-steel"}`}><label className="flex items-start gap-2"><input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setConsentError(false); }} aria-invalid={consentError} className={`mt-1 accent-amber ${consentError ? "outline outline-2 outline-red-500" : ""}`} /><span>{t.consent}</span></label><button type="button" onClick={() => setShowPrivacyPolicy(true)} aria-haspopup="dialog" className="shrink-0 underline">Privacy Policy</button></div>{consentError && <p role="alert" className="text-xs font-medium text-red-400">{language === "te" ? "??????????????? ????? ?????? ???????." : "Please provide consent to continue."}</p>}<button onClick={() => { if (validateContactDetails()) setStep(step + 1); }} className="rounded-xl bg-amber px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber">{t.next}</button></div>}
              {fieldError && <p role="alert" className="-mt-1 text-xs font-medium text-red-400">{fieldError}</p>}
              {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
              <div className="flex items-center justify-between"><button onClick={() => { if (step > 0) { const previousStep = step - 1; setStep(previousStep); if (editingRequest) setValue(answers[activeFlow[previousStep]?.key] ?? ""); } else { setService(""); setStep(-1); setEditingRequest(false); } }} className="inline-flex items-center gap-1 text-xs font-semibold text-steel"><ChevronLeft className="h-4 w-4" />{t.back}</button>{client.whatsappNumber && <a href={whatsappHref("Hello, I would like to talk to the My Car Master team")} target="_blank" rel="noreferrer" className="text-xs font-semibold text-amber">{t.human}</a>}</div>
            </>}
            {language && service && reviewStep && !success && <><h3 className="font-bold">{t.summary}</h3><dl className="space-y-2 rounded-xl bg-white p-3 text-xs">{[["Service", service], ...Object.entries(answers).filter(([key, val]) => val && key !== "source").map(([key, val]) => [label(key), val]), ...(activePricing && answers.vehicleSegment ? [[service === "PDI Inspection" ? "PDI price" : "Inspection price", answers.vehicleSegment === "Hatchback cars" ? `Starting at \u20B9${activePricing.prices[0]?.price.toLocaleString("en-IN") ?? ""}/-` : "Final price to be confirmed"]] : []), [t.name, contact.name], [t.phone, contact.phone], ...(contact.email ? [[t.email, contact.email]] : [])].map(([k, v]) => <div key={String(k)} className="flex justify-between gap-3 border-b border-line/60 pb-1"><dt className="text-steel">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl><div className="flex gap-2"><button onClick={editRequest} className="flex-1 rounded-xl border border-line bg-white px-3 py-3 text-sm font-semibold">{t.edit}</button><button disabled={busy} onClick={submit} className="flex-1 rounded-xl bg-amber px-3 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? "…" : t.submit}</button></div>{error && <p role="alert" className="text-xs text-red-700">{error}</p>}</>}
          </>}
          </>}
        </div>
      </div>}
    </section>}
  </>;
}
