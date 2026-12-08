import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { LeadStatus } from "@/types/tuition";

function verifyAdmin(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN || "1234";
  return pinHeader === validPin;
}

// Fetch all leads instantly (Zero-lag no-store cache)
export async function GET(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized: Invalid Admin PIN" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("tuition_leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ leads: data }, {
    status: 200,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

// Update lead status
export async function PATCH(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, status } = (await req.json()) as { id: string; status: LeadStatus };
    if (!id || !status) {
      return NextResponse.json({ error: "Missing lead ID or status" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("tuition_leads")
      .update({ status })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// Delete spam/duplicate lead
export async function DELETE(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing lead ID" }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from("tuition_leads").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
