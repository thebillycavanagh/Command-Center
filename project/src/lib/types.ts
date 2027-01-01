export type StickyPadId = 'calls' | 'tasks' | 'supplies' | 'ideas' | 'inbox';

export interface StickyNote {
  id: string;
  pad: string;
  body: string;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  owner: string | null;
  project: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'current' | 'overdue' | 'upcoming' | 'done';
  due_date: string | null;
  duration_minutes: number | null;
  priority_override?: 'high' | 'normal' | 'low' | null;
  category: string | null;
}

export interface Project {
  id: string;
  name: string;
  owner: string | null;
  department: string | null;
  progress: number;
  status: string;
  due_date: string | null;
  milestones: { label: string; done: boolean }[];
}

export interface AgendaEvent {
  id: string;
  title: string;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  category: string | null;
}

export interface ContentItem {
  id: string;
  title: string;
  type: 'article' | 'social' | 'podcast' | 'newsletter';
  status: 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published';
  author: string | null;
  scheduled_for: string | null;
}

export interface Agent {
  id: string;
  name: string;
  department: string | null;
  role: string | null;
  status: 'active' | 'idle' | 'paused';
  current_task: string | null;
  last_activity: string | null;
}

export interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  target: string | null;
  created_at: string;
}

export type SortCategory = 'Work' | 'Personal' | 'Revenue';

export interface SortResult {
  category: SortCategory;
  confidence: number;
}

export type DelegationStatus = 'draft' | 'preview' | 'sent';

export interface Delegation {
  id: string;
  to_whom: string;
  instruction: string;
  status: DelegationStatus;
  created_at: string;
}

export const DEPARTMENTS = [
  { name: 'Administration', lead: 'Dana Cavanagh', headcount: 4, focus: 'Executive support, records, compliance' },
  { name: 'Marketing', lead: 'Marcus Lee', headcount: 6, focus: 'Brand, content, campaigns, social' },
  { name: 'Operations', lead: 'Priya Nair', headcount: 9, focus: 'Delivery, staffing coordination, process' },
  { name: 'IT and Tech', lead: 'Sofia Ortiz', headcount: 5, focus: 'Infrastructure, security, tooling' },
  { name: 'Revenue Growth and Strategy', lead: 'Dana Cavanagh', headcount: 3, focus: 'Pipeline, partnerships, planning' },
  { name: 'Staffing Services', lead: 'Alex Moore', headcount: 7, focus: 'Recruiting, placement, client staffing' },
] as const;

export type DeviceStatus = 'healthy' | 'attention' | 'offline';

export interface ManagedDevice {
  id: string;
  name: string;
  owner: string;
  type: string;
  status: DeviceStatus;
  lastSeen: string;
}

export const DEVICES: ManagedDevice[] = [
  { id: 'd1', name: 'CMG-EXEC-01', owner: 'Dana Cavanagh', type: 'Laptop', status: 'healthy', lastSeen: '12 min ago' },
  { id: 'd2', name: 'CMG-MKT-04', owner: 'Marcus Lee', type: 'Laptop', status: 'healthy', lastSeen: '1 hr ago' },
  { id: 'd3', name: 'CMG-OPS-07', owner: 'Priya Nair', type: 'Tablet', status: 'attention', lastSeen: '3 hrs ago' },
  { id: 'd4', name: 'CMG-IT-02', owner: 'Sofia Ortiz', type: 'Workstation', status: 'healthy', lastSeen: '8 min ago' },
  { id: 'd5', name: 'CMG-CONF-A', owner: 'Boardroom', type: 'Conference display', status: 'offline', lastSeen: '2 days ago' },
  { id: 'd6', name: 'CMG-STF-11', owner: 'Alex Moore', type: 'Laptop', status: 'healthy', lastSeen: '26 min ago' },
];
