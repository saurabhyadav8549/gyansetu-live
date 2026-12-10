import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, phone, qualification, experience, subjects, classes, medium, city } = body;

    if (!name || !phone || !qualification || !experience || !city) {
      return NextResponse.json({ error: "Please fill all required fields." }, { status: 400 });
    }

    const cleanPhone = String(phone).replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      return NextResponse.json({ error: "Please enter a valid 10-digit mobile number." }, { status: 400 });
    }

    if (!Array.isArray(subjects) || subjects.length === 0 || !Array.isArray(classes) || classes.length === 0) {
      return NextResponse.json({ error: "Please select at least one class and subject." }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("teachers")
      .insert([
        {
          name: String(name).trim(),
          phone: cleanPhone,
          qualification: String(qualification).trim(),
          experience: String(experience).trim(),
          subjects,
          classes,
          medium: String(medium || "Bilingual (English + Hindi)").trim(),
          city: String(city).trim(),
          status: "Pending",
        },
      ])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "Application with this mobile number already exists." }, { status: 409 });
      }
      return NextResponse.json({ error: "Failed to submit application." }, { status: 500 });
    }

    return NextResponse.json({ message: "Application submitted!", id: data.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
