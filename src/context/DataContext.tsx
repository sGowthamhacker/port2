import React, { createContext, useContext, useState, useEffect } from 'react';
import * as defaultData from '../data';
import { supabase, isSupabaseConfigured } from '../supabase';

export type PortfolioData = typeof defaultData;

interface DataContextType {
  data: PortfolioData;
  updateData: (newData: PortfolioData) => Promise<void>;
  resetData: () => Promise<void>;
  isLoading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const normalizePortfolioData = (raw: any): PortfolioData => {
  if (!raw || typeof raw !== 'object') return { ...defaultData };
  
  return {
    ...defaultData,
    ...raw,
    dashboardInfo: {
      ...defaultData.dashboardInfo,
      ...(raw.dashboardInfo || {})
    },
    dashboardStats: Array.isArray(raw.dashboardStats)
      ? raw.dashboardStats 
      : defaultData.dashboardStats,
    aboutInfo: {
      ...defaultData.aboutInfo,
      ...(raw.aboutInfo || {})
    },
    contactInfo: {
      ...defaultData.contactInfo,
      ...(raw.contactInfo || {})
    },
    socialLinks: Array.isArray(raw.socialLinks)
      ? raw.socialLinks
      : defaultData.socialLinks,
    projects: Array.isArray(raw.projects)
      ? raw.projects
      : defaultData.projects,
    skills: Array.isArray(raw.skills)
      ? raw.skills
      : defaultData.skills,
    certs: Array.isArray(raw.certs)
      ? raw.certs
      : defaultData.certs,
    techStack: Array.isArray(raw.techStack)
      ? raw.techStack
      : defaultData.techStack,
    educationList: Array.isArray(raw.educationList)
      ? raw.educationList
      : defaultData.educationList,
    experience: Array.isArray(raw.experience)
      ? raw.experience
      : defaultData.experience,
    experiences: Array.isArray(raw.experiences)
      ? raw.experiences
      : defaultData.experiences,
    findings: Array.isArray(raw.findings)
      ? raw.findings
      : defaultData.findings,
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements
      : defaultData.achievements,
    skillPositions: Array.isArray(raw.skillPositions)
      ? raw.skillPositions
      : defaultData.skillPositions,
    posts: Array.isArray(raw.posts)
      ? raw.posts
      : defaultData.posts
  };
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('portfolioData') : null;
    if (saved) {
      try {
        return normalizePortfolioData(JSON.parse(saved));
      } catch (e) {
        return { ...defaultData };
      }
    }
    return { ...defaultData };
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSupabaseData = async () => {
      try {
        if (!isSupabaseConfigured) {
          throw new Error('Supabase not configured');
        }
        const { data: row, error } = await supabase
          .from('portfolio')
          .select('content')
          .eq('id', 1)
          .single();
        
        if (error || !row) {
          console.log('No data found in Supabase (or error), falling back to localStorage.', error?.message);
          const saved = localStorage.getItem('portfolioData');
          if (saved) {
            const parsed = JSON.parse(saved);
            const normalized = normalizePortfolioData(parsed);
            setData(normalized);
          }
        } else if (row && row.content) {
          const normalized = normalizePortfolioData(row.content);
          setData(normalized);
          // Sync local storage backup
          localStorage.setItem('portfolioData', JSON.stringify(normalized));
        }
      } catch (e) {
        console.error('Failed to fetch from supabase', e);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchSupabaseData();
  }, []);

  const updateData = async (newData: PortfolioData) => {
    const normalized = normalizePortfolioData(newData);
    setData(normalized);
    localStorage.setItem('portfolioData', JSON.stringify(normalized));
    
    const { error } = await supabase
      .from('portfolio')
      .upsert({ id: 1, content: normalized });
      
    if (error) {
      console.error('Error saving to supabase', error);
      throw new Error(error.message);
    }
  };

  const resetData = async () => {
    const freshDefault = normalizePortfolioData(JSON.parse(JSON.stringify(defaultData)));
    setData(freshDefault);
    localStorage.setItem('portfolioData', JSON.stringify(freshDefault));

    const { error } = await supabase
      .from('portfolio')
      .upsert({ id: 1, content: freshDefault });

    if (error) {
      console.error('Error resetting database to defaults in Supabase:', error);
      throw new Error(error.message);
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

