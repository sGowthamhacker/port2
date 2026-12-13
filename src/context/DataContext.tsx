import React, { createContext, useContext, useState, useEffect } from 'react';
import * as defaultData from '../data';
import { supabase, isSupabaseConfigured } from '../supabase';

export type PortfolioData = typeof defaultData;

interface DataContextType {
  data: PortfolioData;
  updateData: (newData: PortfolioData, adminToken?: string) => Promise<void>;
  resetData: (adminToken?: string) => Promise<void>;
  isLoading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const normalizePortfolioData = (raw: any): PortfolioData => {
  if (!raw || typeof raw !== 'object') return { ...defaultData };

  const sanitizedRaw = { ...raw };
  if ('_adminPassword' in sanitizedRaw) {
    delete sanitizedRaw._adminPassword;
  }

  return {
    ...defaultData,
    ...sanitizedRaw,
    dashboardInfo: {
      ...defaultData.dashboardInfo,
      ...(sanitizedRaw.dashboardInfo || {})
    },
    dashboardStats: Array.isArray(sanitizedRaw.dashboardStats)
      ? sanitizedRaw.dashboardStats
      : defaultData.dashboardStats,
    aboutInfo: {
      ...defaultData.aboutInfo,
      ...(sanitizedRaw.aboutInfo || {})
    },
    contactInfo: {
      ...defaultData.contactInfo,
      ...(sanitizedRaw.contactInfo || {})
    },
    socialLinks: Array.isArray(sanitizedRaw.socialLinks)
      ? sanitizedRaw.socialLinks
      : defaultData.socialLinks,
    projects: Array.isArray(sanitizedRaw.projects)
      ? sanitizedRaw.projects
      : defaultData.projects,
    skills: Array.isArray(sanitizedRaw.skills)
      ? sanitizedRaw.skills
      : defaultData.skills,
    certs: Array.isArray(sanitizedRaw.certs)
      ? sanitizedRaw.certs
      : defaultData.certs,
    techStack: Array.isArray(sanitizedRaw.techStack)
      ? sanitizedRaw.techStack
      : defaultData.techStack,
    educationList: Array.isArray(sanitizedRaw.educationList)
      ? sanitizedRaw.educationList
      : defaultData.educationList,
    experience: Array.isArray(sanitizedRaw.experience)
      ? sanitizedRaw.experience
      : defaultData.experience,
    experiences: Array.isArray(sanitizedRaw.experiences)
      ? sanitizedRaw.experiences
      : defaultData.experiences,
    findings: Array.isArray(sanitizedRaw.findings)
      ? sanitizedRaw.findings
      : defaultData.findings,
    achievements: Array.isArray(sanitizedRaw.achievements)
      ? sanitizedRaw.achievements
      : defaultData.achievements,
    skillPositions: Array.isArray(sanitizedRaw.skillPositions)
      ? sanitizedRaw.skillPositions
      : defaultData.skillPositions,
    posts: Array.isArray(sanitizedRaw.posts)
      ? sanitizedRaw.posts
      : defaultData.posts
  };
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('portfolioData') : null;
    if (saved) {
      try {
        return normalizePortfolioData(JSON.parse(saved));
      } catch {
        return { ...defaultData };
      }
    }
    return { ...defaultData };
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPortfolioData = async () => {
      try {
        if (isSupabaseConfigured) {
          const { data: row, error } = await supabase
            .from('portfolio')
            .select('content')
            .eq('id', 1)
            .single();

          if (!error && row && row.content) {
            const normalized = normalizePortfolioData(row.content);
            setData(normalized);
            localStorage.setItem('portfolioData', JSON.stringify(normalized));
            return;
          }
        }

        // Fallback to backend /api/portfolio endpoint
        const apiRes = await fetch('/api/portfolio');
        if (apiRes.ok) {
          const json = await apiRes.json();
          if (json?.content) {
            const normalized = normalizePortfolioData(json.content);
            setData(normalized);
            localStorage.setItem('portfolioData', JSON.stringify(normalized));
            return;
          }
        }

        const saved = localStorage.getItem('portfolioData');
        if (saved) {
          const parsed = JSON.parse(saved);
          setData(normalizePortfolioData(parsed));
        }
      } catch (e) {
        console.error('Failed to fetch portfolio data', e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPortfolioData();
  }, []);

  const updateData = async (newData: PortfolioData, adminToken?: string) => {
    const normalized = normalizePortfolioData(newData);
    setData(normalized);
    localStorage.setItem('portfolioData', JSON.stringify(normalized));

    if (!adminToken) {
      throw new Error('Admin authentication token required to save changes.');
    }

    const res = await fetch('/api/admin/portfolio', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ content: normalized })
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const err: any = new Error(errBody.error || `Failed to save changes (${res.status})`);
      err.status = res.status;
      throw err;
    }
  };

  const resetData = async (adminToken?: string) => {
    const freshDefault = normalizePortfolioData(JSON.parse(JSON.stringify(defaultData)));
    setData(freshDefault);
    localStorage.setItem('portfolioData', JSON.stringify(freshDefault));

    if (!adminToken) {
      throw new Error('Admin authentication token required to reset data.');
    }

    const res = await fetch('/api/admin/portfolio/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ content: freshDefault })
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const err: any = new Error(errBody.error || `Failed to reset database (${res.status})`);
      err.status = res.status;
      throw err;
    }
  };

  return (
    <DataContext.Provider value={{ data, updateData, resetData, isLoading }}>
      {isLoading ? (
        <div className="w-full h-screen bg-[#0a0a0a] flex items-center justify-center font-mono text-zinc-500 text-sm">
          <div className="flex items-center gap-3">
             <span className="text-orange-400 animate-pulse">Establishing connection to DB...</span>
          </div>
        </div>
      ) : children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within DataProvider');
  return context;
}
