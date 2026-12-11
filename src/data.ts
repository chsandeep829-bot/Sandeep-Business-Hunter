import type { Lead } from "./types";

export const demoLeads: Lead[] = [
  { id: "demo-001", name: "Sunrise Family Clinic", category: "Healthcare", area: "Sample locality", status: "Researching", evidence: "Potential", opportunity: "Appointment and enquiry website", score: 86, notes: "Demo record only. Verify business identity, website and needs before treating as a lead.", demo: true },
  { id: "demo-002", name: "Green Basket Stores", category: "Retail", area: "Sample locality", website: "https://example.com", status: "New", evidence: "Potential", opportunity: "Inventory and online catalogue", score: 78, notes: "Demo record only. Website and opportunity are not verified.", demo: true },
  { id: "demo-003", name: "Bright Path Academy", category: "Education", area: "Sample locality", status: "Qualified", evidence: "Potential", opportunity: "Student enquiry and fee portal", score: 73, notes: "Demo record only. Confirm requirements directly with the business owner.", demo: true }
];