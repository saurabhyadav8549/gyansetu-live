export type LeadStatus =
  | "New"
  | "Contacted"
  | "Demo Scheduled" | "Demo Ongoing"
  | "Demo Done"
  | "Fee Pending"
  | "Enrolled"
  | "Closed";

export type DemoOutcome = "Pending Demo" | "Confirmed" | "Not Confirmed";
export type TeacherStatus = "Pending" | "Active" | "Blocked";

export interface Teacher {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  pin: string | null;
  qualification: string;
  experience: string;
  subjects: string[];
  classes: string[];
  medium: string;
  city: string;
  status: TeacherStatus;
  admin_notes: string | null;
}

export interface LeadAssignment {
  id: string;
  created_at: string;
  lead_id: string;
  teacher_id: string;
  subject: string;
  demo_assigned_at: string;
  demo_date?: string | null;
  demo_outcome: DemoOutcome;
  final_enrolled_at: string | null;
  meet_link: string | null;
  teacher_remarks: string | null;
  teachers?: {
    id: string;
    name: string;
    phone: string;
  } | null;
}

export interface TuitionLead {
  id: string;
  created_at: string;
  student_name: string;
  parent_phone: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time: string;
  city: string;
  notes: string | null;
  status: LeadStatus;
  follow_up_date?: string | null;
  close_reason?: string | null;
  lead_assignments?: LeadAssignment[];
}

export interface CreateLeadPayload {
  student_name: string;
  parent_phone: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time?: string;
  city: string;
  notes?: string;
}
