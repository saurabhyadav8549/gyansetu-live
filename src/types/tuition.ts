export type LeadStatus = "New" | "Contacted" | "Demo Scheduled" | "Enrolled" | "Closed";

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
  notes?: string | null;
  status: LeadStatus;
}

export interface CreateLeadPayload {
  student_name: string;
  parent_phone: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time: string;
  city: string;
  notes?: string;
}
