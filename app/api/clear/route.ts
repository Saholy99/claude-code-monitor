import { NextResponse } from "next/server";
import { clearEvents } from "@/lib/store";

export async function POST() {
  clearEvents();
  return NextResponse.json({ cleared: true });
}
