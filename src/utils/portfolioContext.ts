import type { PortfolioData } from '../context/DataContext';

const stripLargeMedia = (val: unknown): string => {
  if (typeof val !== 'string') return '';
  if (val.startsWith('data:')) return '[embedded-media]';
  return val.slice(0, 400);
};

export function buildClientPortfolioSnapshot(data: PortfolioData) {
  const dash = (data?.dashboardInfo || {}) as Record<string, any>;
  const about = (data?.aboutInfo || {}) as Record<string, any>;
  const contact = (data?.contactInfo || {}) as Record<string, any>;

  return {
    site: 'gowthamsecs.vercel.app',
    dashboardInfo: {
      name: dash.name || 'Gowtham S',
      role: dash.role || '',
      intro: dash.intro || '',
      host: 'gowthamsecs.vercel.app',
      platforms: dash.platforms || '',
      focus: dash.focus || '',
      experience: dash.experience || '',
      location: dash.location || '',
      availability: dash.availability || '',
      status: dash.status || '',
      contact: dash.contact || '',
    },
    dashboardStats: Array.isArray(data?.dashboardStats) ? data.dashboardStats : [],
    aboutInfo: {
      bio: about.bio || '',
      location: about.location || '',
      status: about.status || '',
      availability: about.availability || '',
      highlights: Array.isArray(about.highlights) ? about.highlights : undefined,
    },
    educationList: Array.isArray(data?.educationList) ? data.educationList : [],
    skills: Array.isArray(data?.skills) ? data.skills : [],
    skillPositions: Array.isArray(data?.skillPositions) ? data.skillPositions : [],
    techStack: Array.isArray(data?.techStack) ? data.techStack : [],
    projects: (Array.isArray(data?.projects) ? data.projects : []).map((p: any) => ({
      name: p?.name || '',
      tag: p?.tag || '',
      projectUrl: stripLargeMedia(p?.projectUrl),
      req: typeof p?.req === 'string' ? p.req.slice(0, 400) : '',
      res: typeof p?.res === 'string' ? p.res.slice(0, 900) : '',
    })),
    certs: (Array.isArray(data?.certs) ? data.certs : []).map((c: any) => ({
      name: c?.name || '',
      issuer: c?.issuer || '',
      year: c?.year || '',
      score: c?.score,
      status: c?.status || '',
    })),
    experiences: Array.isArray(data?.experiences) ? data.experiences : [],
    experience: Array.isArray(data?.experience) ? data.experience : [],
    achievements: Array.isArray(data?.achievements) ? data.achievements : [],
    findings: (Array.isArray(data?.findings) ? data.findings : []).map((f: any) => {
      const isLocked = f?.locked !== false;
      return {
        date: f?.date || '',
        title: f?.title || f?.label || '',
        org: f?.org || 'Private Program',
        severity: f?.severity || f?.sev || '',
        cvss: f?.cvss ?? '',
        reward: f?.reward || '',
        locked: isLocked,
        description: f?.description || '',
        // Never leak full writeup/PoC details for locked findings
        content: !isLocked && typeof f?.content === 'string' ? f.content.slice(0, 700) : undefined,
      };
    }),
    posts: (Array.isArray(data?.posts) ? data.posts : []).map((post: any) => ({
      name: post?.name || '',
      meta: post?.meta || '',
      category: post?.category || '',
      tags: Array.isArray(post?.tags) ? post.tags : [],
      excerpt: post?.excerpt || '',
      threatSummary: typeof post?.threatSummary === 'string' ? post.threatSummary.slice(0, 400) : '',
      content: typeof post?.content === 'string' ? post.content.slice(0, 650) : '',
    })),
    contactInfo: {
      email: contact.email || dash.contact || 'gowthamgowtham7672@gmail.com',
    },
    socialLinks: (Array.isArray(data?.socialLinks) ? data.socialLinks : []).map((s: any) => ({
      platform: s?.platform || '',
      url: stripLargeMedia(s?.url),
    })),
  };
}
