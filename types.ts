
export enum EmailPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  UTMOST = 'UTMOST'
}

export enum AgentStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  RESPONDING = 'RESPONDING',
  SCHEDULING = 'SCHEDULING',
  COMPLETED = 'COMPLETED'
}

export interface Email {
  id: string;
  from: string;
  senderName: string;
  subject: string;
  body: string;
  timestamp: Date;
  hasAttachment: boolean;
  attachmentName?: string;
  priority: EmailPriority;
  status: 'pending' | 'processed' | 'archived';
  detectedBusinessProfile?: string;
  summaryBullets?: string[];
  sentiment?: 'interested' | 'uninterested' | 'neutral';
}

export interface AgentLog {
  id: string;
  timestamp: Date;
  emailId?: string;
  action: string;
  details: string;
  type: 'info' | 'success' | 'warning' | 'critical';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  participant: string;
  emailId: string;
}

export interface CompanyInfo {
  name: string;
  brochureUrl: string;
  mission: string;
}
