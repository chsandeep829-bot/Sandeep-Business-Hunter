export type LeadStatus = "New" | "Researching" | "Qualified" | "Contacted" | "Not a fit";
export type EvidenceLevel = "Verified" | "Potential" | "Owner-confirmed";

export interface Lead {
  id: string;
  name: string;
  category: string;
  area: string;
  website?: string;
  phone?: string;
  status: LeadStatus;
  evidence: EvidenceLevel;
  opportunity: string;
  score: number;
  notes: string;
  demo?: boolean;
}