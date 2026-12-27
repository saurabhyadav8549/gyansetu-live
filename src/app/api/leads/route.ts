import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { clientKey, tooMany, hit } from "@/lib/rateLimit";
import { CreateLeadPayload } from "@/types/tuition";

export async function POST(req: NextRequest) {
  try {
    const key = clientKey(req, "lead");
    if (await tooMany(key, 10, 60)) {
      return NextResponse.json({ error: "Too many requests. Please try again after some time." }, { status: 429 });
    }
    await hit(key);

    const body = (await req.json()) as CreateLeadPayload & { tuition_mode?: string; address?: string };
    const tuition_mode = body.tuition_mode === "Offline Home Tuition" ? "Offline Home Tuition" : "Online Live";
    const address = tuition_mode === "Offline Home Tuition" ? body.address?.trim().slice(0, 300) || null : null;

    // Input Validation
    const student_name = body.student_name?.trim();
    const parent_phone = body.parent_phone?.replace(/\D/g, "");
    const student_class = body.student_class?.trim();
    const board = body.board?.trim();
    const medium = body.medium?.trim();
    const subjects = Array.isArray(body.subjects) ? body.subjects : [];
    const preferred_time = body.preferred_time?.trim() || "Flexible Timings";
    const city = body.city?.trim();
    const notes = body.notes?.trim() || null;

    if (!student_name || !parent_phone || !/^[6-9]\d{9}$/.test(parent_phone) || !student_class || !board || !medium || subjects.length === 0 || !city) {
      return NextResponse.json(
        { error: "Please fill all required fields and provide a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .insert([
        {
          student_name,
          parent_phone,
          student_class,
          board,
          medium,
          subjects,
          preferred_time,
          city,
          notes,
          tuition_mode,
          address,
          status: "New",
        },
      ])
      .select("id")
      .single();

    if (error) {
      console.error("Supabase Insert Error:", error);
      return NextResponse.json({ error: "Failed to submit request. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data.id }, { status: 201 });
  } catch (err) {
    console.error("API POST Error:", err);
    return NextResponse.json({ error: "Invalid request payload." }, { status: 500 });
  }
}
