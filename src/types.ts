export type TabId = 'dashboard' | 'target' | 'proxy' | 'intruder' | 'repeater' | 'sequencer' | 'decoder' | 'comparer' | 'extender' | 'contact' | 'askai' | 'admin';

export interface Finding {
  method: string;
  url: string;
  status: string;
  sev: 'crit' | 'high' | 'med' | 'info';
  label: string;
  detail: string;
}

export interface Project {
  name: string;
  tag: string;
  req: string;
  res: string;
}

export interface Cert {
  name: string;
  issuer: string;
  year: string;
  score: number;
  status: string;
  imageUrl?: string;
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface EducationItem {
  degree: string;
  institution: string;
  timeline: string;
  score: string;
  side?: 'left' | 'right' | 'both';
}
