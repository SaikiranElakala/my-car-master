import { NextResponse } from "next/server";
import { servicePrices } from "@/lib/bookingPricing";
export const runtime = "nodejs";
export async function GET() { return NextResponse.json({ prices: servicePrices }); }
