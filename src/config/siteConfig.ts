export const siteConfig = {
  brandName: "GyanSetu Live",
  tagline: "1-on-1 Online Home Tuition",
  heroTitle: "Personalized Online Home Tuition for Classes 1st to 10th",
  heroSubtitle:
    "Focused 1-on-1 mentorship covering all foundational subjects for primary classes and specialized Mathematics & Science for middle and high school.",
  demoBadge: "2 Days Free 1-on-1 Demo Class • No Advance Payment",
  pricingCard: {
    badge: "Pocket-Friendly Plans",
    headline: "Affordable Monthly Packages Tailored to Your Needs",
    subtext:
      "Transparent, budget-friendly fee structure discussed transparently after your child's free demo session.",
  },
  classes: ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"] as const,
  boards: ["CBSE", "ICSE", "UP Board", "State Board", "Other"] as const,
  mediums: ["English Medium", "Hindi Medium", "Bilingual (English + Hindi)"] as const,
  subjects: [
    "All Subjects (Classes 1st–5th)",
    "Mathematics",
    "Science",
    "Both (Maths & Science)",
  ] as const,
  timeSlots: [
    "Flexible Timings",
    "Morning (6:00 AM - 9:00 AM)",
    "Afternoon (3:00 PM - 5:00 PM)",
    "Evening (5:00 PM - 8:00 PM)",
    "Night (8:00 PM - 10:00 PM)",
  ] as const,
  leadStatuses: ["New", "Contacted", "Demo Scheduled", "Enrolled", "Closed"] as const,
  features: [
    {
      title: "1-on-1 Personal Attention",
      description: "Dedicated live sessions focused entirely on your child's doubts and learning pace.",
    },
    {
      title: "Concept Clarity & Weekly Tests",
      description: "Strong fundamentals from primary basics to board exam preparation with regular tests.",
    },
    {
      title: "Flexible Timings",
      description: "Convenient class slots scheduled smoothly around your child's daily routine.",
    },
    {
      title: "All Boards & Bilingual Support",
      description: "Complete syllabus coverage in English, Hindi, or Bilingual medium.",
    },
  ],
};