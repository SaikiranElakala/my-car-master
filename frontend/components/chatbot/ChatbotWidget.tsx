"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, ChevronLeft, MessageCircle, Minus, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { customerErrorMessage, readApiResponse } from "@/lib/apiResponse";
import { client, whatsappHref } from "@/config/client";

type Language = "en" | "te";
type Field = { key: string; label: string; type?: string; optional?: boolean; options?: string[] };
const copy = {
  en: {
    welcome: "Welcome to My Car Master! How can we help you today?", choose: "Choose a service to get started.", services: ["PDI Inspection", "Used Car Inspection", "Roadside Assistance", "RTO Services", "Car Insurance", "Used Car Finance", "New Car Accessories", "Car Diagnostic Check", "Used Car Buying", "Used Car Selling", "Talk to Our Team"],
    fields: { make: "Car brand / manufacturer (e.g. Toyota)", model: "Car model", dealer: "Dealer name or location", location: "Vehicle / current location", marketLocation: "Preferred location / city", preferredDate: "Preferred inspection date", preferredTime: "Preferred time", year: "Manufacturing year", registration: "Vehicle registration number", issue: "Breakdown or issue description", rtoService: "Which RTO service do you need?", message: "How can our team help?", sellerContact: "Seller contact (optional)", callback: "Request a callback", insuranceType: "What do you need?", vehicle: "Vehicle (make, model and year)", accessories: "Which accessories or add-ons do you need?", warning: "Warning light or issue (optional)", budgetRange: "Budget range / expected price" },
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
  "Roadside Assistance": [{ key: "location", label: "location" }, { key: "registration", label: "registration" }, { key: "issue", label: "issue" }],
  "RTO Services": [{ key: "rtoService", label: "rtoService", type: "select" }],
  "Car Insurance": [{ key: "insuranceType", label: "insuranceType", type: "select", options: ["New car", "Used car", "Renewal", "Claim assistance"] }, { key: "vehicle", label: "vehicle", optional: true }, { key: "location", label: "location" }],
  "Used Car Finance": [{ key: "vehicle", label: "vehicle" }, { key: "location", label: "location" }],
  "New Car Accessories": [{ key: "vehicle", label: "vehicle" }, { key: "accessories", label: "accessories", type: "textarea" }],
  "Car Diagnostic Check": [{ key: "vehicle", label: "vehicle" }, { key: "warning", label: "warning", optional: true }, { key: "location", label: "location" }],
  "Used Car Buying": [{ key: "budgetRange", label: "budgetRange" }, { key: "marketLocation", label: "marketLocation" }],
  "Used Car Selling": [{ key: "make", label: "make" }, { key: "model", label: "model" }, { key: "year", label: "year", type: "number" }, { key: "location", label: "location" }],
  "Talk to Our Team": [{ key: "message", label: "message" }],
};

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
  const [contact, setContact] = useState({ name: "", phone: "", email: "" });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [conversationId, setConversationId] = useState(newConversationId);
  const t = language ? copy[language] : copy.en;
  const activeFlow = useMemo(() => flow[service] ?? [], [service]);
  const contactStep = step === activeFlow.length;
  const reviewStep = step > activeFlow.length;
  const field = activeFlow[step];
  const label = (key: string) => t.fields[key as keyof typeof t.fields] ?? copy.en.fields[key as keyof typeof copy.en.fields] ?? key;

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      setService(""); setAnswers({}); setStep(-1); setValue("");
      setContact({ name: "", phone: "", email: "" }); setConsent(false);
      setError(""); setSuccess(false); setConversationId(newConversationId());
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [success]);

  function startService(original: string) {
    const chosen = copy.en.services.find((serviceName) => serviceName === original) ?? "Talk to Our Team";
    if (chosen === "Roadside Assistance") setAnswers({ callback: "yes" });
    setService(chosen); setStep(0); setValue(""); setError("");
  }

  function advance() {
    if (field && !field.optional && !value.trim()) { setError(language === "te" ? "ఈ వివరాన్ని నమోదు చేయండి." : "Please enter this information."); return; }
    if (field) setAnswers((prev) => ({ ...prev, [field.key]: value.trim() }));
    setValue(""); setError(""); setStep(step + 1);
  }

  async function submit() {
    if (!contact.name.trim() || !/^[6-9]\d{9}$/.test(contact.phone.replace(/[\s()-]/g, ""))) { setError(language === "te" ? "పేరు మరియు సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి." : "Enter your name and a valid 10-digit Indian mobile number."); return; }
    if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) { setError(language === "te" ? "సరైన ఈమెయిల్ నమోదు చేయండి." : "Enter a valid email address."); return; }
    if (!consent) { setError(language === "te" ? "పంపడానికి ముందు సమ్మతి అవసరం." : "Please provide consent before submitting."); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/chatbot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, conversationId, service, answers: { ...answers, source: "Chatbot" }, ...contact, consent }) });
      await readApiResponse(response, t.error);
      setSuccess(true);
    } catch (submitError) { setError(customerErrorMessage(submitError, t.error)); } finally { setBusy(false); }
  }

  function reset() { setIntroComplete(false); setLanguage(null); setService(""); setAnswers({}); setStep(-1); setValue(""); setContact({ name: "", phone: "", email: "" }); setConsent(false); setSuccess(false); setError(""); setConversationId(newConversationId()); }

  function goBack() {
    if (service) { setService(""); setAnswers({}); setStep(-1); setError(""); return; }
    if (language) { setLanguage(null); return; }
    setIntroComplete(false);
  }

  return <>
    <button type="button" onClick={() => { setOpen(true); setMinimized(false); }} aria-label="Chat with My Car Master" className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-amber text-white shadow-lift transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber/30 md:bottom-6 md:right-6 md:h-12 md:w-auto md:gap-2 md:px-4 md:text-sm md:font-bold"><MessageCircle className="h-6 w-6 md:h-5 md:w-5" /><span className="hidden md:inline">Chat with My Car Master</span></button>
    {open && <section aria-label="My Car Master chat" aria-live="polite" className={`fixed inset-x-3 bottom-[5.5rem] z-50 flex w-auto max-w-none flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-lift md:inset-x-auto md:bottom-24 md:right-6 md:w-[360px] md:rounded-3xl ${minimized ? "h-[60px]" : "h-[min(680px,calc(100dvh-7rem))]"}`}>
      <header className="flex shrink-0 items-center gap-1 bg-ink px-2 py-2.5 sm:gap-2 sm:px-3 text-white">{introComplete && <button type="button" onClick={goBack} aria-label="Go back" className="grid h-10 w-9 shrink-0 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white"><ChevronLeft className="h-5 w-5" /></button>}<Image src="/images/brand/my-car-master-logo-night.webp" alt="My Car Master — Inspect, Evaluate, Drive with Confidence" width={160} height={54} className="h-10 min-w-0 w-[clamp(86px,25vw,140px)] flex-1 object-contain sm:flex-none" /><button type="button" onClick={reset} disabled={busy} aria-label="Refresh chat" title="Start a new chat" className="grid h-10 w-9 shrink-0 place-items-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-40"><RotateCcw className="h-4 w-4" /></button>{language && <label className="sr-only" htmlFor="chat-language">{t.change}</label>}<select id="chat-language" aria-label={t.change} value={language ?? ""} disabled={!introComplete} onChange={(e) => setLanguage(e.target.value as Language)} className="max-w-[58px] shrink-0 rounded-lg bg-white/10 px-1.5 py-2 text-[11px] text-white disabled:opacity-70 sm:ml-auto sm:max-w-[84px] sm:px-2 sm:text-xs"><option className="text-ink" value="" disabled>Lang</option><option className="text-ink" value="en">English</option><option className="text-ink" value="te">తెలుగు</option></select><button type="button" onClick={() => setMinimized(!minimized)} aria-label="Minimize chat" className="grid h-10 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10"><Minus className="h-4 w-4" /></button><button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-10 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10"><X className="h-5 w-5" /></button></header>
      {!minimized && <div className="flex min-h-0 flex-1 flex-col">
        <div className={`${introComplete ? "chatbot-surface" : "chatbot-welcome-surface"} flex-1 space-y-3 overflow-y-auto p-3`} key={language ?? "select"}>
          {!introComplete ? <div className="flex min-h-full flex-col items-center justify-center px-4 py-6 text-center text-white"><Image src="/images/brand/my-car-master-logo-night.webp" alt="My Car Master — Inspect, Evaluate, Drive with Confidence" width={440} height={172} className="h-[82px] w-[220px] object-contain drop-shadow-[0_8px_24px_rgba(225,29,72,0.25)]" /><span className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber/30 bg-amber/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-200"><Sparkles className="h-3.5 w-3.5" />AI Assistant</span><h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">My<span className="text-amber">ChatBot</span>Master</h2><p className="mt-2 text-sm font-medium text-white/65">Welcome to your car care assistant</p><p className="mt-3 max-w-xs text-sm leading-6 text-white/75">Find the right service and send a request to our team.</p><button type="button" onClick={() => setIntroComplete(true)} className="mt-7 inline-flex min-h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-amber px-5 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(225,29,72,0.7)] transition hover:-translate-y-0.5 hover:bg-amber-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Continue <ArrowRight className="h-4 w-4" /></button></div> : <>
          <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.08] p-3 text-sm leading-6 text-white shadow-lg shadow-black/10 backdrop-blur-sm">{language ? t.welcome : "Choose your language / భాషను ఎంచుకోండి"}</div>
          {success ? <div role="status" className="chatbot-success-card rounded-2xl border border-emerald-200/80 p-5 text-emerald-950 shadow-[0_18px_45px_-28px_rgba(5,150,105,0.45)]"><div className="chatbot-success-check mb-3 grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-700/20"><Check className="h-8 w-8" strokeWidth={3} /></div><p className="text-base font-bold">{t.done}</p><p className="mt-1 text-sm leading-6">{t.success}</p><button onClick={reset} className="mt-4 inline-flex min-h-10 items-center rounded-full bg-emerald-800 px-4 text-sm font-bold text-white transition hover:bg-emerald-900">{language === "te" ? "మరొక అభ్యర్థన" : "Start another request"}</button><p className="mt-2 text-[11px] text-emerald-800/70">{language === "te" ? "కొత్త అభ్యర్థన ప్రారంభమవుతుంది…" : "Starting a fresh request shortly…"}</p></div> : <>
            {!language && <div className="flex gap-2"><button onClick={() => setLanguage("en")} className="rounded-xl border border-white/20 bg-white/[0.08] px-4 py-2 text-sm font-semibold text-white transition hover:border-amber hover:bg-amber/15">English</button><button onClick={() => setLanguage("te")} className="rounded-xl border border-white/20 bg-white/[0.08] px-4 py-2 text-sm font-semibold text-white transition hover:border-amber hover:bg-amber/15">తెలుగు</button></div>}
            {language && !service && <><div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.08] p-3 text-sm text-white shadow-sm">{t.choose}</div><div className="grid gap-1.5">{t.services.map((name, i) => <button key={name} onClick={() => startService(copy.en.services[i])} className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-left text-sm font-semibold text-white transition hover:border-amber/60 hover:bg-amber/10 hover:text-rose-100">{name}</button>)}</div><p className="text-xs text-white/55">{t.talk}</p></>}
            {language && service && !reviewStep && !success && <>
              <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-white/10 bg-white/[0.08] p-3 text-sm font-semibold text-white shadow-sm">{contactStep ? (language === "te" ? "మీ సంప్రదింపు వివరాలు" : "Your contact details") : label(field?.label ?? "")}</div>
              {service === "Roadside Assistance" && <p className="rounded-xl border border-amber/20 bg-amber/5 p-3 text-xs leading-5 text-steel">{t.urgent}</p>}
              {!contactStep ? field?.type === "select" ? <div className="grid gap-2">{(field.options ?? ["RC-related work", "Ownership transfer", "Documentation assistance", "Other RTO-related enquiry"]).map((option) => <button key={option} onClick={() => { setValue(option); setAnswers((p) => ({ ...p, [field.key]: option })); setStep(step + 1); }} className="rounded-xl border border-white/15 bg-white/[0.06] p-3 text-left text-sm text-white transition hover:border-amber/60 hover:bg-amber/10">{option}</button>)}</div> : <div className="flex gap-2">{field?.type === "textarea" || field?.key === "issue" || field?.key === "message" ? <textarea autoFocus value={value} onChange={(e) => setValue(e.target.value)} maxLength={500} placeholder={label(field?.label ?? "")} className="min-h-12 flex-1 resize-y rounded-xl border border-line bg-white px-3 py-3 text-sm" /> : <input autoFocus type={field?.type ?? "text"} value={value} onChange={(e) => setValue(e.target.value)} maxLength={500} placeholder={label(field?.label ?? "")} className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-3 text-sm" />}<button type="button" onClick={advance} aria-label={t.next} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber text-white"><Send className="h-4 w-4" /></button></div> : <div className="grid gap-2"><input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder={t.name} autoComplete="name" maxLength={120} className="rounded-xl border border-line bg-white px-3 py-3 text-sm" /><input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder={t.phone} autoComplete="tel" inputMode="numeric" maxLength={15} className="rounded-xl border border-line bg-white px-3 py-3 text-sm" /><input value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder={t.email} autoComplete="email" type="email" maxLength={254} className="rounded-xl border border-line bg-white px-3 py-3 text-sm" /><label className="flex items-start gap-2 text-xs leading-5 text-steel"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-amber" /><span>{t.consent} <a className="underline" href="/legal/privacy-policy" target="_blank">{language === "te" ? "గోప్యతా విధానం" : "Privacy Policy"}</a></span></label><button onClick={() => setStep(step + 1)} className="rounded-xl bg-amber px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber">{t.next}</button></div>}
              {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
              <div className="flex items-center justify-between"><button onClick={() => { if (step > 0) setStep(step - 1); else { setService(""); setStep(-1); } }} className="inline-flex items-center gap-1 text-xs font-semibold text-steel"><ChevronLeft className="h-4 w-4" />{t.back}</button>{client.whatsappNumber && <a href={whatsappHref("Hello, I would like to talk to the My Car Master team")} target="_blank" rel="noreferrer" className="text-xs font-semibold text-amber">{t.human}</a>}</div>
            </>}
            {language && service && reviewStep && !success && <><h3 className="font-bold">{t.summary}</h3><dl className="space-y-2 rounded-xl bg-white p-3 text-xs">{[["Service", service], ...Object.entries(answers).filter(([key, val]) => val && key !== "source").map(([key, val]) => [label(key), val]), [t.name, contact.name], [t.phone, contact.phone], ...(contact.email ? [[t.email, contact.email]] : [])].map(([k, v]) => <div key={String(k)} className="flex justify-between gap-3 border-b border-line/60 pb-1"><dt className="text-steel">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl><div className="flex gap-2"><button onClick={() => setStep(0)} className="flex-1 rounded-xl border border-line bg-white px-3 py-3 text-sm font-semibold">{t.edit}</button><button disabled={busy} onClick={submit} className="flex-1 rounded-xl bg-amber px-3 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? "…" : t.submit}</button></div>{error && <p role="alert" className="text-xs text-red-700">{error}</p>}</>}
          </>}
          </>}
        </div>
      </div>}
    </section>}
  </>;
}
