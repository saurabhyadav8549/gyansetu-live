export type LeadStatus =
  | "New"
  | "Contacted"
  | "Demo Scheduled"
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
  assigned_teacher_id: string | null;
  demo_assigned_at: string | null;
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