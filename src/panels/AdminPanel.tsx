import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useHistoryModal } from '../hooks/useHistoryModal';
import { useData } from '../context/DataContext';
import * as defaultData from '../data';
import { 
  Copy, 
  Check, 
  Upload, 
  Plus, 
  Trash2, 
  Save, 
  Lock, 
  Sliders, 
  User, 
  GraduationCap, 
  Zap, 
  Cpu, 
  FolderGit2, 
  Briefcase, 
  Search,
  ShieldAlert, 
  ShieldCheck,
  Award, 
  BookOpen, 
  Mail, 
  Code,
  Sparkles,
  Info,
  RotateCcw,
  FileText,
  AlertTriangle,
  RefreshCw,
  X,
  Inbox,
  Calendar,
  Columns,
  Maximize2,
  ArrowUp,
  ArrowDown,
  ArrowLeft
} from 'lucide-react';

// Lightweight pure-JS YAML stringifier & parser for portfolio data
function convertJsonToYaml(obj: any, indent = 0): string {
  const pad = ' '.repeat(indent);
  if (obj === null || obj === undefined) return 'null';
  if (typeof obj === 'boolean' || typeof obj === 'number') return String(obj);
  if (typeof obj === 'string') {
    if (obj.includes('\n')) {
      const lines = obj.split('\n').map(l => `${pad}  ${l}`).join('\n');
      return `|\n${lines}`;
    }
    if (obj.includes(':') || obj.includes('#') || obj.includes('"') || obj.includes("'") || obj.startsWith('@') || obj.startsWith('{') || obj.startsWith('[')) {
      return JSON.stringify(obj);
    }
    return obj;
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) return '[]';
    return obj
      .map(item => {
        if (typeof item === 'object' && item !== null) {
          const innerYaml = convertJsonToYaml(item, indent + 2).trimStart();
          return `${pad}- ${innerYaml}`;
        }
        return `${pad}- ${convertJsonToYaml(item, indent + 2)}`;
      })
      .join('\n');
  }
  if (typeof obj === 'object') {
    const keys = Object.keys(obj);
    if (keys.length === 0) return '{}';
    return keys
      .map(key => {
        const val = obj[key];
        if (val === null || val === undefined) return `${pad}${key}: ~`;
        if (typeof val === 'object' && val !== null) {
          if (Array.isArray(val) && val.length === 0) return `${pad}${key}: []`;
          if (!Array.isArray(val) && Object.keys(val).length === 0) return `${pad}${key}: {}`;
          return `${pad}${key}:\n${convertJsonToYaml(val, indent + 2)}`;
        }
        return `${pad}${key}: ${convertJsonToYaml(val, indent)}`;
      })
      .join('\n');
  }
  return String(obj);
}

function parseSimpleYaml(yamlStr: string): any {
  // Simple YAML line-by-line parser suitable for portfolio configs
  // Falls back to JSON parse if formatted as JSON
  const trimmed = yamlStr.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return JSON.parse(trimmed);
  }
  
  const lines = yamlStr.split('\n');
  const root: any = {};
  const stack: { indent: number; obj: any; key?: string; isArray?: boolean }[] = [
    { indent: -1, obj: root }
  ];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

    const indent = rawLine.search(/\S/);
    const line = rawLine.trim();

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }

    const currentParent = stack[stack.length - 1];

    if (line.startsWith('- ')) {
      // List item
      const itemContent = line.slice(2).trim();
      if (!Array.isArray(currentParent.obj)) {
        // Parent was an object or placeholder, ensure it has array or replace
        continue;
      }
      if (itemContent.includes(':')) {
        const [k, ...vParts] = itemContent.split(':');
        const v = vParts.join(':').trim();
        const newObj: any = {};
        if (v) {
          newObj[k.trim()] = parseYamlValue(v);
        }
        currentParent.obj.push(newObj);
        stack.push({ indent, obj: newObj });
      } else {
        currentParent.obj.push(parseYamlValue(itemContent));
      }
    } else if (line.includes(':')) {
      const colonIdx = line.indexOf(':');
      const key = line.slice(0, colonIdx).trim();
      const valStr = line.slice(colonIdx + 1).trim();

      if (!valStr || valStr === '|' || valStr === '>-') {
        // Could be start of object or array or multiline string
        let nextLine = lines[i + 1];
        let nextIndent = nextLine ? nextLine.search(/\S/) : -1;
        let isArr = nextLine ? nextLine.trim().startsWith('- ') : false;

        if (valStr === '|' || valStr === '>-') {
          // Multiline string
          let strAcc = [];
          i++;
          while (i < lines.length && (lines[i].search(/\S/) > indent || !lines[i].trim())) {
            strAcc.push(lines[i].trim());
            i++;
          }
          i--;
          currentParent.obj[key] = strAcc.join('\n');
        } else {
          const newChild: any = isArr ? [] : {};
          currentParent.obj[key] = newChild;
          stack.push({ indent, obj: newChild, key, isArray: isArr });
        }
      } else {
        currentParent.obj[key] = parseYamlValue(valStr);
      }
    }
  }

  return root;
}

function parseYamlValue(val: string): any {
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (val === 'null' || val === '~') return null;
  if (val === '[]') return [];
  if (val === '{}') return {};
  if (!isNaN(Number(val)) && !val.startsWith('0x') && val !== '') return Number(val);
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    return val.slice(1, -1);
  }
  return val;
}

const ADMIN_TOKEN_STORAGE_KEY = 'admin_session_token';

function getStoredAdminToken(): string | null {
  try {
    const token = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    return token && token.trim().length > 0 ? token.trim() : null;
  } catch {
    return null;
  }
}

function saveStoredAdminToken(token: string) {
  try {
    localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function clearStoredAdminToken() {
  try {
    localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function AdminPanel() {
  const { data, updateData, resetData } = useData();
  const [isAuth, setIsAuth] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'login'>('loading');
  const [pwd, setPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [authErr, setAuthErr] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);

  const [localData, setLocalData] = useState(data);
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('admin_activeTab') || 'dashboard';
  });
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [resetStatus, setResetStatus] = useState<'idle' | 'resetting' | 'success' | 'error'>('idle');
  const [showResetModal, setShowResetModal] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [yamlText, setYamlText] = useState('');
  const [copied, setCopied] = useState(false);
  const [editorViewMode, setEditorViewMode] = useState<'split' | 'yaml-only' | 'json-only'>('split');
  const [contactsList, setContactsList] = useState<any[]>([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null);
  useHistoryModal({ isOpen: !!selectedMessage, setIsOpen: (open) => !open && setSelectedMessage(null), modalName: "adminMessage" });
  const [searchTerms, setSearchTerms] = useState<Record<string, string>>({});
  const [arrayPages, setArrayPages] = useState<Record<string, number>>({});

  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean; title: string; message: string; onConfirm: () => void; isDestructive?: boolean; confirmText?: string;}>({ isOpen: false, title: '', message: '', onConfirm: () => {} });
  const [alertDialog, setAlertDialog] = useState<{isOpen: boolean; title: string; message: string;}>({ isOpen: false, title: '', message: '' });

  const customConfirm = (title: string, message: string, onConfirm: () => void, isDestructive = true, confirmText = "Confirm") => {
    setConfirmDialog({ isOpen: true, title, message, onConfirm, isDestructive, confirmText });
  };
  
  const customAlert = (title: string, message: string) => {
    setAlertDialog({ isOpen: true, title, message });
  };


  const handleSearchChange = (category: string, value: string) => {
    setSearchTerms(prev => ({ ...prev, [category]: value }));
    setArrayPages(prev => ({ ...prev, [category]: 1 }));
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  const loadCaptcha = async () => {
    setCaptchaLoading(true);
    try {
      const res = await fetch('/api/admin/captcha', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (
        res.ok &&
        typeof json?.challengeToken === 'string' &&
        typeof json?.imageBase64 === 'string' &&
        /^[A-Za-z0-9+/=]+$/.test(json.imageBase64)
      ) {
        setCaptchaToken(json.challengeToken);
        setCaptchaImage(json.imageBase64);
        setCaptchaAnswer('');
      }
    } catch {
      // Ignore transient network errors; user can click refresh
    } finally {
      setCaptchaLoading(false);
    }
  };

  const expireLocalSession = (message = '', nextMode: 'login' | 'unclaimed' = 'login') => {
    clearStoredAdminToken();
    setAdminToken(null);
    setSessionExpiresAt(null);
    setIsAuth(false);
    setAuthMode(nextMode);
    setContactsList([]);
    setSelectedMessage(null);
    setPwd('');
    setConfirmPwd('');
    setCaptchaAnswer('');
    setAuthErr(message);
  };

  const handleAuthFailure = (err: any) => {
    const isUnauthorized =
      err?.status === 401 ||
      (typeof err?.message === 'string' && err.message.toLowerCase().includes('unauthorized'));
    if (isUnauthorized) {
      expireLocalSession('ERR: 30-minute security session expired. Please re-authenticate.');
      return true;
    }
    return false;
  };

  useEffect(() => {
    let active = true;
    const checkStatusAndSession = async () => {
      const savedToken = getStoredAdminToken();
      let hadExpiredSavedToken = false;
      if (savedToken) {
        try {
          const verifyRes = await fetch('/api/admin/verify', {
            headers: { Authorization: `Bearer ${savedToken}` }
          });
          if (verifyRes.ok) {
            const verifyJson = await verifyRes.json().catch(() => ({}));
            if (active && verifyJson?.authenticated) {
              const expMs =
                typeof verifyJson.expiresAt === 'number'
                  ? verifyJson.expiresAt
                  : Date.now() + 30 * 60 * 1000;
              setAdminToken(savedToken);
              setSessionExpiresAt(expMs);
              setIsAuth(true);
              setAuthMode('login');
              return;
            }
          } else if (verifyRes.status === 401 || verifyRes.status === 403) {
            clearStoredAdminToken();
            hadExpiredSavedToken = true;
          }
        } catch {
          // Network error during verification; fall through to status check
        }
      }

      try {
        const res = await fetch('/api/admin/status');
        if (res.ok) {
          const json = await res.json();
          if (active) {
            if (hadExpiredSavedToken && json.configured) {
              setAuthErr('ERR: 30-minute security session expired. Please re-authenticate.');
            }
            setAuthMode(json.configured ? 'login' : 'unclaimed');
            return;
          }
        }
      } catch {
        // Fallback to login prompt on network error
      }
      if (active) setAuthMode('login');
    };
    checkStatusAndSession();

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === ADMIN_TOKEN_STORAGE_KEY && !e.newValue) {
        expireLocalSession('');
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => {
      active = false;
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  useEffect(() => {
    if (!isAuth || !sessionExpiresAt) return;

    const triggerExpiry = () => {
      expireLocalSession('ERR: 30-minute security session expired. Please re-authenticate.');
    };

    const remainingMs = sessionExpiresAt - Date.now();
    if (remainingMs <= 0) {
      triggerExpiry();
      return;
    }

    const timer = window.setTimeout(triggerExpiry, remainingMs);
    const checkOnResume = () => {
      if (document.visibilityState === 'visible' && Date.now() >= sessionExpiresAt) {
        triggerExpiry();
      }
    };
    document.addEventListener('visibilitychange', checkOnResume);
    window.addEventListener('focus', checkOnResume);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkOnResume);
      window.removeEventListener('focus', checkOnResume);
    };
  }, [isAuth, sessionExpiresAt]);

  useEffect(() => {
    if (!isAuth && authMode !== 'loading') {
      loadCaptcha();
    }
  }, [isAuth, authMode]);

  const fetchContacts = async (tokenOverride?: string) => {
    const token = tokenOverride || adminToken;
    if (!token) return;
    setIsLoadingContacts(true);
    try {
      const res = await fetch('/api/admin/contacts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        expireLocalSession('ERR: Session locked or expired. Please sign in again.');
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setContactsList(Array.isArray(json.contacts) ? json.contacts : []);
      }
    } catch (err) {
      console.warn('Contacts fetch error:', err);
    } finally {
      setIsLoadingContacts(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/contacts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.status === 401) {
        expireLocalSession('ERR: Session locked or expired. Please sign in again.');
        return;
      }
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        customAlert('Delete Error', errJson.error || 'Failed to delete inquiry.');
        return;
      }
      setContactsList((prev) => prev.filter((c) => c.id !== id));
      if (selectedMessage?.id === id) {
        setSelectedMessage(null);
      }
    } catch (err) {
      console.warn('Delete contact error:', err);
    }
  };

  useEffect(() => {
    if (isAuth && adminToken) {
      fetchContacts(adminToken);
    }
  }, [isAuth, adminToken]);

  // Keep localData in sync if external data context changes and we haven't modified it
  useEffect(() => {
    setLocalData(data);
  }, [data]);

  // Keep JSON and YAML text synced if we modify localData
  useEffect(() => {
    setJsonText(JSON.stringify(localData, null, 2));
    try {
      setYamlText(convertJsonToYaml(localData));
    } catch {
      // ignore
    }
  }, [localData]);

  const [copiedType, setCopiedType] = useState<'json' | 'yaml' | null>(null);

  const handleCopyJson = () => {
    navigator.clipboard.writeText(jsonText);
    setCopiedType('json');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyYaml = () => {
    navigator.clipboard.writeText(yamlText);
    setCopiedType('yaml');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleApplyYaml = () => {
    try {
      const parsed = parseSimpleYaml(yamlText);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...localData, ...parsed };
        setLocalData(merged);
        setJsonText(JSON.stringify(merged, null, 2));
        customAlert("Message", 'YAML parsed and applied to memory successfully! Click "Save Changes" to commit to Database.');
      }
    } catch (err: any) {
      customAlert("Message", `YAML Parse Error: ${err.message || 'Invalid YAML format'}`);
    }
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...localData, ...parsed };
        setLocalData(merged);
        setYamlText(convertJsonToYaml(merged));
        customAlert("Message", 'JSON parsed and applied to memory successfully! Click "Save Changes" to commit to Database.');
      }
    } catch (err: any) {
      customAlert("Message", `JSON Parse Error: ${err.message || 'Invalid JSON format'}`);
    }
  };

  const [loadingAuth, setLoadingAuth] = useState(false);

  const handleClaim = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pwd.trim().length < 8) {
      setAuthErr('ERR: Passphrase must be at least 8 characters');
      return;
    }
    if (pwd !== confirmPwd) {
      setAuthErr('ERR: Passphrases do not match');
      return;
    }
    if (!captchaToken || !captchaAnswer.trim()) {
      setAuthErr('ERR: Please enter the CAPTCHA verification code');
      return;
    }
    setLoadingAuth(true);
    setAuthErr('');

    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: pwd,
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.token) {
        setAuthErr(`ERR: ${json.error || 'Failed to set admin passphrase'}`);
        loadCaptcha();
        return;
      }
      saveStoredAdminToken(json.token);
      setAdminToken(json.token);
      setSessionExpiresAt(
        typeof json.expiresAt === 'number' ? json.expiresAt : Date.now() + 30 * 60 * 1000
      );
      setIsAuth(true);
      setAuthMode('login');
      setPwd('');
      setConfirmPwd('');
      setCaptchaAnswer('');
      setAuthErr('');
    } catch {
      setAuthErr('ERR: Network error while claiming admin access');
      loadCaptcha();
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pwd.trim()) {
      setAuthErr('ERR: Please enter passphrase');
      return;
    }
    if (!captchaToken || !captchaAnswer.trim()) {
      setAuthErr('ERR: Please enter the CAPTCHA verification code');
      return;
    }
    setLoadingAuth(true);
    setAuthErr('');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: pwd,
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
        })
      });
      const json = await res.json().catch(() => ({}));
      if (json.unclaimed) {
        setAuthMode('unclaimed');
        setAuthErr('');
        loadCaptcha();
        return;
      }
      if (!res.ok || !json.token) {
        setAuthErr(`ERR: ${json.error || 'Invalid Passphrase'}`);
        loadCaptcha();
        return;
      }
      saveStoredAdminToken(json.token);
      setAdminToken(json.token);
      setSessionExpiresAt(
        typeof json.expiresAt === 'number' ? json.expiresAt : Date.now() + 30 * 60 * 1000
      );
      setIsAuth(true);
      setAuthMode('login');
      setPwd('');
      setCaptchaAnswer('');
      setAuthErr('');
    } catch {
      setAuthErr('ERR: Network error during authentication');
      loadCaptcha();
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleLogout = async () => {
    const tokenToRevoke = adminToken || getStoredAdminToken();
    if (tokenToRevoke) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` }
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    expireLocalSession('', 'login');
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      const dataToSave = activeTab === 'advanced' ? JSON.parse(jsonText) : localData;
      await updateData(dataToSave, adminToken || undefined);
      if (activeTab === 'advanced') setLocalData(dataToSave);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch (e: any) {
      setSaveStatus('error');
      if (handleAuthFailure(e)) return;
      customAlert("Message", 'Save Error: ' + e.message);
    }
  };

  const handleResetAllData = async () => {
    setResetStatus('resetting');
    try {
      await resetData(adminToken || undefined);
      setLocalData(defaultData);
      setJsonText(JSON.stringify(defaultData, null, 2));
      setResetStatus('success');
      setShowResetModal(false);
      setTimeout(() => setResetStatus('idle'), 3000);
    } catch (e: any) {
      setResetStatus('error');
      if (handleAuthFailure(e)) return;
      customAlert("Message", 'Reset Error: ' + e.message);
    }
  };

  const handleArrayChange = (category: string, index: number, field: string | null, value: any) => {
    const newData = { ...localData } as any;
    if (!newData[category]) newData[category] = [];
    const updatedArray = [...newData[category]];
    if (field === null) {
      updatedArray[index] = value;
    } else {
      updatedArray[index] = { ...updatedArray[index], [field]: value };
    }
    newData[category] = updatedArray;
    setLocalData(newData);
    updateData(newData, adminToken || undefined).catch(handleAuthFailure);
  };

  const handleObjectChange = (category: string, field: string, value: any) => {
    const newData = { ...localData } as any;
    newData[category] = { ...(newData[category] || {}), [field]: value };
    setLocalData(newData);
    updateData(newData, adminToken || undefined).catch(handleAuthFailure);
  };

  const handleAddItem = (category: string, template: any) => {
    const newData = { ...localData } as any;
    const currentList = newData[category] || [];
    newData[category] = [JSON.parse(JSON.stringify(template)), ...currentList];
    setLocalData(newData);
    updateData(newData, adminToken || undefined).catch(handleAuthFailure);
  };

  const handleRemoveItem = (category: string, index: number) => {
    customConfirm('Delete Item', 'Are you sure you want to delete this item?', () => {
      const newData = { ...localData } as any;
      newData[category] = (newData[category] || []).filter((_: any, i: number) => i !== index);
      setLocalData(newData);
      updateData(newData, adminToken || undefined).catch(handleAuthFailure);
    });
  };

  const handleMoveItem = (category: string, index: number, direction: 'up' | 'down') => {
    const newData = { ...localData } as any;
    const array = [...(newData[category] || [])];
    
    if (direction === 'up' && index > 0) {
      const temp = array[index - 1];
      array[index - 1] = array[index];
      array[index] = temp;
    } else if (direction === 'down' && index < array.length - 1) {
      const temp = array[index + 1];
      array[index + 1] = array[index];
      array[index] = temp;
    } else {
      return;
    }
    
    newData[category] = array;
    setLocalData(newData);
    updateData(newData, adminToken || undefined).catch(handleAuthFailure);
  };

  const tabCategoryMap: Record<string, string[]> = {
    dashboard: ['dashboardInfo', 'dashboardStats'],
    about: ['aboutInfo', 'achievements'],
    education: ['educationList', 'experience'],
    skills: ['skillPositions', 'skills'],
    tech: ['techStack'],
    projects: ['projects'],
    experience: ['experiences'],
    findings: ['findings'],
    certs: ['certs'],
    blog: ['posts'],
    contact: ['contactInfo'],
  };

  const handleResetCategory = (category: string) => {
    customConfirm('Reset Section', `Are you sure you want to reset all data in ${category} to default? This will overwrite your changes.`, () => {
      const newData = { ...localData } as any;
      newData[category] = JSON.parse(JSON.stringify((defaultData as any)[category] || []));
      setLocalData(newData);
      updateData(newData, adminToken || undefined).catch(handleAuthFailure);
    });
  };

  const handleClearCategory = (category: string) => {
    customConfirm('Clear Section', `Are you sure you want to completely clear the ${category} section?`, () => {
      const newData = { ...localData } as any;
      if (Array.isArray(newData[category])) {
        newData[category] = [];
      } else if (typeof newData[category] === 'object' && newData[category] !== null) {
        const blankObj: any = {};
        Object.keys(newData[category]).forEach(k => {
          blankObj[k] = typeof newData[category][k] === 'number' ? 0 : '';
        });
        newData[category] = blankObj;
      }
      setLocalData(newData);
      updateData(newData, adminToken || undefined).catch(handleAuthFailure);
    });
  };

  const handleResetCurrentTab = (tabId: string) => {
    customConfirm('Reset Tab', `Are you sure you want to reset the entire "${tabId}" tab to defaults? This will overwrite your changes.`, () => {
      const cats = tabCategoryMap[tabId];
      if (!cats) return;
      const newData = { ...localData } as any;
      cats.forEach(c => {
        newData[c] = JSON.parse(JSON.stringify((defaultData as any)[c] || []));
      });
      setLocalData(newData);
      updateData(newData, adminToken || undefined).catch(handleAuthFailure);
    });
  };

  const handleClearCurrentTab = (tabId: string) => {
    customConfirm('Clear Tab', `Are you sure you want to clear all data in the "${tabId}" section?`, () => {
      const cats = tabCategoryMap[tabId];
      if (!cats) return;
      const newData = { ...localData } as any;
      cats.forEach(c => {
        if (Array.isArray(newData[c])) {
          newData[c] = [];
        } else if (typeof newData[c] === 'object' && newData[c] !== null) {
          const blankObj: any = {};
          Object.keys(newData[c]).forEach(k => {
            blankObj[k] = typeof newData[c][k] === 'number' ? 0 : '';
          });
          newData[c] = blankObj;
        }
      });
      setLocalData(newData);
      updateData(newData, adminToken || undefined).catch(handleAuthFailure);
    });
  };

  // Generic Field Renderer
  const renderField = (val: any, onChange: (v: any) => void, label: string, category?: string) => {
    const isTextArea = typeof val === 'string' && (
      val.length > 55 || 
      label === 'intro' || 
      label === 'bio' || 
      label === 'req' || 
      label === 'res' || 
      label === 'detail' || 
      label === 'excerpt' || 
      label === 'desc' ||
      label === 'description' ||
      label === 'content' ||
      label === 'threatSummary' ||
      label === 'pocRequest' ||
      label === 'pocResponse' ||
      label === 'remediation'
    );
    const isImageField = label.toLowerCase().includes('image') || label.toLowerCase().includes('avatar') || label.toLowerCase().includes('icon');
    const isFileField = label.toLowerCase().includes('resume') || label.toLowerCase().includes('document');
    
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        // Prevent huge files (limit to ~5MB)
        if (file.size > 5 * 1024 * 1024) {
          customAlert("Message", "File is too large! Please upload a file smaller than 5MB.");
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          onChange(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    };

    const uploadControl = (isImageField || isFileField) && (
      <div className="mt-2 flex items-center justify-between gap-2">
        {val && typeof val === 'string' && val.startsWith('data:') && (
          <span className="text-[10px] font-mono text-emerald-400">✓ Base64 {isImageField ? 'Image' : 'File'} Loaded</span>
        )}
        <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-orange-500/20 border border-zinc-700 hover:border-orange-500/40 rounded text-[10px] font-mono text-zinc-300 hover:text-orange-400 transition-colors ml-auto">
          <Upload size={12} />
          <span>UPLOAD {isImageField ? 'IMAGE' : 'FILE'}</span>
          <input type="file" accept={isImageField ? "image/*" : ".pdf,.doc,.docx"} className="hidden" onChange={handleFileUpload} />
        </label>
      </div>
    );

    // Quick Markup Insert Helper for Rich Text / Markdown Fields
    const isRichContentField = label === 'content' || label === 'detail' || label === 'remediation' || label === 'threatSummary' || label === 'res' || label === 'response';
    const insertMarkupSnippet = (snippet: string) => {
      const currentVal = val || '';
      onChange(currentVal ? `${currentVal}\n\n${snippet}` : snippet);
    };

    const markupToolbar = isRichContentField && (
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pb-1">
        <span className="text-[9px] font-mono text-zinc-500 uppercase mr-1">Insert Markup:</span>
        <button
          type="button"
          onClick={() => insertMarkupSnippet('### Section Heading\nDetailed vulnerability analysis and technical context.')}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          + Heading
        </button>
        <button
          type="button"
          onClick={() => insertMarkupSnippet('* **Step 1:** Intercept request payload\n* **Step 2:** Tamper authorization header\n* **Step 3:** Verify 200 OK differential')}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          + Bullet List
        </button>
        <button
          type="button"
          onClick={() => insertMarkupSnippet('```http\nPOST /api/v1/resource HTTP/2\nHost: target.app\nAuthorization: Bearer <TOKEN>\n```')}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          + Code Block
        </button>
        <button
          type="button"
          onClick={() => insertMarkupSnippet('![Description of Image or GIF](https://your-image-url-here.gif)')}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          + Image/GIF
        </button>
        <button
          type="button"
          onClick={() => insertMarkupSnippet('[Link Text](https://example.com)')}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          + Link
        </button>
        <button
          type="button"
          onClick={() => insertMarkupSnippet('`inline_token_parameter`')}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          + Inline Code
        </button>
      </div>
    );

    // Color Scheme Selector for Theme Colors
    const colorSchemeOptions = label === 'colorScheme' ? [
      { id: 'orange', label: 'Burp Orange', class: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
      { id: 'emerald', label: 'Terminal Green', class: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' },
      { id: 'sky', label: 'Protocol Cyan', class: 'bg-sky-500/20 text-sky-400 border-sky-500/40' },
      { id: 'red', label: 'Critical Red', class: 'bg-red-500/20 text-red-400 border-red-500/40' },
      { id: 'purple', label: 'Exploit Purple', class: 'bg-purple-500/20 text-purple-400 border-purple-500/40' }
    ] : null;

    const colorSchemeControl = colorSchemeOptions && (
      <div className="mt-2 flex flex-wrap gap-2">
        {colorSchemeOptions.map(opt => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-2.5 py-1 rounded text-[10px] font-mono border transition-all flex items-center gap-1.5 ${
              val === opt.id ? `${opt.class} font-bold ring-1 ring-orange-500` : 'bg-zinc-950 text-zinc-500 border-zinc-800 hover:text-zinc-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${opt.id === 'orange' ? 'bg-orange-400' : opt.id === 'emerald' ? 'bg-emerald-400' : opt.id === 'sky' ? 'bg-sky-400' : opt.id === 'red' ? 'bg-red-400' : 'bg-purple-400'}`} />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    );

    // Placement / Side selector for Education and Diff items
    const sideOptions = label === 'side' ? [
      { id: 'left', label: 'Left Side (profile.old.yaml / Red)', icon: '←', color: 'bg-red-500/20 text-red-400 border-red-500/40' },
      { id: 'both', label: 'Both Sides (Synced / Shared)', icon: '⇄', color: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
      { id: 'right', label: 'Right Side (profile.new.yaml / Green)', icon: '→', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' }
    ] : null;

    const sideControl = sideOptions && (
      <div className="mt-2 flex flex-wrap gap-2">
        {sideOptions.map(opt => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-3 py-1.5 rounded text-[11px] font-mono border transition-all flex items-center gap-1.5 cursor-pointer ${
              (val || 'both') === opt.id ? `${opt.color} font-bold ring-1 ring-orange-500` : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
          >
            <span className="font-bold">{opt.icon}</span>
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    );
    
    // Date Formatter Helper
    const isDateField = label.toLowerCase() === 'date';
    const dateControl = isDateField && (
      <div className="mt-2 flex gap-2 items-center">
        <button
          type="button"
          onClick={() => {
            const d = new Date();
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            onChange(`${d.getDate()}-${months[d.getMonth()]}-${d.getFullYear()}`);
          }}
          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-orange-500/40 text-[9.5px] font-mono text-zinc-400 hover:text-orange-400 transition-colors"
        >
          📅 Set Today
        </button>
        <label className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 hover:border-orange-500/40 focus-within:border-orange-500/40 transition-colors cursor-pointer">
          <span className="text-[9.5px] font-mono text-zinc-500">Pick Date:</span>
          <input 
            type="date" 
            className="bg-transparent text-[10px] text-zinc-300 font-mono outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:invert-[0.8] [&::-webkit-calendar-picker-indicator]:opacity-70 hover:[&::-webkit-calendar-picker-indicator]:opacity-100" 
            onClick={(e) => {
              try { e.currentTarget.showPicker(); } catch (err) {}
            }}
            onChange={(e) => {
              const v = e.target.value; 
              if (v) {
                const [y, m, d] = v.split('-');
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                onChange(`${parseInt(d, 10)}-${months[parseInt(m, 10) - 1]}-${y}`);
              }
            }}
          />
        </label>
      </div>
    );
    
    const ratingPresets = (label === 'rating' || label === 'exp') 
      ? ["Critical", "High", "Medium", "Mastered", "Comfortable", "Better", "Adjust", "Am Strong", "Am Good"] 
      : (label === 'sev' || label === 'severity')
      ? ["Critical", "High", "Medium", "Low", "Info"] 
      : label === 'status' && !label.includes('dashboard')
      ? ["200 OK", "200 Verified", "200 Active", "201 Created", "302 Found", "403 Forbidden", "404 Not Found"]
      : null;

    const ratingControl = ratingPresets && (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {ratingPresets.map(preset => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className={`px-2 py-0.5 rounded text-[9.5px] font-mono border transition-all ${
              val === preset 
                ? 'bg-orange-500/20 text-orange-400 border-orange-500/50 font-bold' 
                : 'bg-zinc-950 text-zinc-500 border-zinc-800 hover:text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700'
            }`}
          >
            {preset}
          </button>
        ))}
      </div>
    );

    // Array of strings (e.g. description bullets or tags)
    if (Array.isArray(val)) {
      return (
        <div className="flex flex-col gap-1.5">
          <textarea
            value={val.join('\n')}
            onChange={(e) => onChange(e.target.value.split('\n'))}
            placeholder="Enter one item per line..."
            className="w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded p-2.5 text-xs font-mono text-zinc-200 outline-none min-h-[90px] leading-relaxed"
          />
          <span className="text-[9.5px] font-mono text-zinc-500">Enter each item/tag on a new line (leave a blank line for a gap)</span>
        </div>
      );
    } else if (typeof val === 'number') {
      return (
        <div className="flex flex-col">
          <input
            type="number"
            value={val}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded p-2.5 text-xs font-mono text-zinc-200 outline-none"
          />
        </div>
      );
    } else if (typeof val === 'boolean') {
      return (
        <div className="flex flex-col">
          <label className="flex items-center gap-2 cursor-pointer mt-1">
            <input
              type="checkbox"
              checked={val}
              onChange={(e) => onChange(e.target.checked)}
              className="w-4 h-4 rounded bg-zinc-950 border-zinc-800 text-orange-500 focus:ring-orange-500/20"
            />
            <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-widest">{val ? 'Enabled / True' : 'Disabled / False'}</span>
          </label>
        </div>
      );
    } else if (isTextArea) {
      return (
        <div className="flex flex-col">
          <textarea
            value={val || ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded p-2.5 text-xs font-mono text-zinc-200 outline-none min-h-[110px] leading-relaxed"
          />
          {uploadControl}
          {markupToolbar}
        </div>
      );
    } else {
      const showTechSuggest = category === 'techStack' && label === 'name';
      const TECH_SUGGESTIONS = [
        'react', 'nodejs', 'typescript', 'python', 'javascript', 'java',
        'go', 'docker', 'kubernetes', 'amazonwebservices', 'linux',
        'postgresql', 'mongodb', 'git', 'github', 'bash', 'c', 'cplusplus', 'csharp',
        'vuejs', 'angularjs', 'tailwindcss', 'figma', 'firebase', 'apple', 'android', 'windows8', 'ubuntu', 'openai', 'supabase', 'emailjs', 'antigravity', 'zap'
      ];
      
      const valStr = String(val || '');
      const filteredSuggestions = showTechSuggest && valStr 
        ? TECH_SUGGESTIONS.filter(t => t.includes(valStr.toLowerCase()) && t !== valStr.toLowerCase())
        : [];

      return (
        <div className="flex flex-col relative group/input">
          <input
            type="text"
            value={val || ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded p-2.5 text-xs font-mono text-zinc-200 outline-none relative z-10"
          />
          {filteredSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl z-[100] max-h-40 overflow-y-auto hidden group-focus-within/input:block">
              {filteredSuggestions.map((sug, idx) => (
                <div 
                  key={idx}
                  onMouseDown={(e) => {
                    e.preventDefault(); // Prevent input from losing focus immediately
                    onChange(sug);
                  }}
                  className="px-3 py-2 text-xs font-mono text-zinc-300 hover:bg-zinc-800 hover:text-orange-400 cursor-pointer border-b border-zinc-800/50 last:border-0"
                >
                  {sug}
                </div>
              ))}
            </div>
          )}
          {uploadControl}
          {ratingControl}
          {colorSchemeControl}
          {sideControl}
          {dateControl}
        </div>
      );
    }
  };

  const renderObjectEditor = (category: string, title?: string) => {
    const obj = (localData as any)[category] || {};
    return (
      <div className="p-5 border border-zinc-800 bg-zinc-900/50 rounded-lg mb-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-orange-400" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-orange-400">
              {title || category}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleResetCategory(category)}
              className="text-zinc-400 hover:text-orange-400 text-[10.5px] font-mono py-1 px-2.5 border border-zinc-800 hover:border-orange-500/40 rounded bg-zinc-950 hover:bg-zinc-800 transition-all flex items-center gap-1 cursor-pointer"
              title={`Restore default values for ${title || category}`}
            >
              <RotateCcw size={11} className="text-orange-400" />
              <span>Reset Section</span>
            </button>
            <button
              type="button"
              onClick={() => handleClearCategory(category)}
              className="text-zinc-400 hover:text-red-400 text-[10.5px] font-mono py-1 px-2.5 border border-zinc-800 hover:border-red-500/40 rounded bg-zinc-950 hover:bg-red-500/10 transition-all flex items-center gap-1 cursor-pointer"
              title={`Clear all fields in ${title || category}`}
            >
              <Trash2 size={11} />
              <span>Clear Section</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.keys(obj).map(key => (
            <div key={key} className={(typeof obj[key] === 'string' && obj[key].length > 55) || Array.isArray(obj[key]) ? 'md:col-span-2' : ''}>
              <label className="block font-mono text-[10px] text-zinc-400 uppercase tracking-widest mb-1.5">
                {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
              </label>
              {renderField(obj[key], (v) => handleObjectChange(category, key, v), key)}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderArrayEditor = (category: string, template: any, title?: string, isSimpleStringArray: boolean = false) => {
    const items = (localData as any)[category] || [];
    const searchTerm = searchTerms[category] || '';
    const filteredItems = items.filter((item: any) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      if (isSimpleStringArray) return String(item).toLowerCase().includes(term);
      return Object.values(item).some(val => String(val).toLowerCase().includes(term));
    });

    const ITEMS_PER_PAGE = 10;
    const currentPage = arrayPages[category] || 1;
    const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE) || 1;
    const paginatedItems = filteredItems.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    return (
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between mb-4 pb-2 border-b border-zinc-800">
          <div className="relative w-full sm:max-w-[240px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder={`Search ${items.length} items...`}
              value={searchTerm}
              onChange={(e) => setSearchTerms(prev => ({ ...prev, [category]: e.target.value }))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-orange-500/50 transition-colors font-mono"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleResetCategory(category)}
              className="text-zinc-400 hover:text-orange-400 text-[10.5px] font-mono py-1.5 px-2.5 border border-zinc-800 hover:border-orange-500/40 rounded bg-zinc-950 hover:bg-zinc-800 transition-all flex items-center gap-1 cursor-pointer"
              title={`Restore default items for ${title || category}`}
            >
              <RotateCcw size={11} className="text-orange-400" />
              <span>Reset Section</span>
            </button>
            <button
              type="button"
              onClick={() => handleClearCategory(category)}
              className="text-zinc-400 hover:text-red-400 text-[10.5px] font-mono py-1.5 px-2.5 border border-zinc-800 hover:border-red-500/40 rounded bg-zinc-950 hover:bg-red-500/10 transition-all flex items-center gap-1 cursor-pointer"
              title={`Empty out ${title || category}`}
            >
              <Trash2 size={11} />
              <span>Clear List</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddItem(category, template)}
              className="text-orange-400 hover:text-orange-300 text-xs font-mono py-1.5 px-3 border border-orange-500/40 rounded bg-orange-500/10 hover:bg-orange-500/20 transition-all flex items-center gap-1.5 cursor-pointer font-semibold shadow-sm"
            >
              <Plus size={12} />
              <span>Add Entry</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {paginatedItems.map((item: any, _filteredIndex: number) => {
            const i = items.indexOf(item);
            return (
            <div key={i} className="p-5 border border-zinc-800 bg-zinc-900/50 relative group rounded-lg shadow-sm">
              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                {i > 0 && (
                  <button
                    onClick={() => handleMoveItem(category, i, 'up')}
                    className="p-1 text-zinc-500 hover:text-emerald-400 bg-zinc-950 hover:bg-emerald-500/10 border border-zinc-800 rounded transition-colors cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp size={13} />
                  </button>
                )}
                {i < items.length - 1 && (
                  <button
                    onClick={() => handleMoveItem(category, i, 'down')}
                    className="p-1 text-zinc-500 hover:text-emerald-400 bg-zinc-950 hover:bg-emerald-500/10 border border-zinc-800 rounded transition-colors cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown size={13} />
                  </button>
                )}
                <button
                  onClick={() => handleRemoveItem(category, i)}
                  className="p-1 text-zinc-500 hover:text-red-400 bg-zinc-950 hover:bg-red-500/10 border border-zinc-800 rounded transition-colors cursor-pointer ml-1"
                  title="Remove Entry"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              
              <div className="font-mono text-[10px] text-zinc-500 mb-3 uppercase tracking-wider flex items-center justify-between gap-2 pr-8">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                  <span>Entry #{i + 1}</span>
                </div>
                {(category === 'educationList' || item.side !== undefined || template.side !== undefined) && (
                  <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded border border-zinc-800">
                    <span className="text-[9px] font-mono text-zinc-400 mr-1 hidden sm:inline">Side:</span>
                    <button
                      type="button"
                      onClick={() => handleArrayChange(category, i, 'side', 'left')}
                      className={`px-2 py-0.5 text-[9.5px] font-mono rounded cursor-pointer transition-colors ${
                        (item.side || 'both') === 'left'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40 font-bold'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                      title="Set to Left Side (profile.old.yaml / Red)"
                    >
                      ← Left
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArrayChange(category, i, 'side', 'both')}
                      className={`px-2 py-0.5 text-[9.5px] font-mono rounded cursor-pointer transition-colors ${
                        (item.side || 'both') === 'both'
                          ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40 font-bold'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                      title="Set to Both Sides (Synced / Unchanged)"
                    >
                      ⇄ Both
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArrayChange(category, i, 'side', 'right')}
                      className={`px-2 py-0.5 text-[9.5px] font-mono rounded cursor-pointer transition-colors ${
                        (item.side || 'both') === 'right'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                      title="Set to Right Side (profile.new.yaml / Green)"
                    >
                      Right →
                    </button>
                  </div>
                )}
              </div>

              {isSimpleStringArray ? (
                <div>
                  <label className="block text-[10px] text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">Value</label>
                  {renderField(item, (v) => handleArrayChange(category, i, null, v), 'item')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.keys(template).map(key => {
                    const val = item[key] !== undefined ? item[key] : template[key];
                    const isWide = (typeof val === 'string' && val.length > 55) || Array.isArray(val);
                    return (
                      <div key={key} className={isWide ? 'md:col-span-2' : ''}>
                        <label className="block font-mono text-[10px] text-zinc-400 uppercase tracking-widest mb-1.5">
                          {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                          {category === 'techStack' && key === 'name' && (
                            <span className="ml-2 text-zinc-500 normal-case lowercase tracking-normal">
                              (see <a href="https://devicons.io/" target="_blank" rel="noreferrer" className="text-orange-400 hover:underline">devicons.io</a> for supported names)
                            </span>
                          )}
                        </label>
                        {renderField(val, (v) => handleArrayChange(category, i, key, v), key, category)}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        </div>
        
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2 font-mono text-xs">
            <button 
              type="button"
              onClick={() => setArrayPages(prev => ({ ...prev, [category]: Math.max(1, currentPage - 1) }))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 border border-zinc-800 rounded hover:border-orange-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-400 hover:text-orange-400 transition-colors bg-zinc-950"
            >
              PREV
            </button>
            <div className="flex items-center gap-1">
              {[...Array(totalPages)].map((_, p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setArrayPages(prev => ({ ...prev, [category]: p + 1 }))}
                  className={`w-8 h-8 flex items-center justify-center border rounded transition-colors ${
                    currentPage === p + 1 
                      ? 'border-orange-500/50 text-orange-400 bg-orange-500/10' 
                      : 'border-zinc-800 text-zinc-500 hover:border-orange-500/30 hover:text-zinc-300 bg-zinc-950'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
            </div>
            <button 
              type="button"
              onClick={() => setArrayPages(prev => ({ ...prev, [category]: Math.min(totalPages, currentPage + 1) }))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 border border-zinc-800 rounded hover:border-orange-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-400 hover:text-orange-400 transition-colors bg-zinc-950"
            >
              NEXT
            </button>
          </div>
        )}
      </div>
    );
  };

  if (!isAuth) {
    if (authMode === 'loading') {
      return (
        <div className="w-full h-[calc(100vh-100px)] flex items-center justify-center p-6 font-mono text-xs text-zinc-400">
          Checking server authentication status...
        </div>
      );
    }

    const captchaBlock = (
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1.5">
          <label className="flex items-center gap-1.5 text-[10px] text-zinc-500 uppercase tracking-widest font-mono">
            <ShieldCheck size={12} className="text-orange-400" />
            <span>Captcha Verification</span>
          </label>
          <span className="font-mono text-[10px] text-zinc-600">Anti-Bot</span>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1 h-12 bg-zinc-950 border border-zinc-800 rounded flex items-center justify-center overflow-hidden">
            {captchaImage ? (
              <img
                src={`data:image/svg+xml;base64,${captchaImage}`}
                alt="Security CAPTCHA verification code"
                className="h-11 w-auto select-none pointer-events-none"
              />
            ) : (
              <span className="font-mono text-[11px] text-zinc-600">
                {captchaLoading ? 'Generating code...' : 'Click refresh for code'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={loadCaptcha}
            disabled={captchaLoading || loadingAuth}
            title="Refresh CAPTCHA code"
            aria-label="Refresh CAPTCHA code"
            className="h-12 px-3 bg-zinc-950 border border-zinc-800 hover:border-orange-500/60 hover:text-orange-400 text-zinc-400 rounded transition-colors flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
          >
            <RefreshCw size={15} className={captchaLoading ? 'animate-spin' : ''} />
          </button>
        </div>
        <input
          type="text"
          value={captchaAnswer}
          onChange={(e) => setCaptchaAnswer(e.target.value.toUpperCase())}
          maxLength={8}
          autoComplete="off"
          spellCheck={false}
          className="w-full bg-zinc-950 border border-zinc-800 rounded p-2.5 text-sm font-mono tracking-[0.25em] uppercase text-zinc-200 focus:border-orange-500 outline-none placeholder:tracking-normal placeholder:normal-case"
          placeholder="Enter verification code..."
        />
        {authErr && <div className="text-red-400 text-xs font-mono mt-2">{authErr}</div>}
      </div>
    );

    if (authMode === 'unclaimed') {
      return (
        <div className="w-full h-[calc(100vh-100px)] flex items-center justify-center p-6">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm bg-zinc-900 border border-orange-500/40 rounded-lg p-6 shadow-2xl">
            <div className="font-mono text-[11px] text-orange-400 tracking-[1.5px] uppercase mb-4 flex gap-2 items-center">
              <Lock size={13} className="text-orange-400" />
              <span>First-Run Admin Setup</span>
            </div>
            <h2 className="text-xl font-sans font-semibold mb-2 text-zinc-100">Claim Admin Passphrase</h2>
            <p className="text-xs text-zinc-400 font-body mb-5">
              Set an initial administrative passphrase (minimum 8 characters). It will be hashed on the server using scrypt, or you can configure <code className="text-orange-300">ADMIN_PASSCODE</code> in Secrets.
            </p>
            <form onSubmit={handleClaim}>
              <div className="mb-3">
                <label className="block text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5 font-mono">New Passphrase</label>
                <input
                  type="password"
                  autoFocus
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded p-2.5 text-sm font-mono text-zinc-200 focus:border-orange-500 outline-none"
                  placeholder="Minimum 8 characters..."
                />
              </div>
              <div className="mb-4">
                <label className="block text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5 font-mono">Confirm Passphrase</label>
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded p-2.5 text-sm font-mono text-zinc-200 focus:border-orange-500 outline-none"
                  placeholder="Re-enter passphrase..."
                />
              </div>
              {captchaBlock}
              <button
                type="submit"
                disabled={loadingAuth || !captchaToken}
                className="w-full bg-orange-500 text-zinc-950 font-bold font-mono text-xs py-2.5 rounded hover:bg-orange-400 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock size={13} />
                <span>{loadingAuth ? 'INITIALIZING...' : 'CLAIM & UNLOCK PANEL'}</span>
              </button>
            </form>
          </motion.div>
        </div>
      );
    }

    return (
      <div className="w-full h-[calc(100vh-100px)] flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-lg p-6 shadow-2xl">
          <div className="font-mono text-[11px] text-orange-400 tracking-[1.5px] uppercase mb-4 flex gap-2 items-center">
            <Lock size={13} className="text-orange-400" />
            <span>Admin Authentication</span>
          </div>
          <h2 className="text-xl font-sans font-semibold mb-2 text-zinc-100">Restricted Control Panel</h2>
          <p className="text-xs text-zinc-400 font-body mb-6">Enter master administrative passphrase to manage portfolio records and database state.</p>
          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label className="block text-[10px] text-zinc-500 uppercase tracking-widest mb-1.5 font-mono">Passphrase</label>
              <input
                type="password"
                autoFocus
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded p-2.5 text-sm font-mono text-zinc-200 focus:border-orange-500 outline-none"
                placeholder="Enter passphrase..."
              />
            </div>
            {captchaBlock}
            <button 
              type="submit" 
              disabled={loadingAuth || !captchaToken}
              className="w-full bg-orange-500 text-zinc-950 font-bold font-mono text-xs py-2.5 rounded hover:bg-orange-400 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock size={13} />
              <span>{loadingAuth ? 'VERIFYING CREDENTIALS...' : 'AUTHENTICATE & UNLOCK'}</span>
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: User },
    { id: 'about', label: 'About & Achievements', icon: Info },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'skills', label: 'Skills & Tech', icon: Zap },
    { id: 'tech', label: 'Tech Stacks', icon: Cpu },
    { id: 'projects', label: 'Projects', icon: FolderGit2 },
    { id: 'experience', label: 'Experience (Work)', icon: Briefcase },
    { id: 'findings', label: 'Vulnerability Findings', icon: ShieldAlert },
    { id: 'certs', label: 'Certifications', icon: Award },
    { id: 'blog', label: 'Blog & Research', icon: BookOpen },
    { id: 'contact', label: 'Contact Info', icon: Mail },
    { id: 'inquiries', label: `Inquiries (${contactsList.length})`, icon: Inbox },
    { id: 'advanced', label: 'YAML & JSON Editor', icon: Code },
  ];

  // Tab Level Header Toolbar with Reset and Clear controls
  const renderTabHeader = (tabId: string, title: string, subtitle?: string) => (
    <div className="mb-5 p-3.5 rounded-lg bg-zinc-900/80 border border-zinc-800 flex flex-wrap items-center justify-between gap-3 shadow-sm">
      <div>
        <h3 className="font-mono text-xs font-bold text-zinc-100 uppercase tracking-wider flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-orange-500" />
          <span>{title}</span>
        </h3>
        {subtitle && (
          <p className="text-[11px] font-mono text-zinc-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleResetCurrentTab(tabId)}
          className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-orange-400 border border-zinc-700 hover:border-orange-500/40 text-[11px] font-mono transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          title={`Restore default values for ${title}`}
        >
          <RotateCcw size={12} className="text-orange-400" />
          <span>Reset Tab to Default</span>
        </button>
        <button
          type="button"
          onClick={() => handleClearCurrentTab(tabId)}
          className="px-3 py-1.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 hover:border-red-500/50 text-[11px] font-mono transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          title={`Empty out all entries in ${title}`}
        >
          <Trash2 size={12} />
          <span>Clear Tab Data</span>
        </button>
      </div>
    </div>
  );

  // Helper to render specific sets of editors based on active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <>
            {renderTabHeader('dashboard', 'Dashboard Profile & Overview Metrics', 'Manage your main bio, hero stats, and top-level portfolio metadata.')}
            {renderObjectEditor('dashboardInfo', 'Main Profile & Bio')}
            {renderArrayEditor('dashboardStats', { n: '', l: '' }, 'Overview Metrics')}
          </>
        );
      case 'about':
        return (
          <>
            {renderTabHeader('about', 'About & Key Achievements', 'Configure your background narrative and highlighted accomplishments.')}
            {renderObjectEditor('aboutInfo', 'About Summary')}
            {renderArrayEditor('achievements', { title: '', detail: '' }, 'Key Achievements')}
          </>
        );
      case 'education':
        return (
          <>
            {renderTabHeader('education', 'Education & Qualifications', 'Manage academic timeline, qualification side positioning (Left, Right, or Both), and terminal experience logs.')}
            <div className="mb-4 p-3.5 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center justify-between gap-3 font-mono text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0" />
                <span className="text-zinc-300">
                  <strong className="text-orange-400">Two-Way Side Selector:</strong> For each education qualification below, you can choose whether it renders on the <span className="text-red-400 font-bold">Left Side (profile.old.yaml / Past)</span>, <span className="text-emerald-400 font-bold">Right Side (profile.new.yaml / Current)</span>, or <span className="text-orange-400 font-bold">Both Sides (Synced)</span> in Split & Card views.
                </span>
              </div>
            </div>
            {renderArrayEditor('educationList', { degree: '', institution: '', timeline: '', score: '', side: 'both' }, 'Academic Qualifications')}
            {renderArrayEditor('experience', { time: '', tool: '', entry: '', status: '200 OK', detail: '' }, 'Terminal Logs / Experience')}
          </>
        );
      case 'skills':
        return (
          <>
            {renderTabHeader('skills', 'Skills & Technical proficiencies', 'Manage skill ratings, fuzzing position badges, and category tags.')}
            {renderArrayEditor('skillPositions', { name: '', status: '200 Verified', len: '1400', rating: 'Critical' }, 'Skill Fuzzing Positions & Ratings')}
            {renderArrayEditor('skills', { name: '', category: '', items: [] }, 'Skill Categories & Tags')}
          </>
        );
      case 'tech':
        return (
          <>
            {renderTabHeader('tech', 'Tech Stacks & Security Tooling', 'Manage languages, penetration testing frameworks, and tooling items.')}
            {renderArrayEditor('techStack', { name: '', category: 'Web Development', desc: '', exp: 'Comfortable', status: '200 Active' }, 'Tech Stack & Tooling')}
          </>
        );
      case 'projects':
        return (
          <>
            {renderTabHeader('projects', 'Security Projects & Repositories', 'Manage your open-source tools, extensions, and research code.')}
            {renderArrayEditor('projects', { name: '', tag: '', req: '', res: '', projectUrl: '' }, 'Projects & Repositories')}
          </>
        );
      case 'experience':
        return (
          <>
            {renderTabHeader('experience', 'Professional Experience Timeline', 'Manage your employment, consulting, and bug hunting background.')}
            {renderArrayEditor('experiences', { role: '', company: '', period: '', description: [] }, 'Professional Experience Timeline')}
          </>
        );
      case 'findings':
        return (
          <>
            {renderTabHeader('findings', 'Vulnerability Finding Logs', 'Showcase real-world security advisories, bug bounty targets, and CVEs.')}
            {renderArrayEditor('findings', { date: '', title: '', org: '', severity: 'Medium', cvss: 'N/A', reward: '', locked: false, description: '', content: '' }, 'Vulnerability & Finding Logs')}
          </>
        );
      case 'certs':
        return (
          <>
            {renderTabHeader('certs', 'Verified Certifications', 'Manage your credentials, issuer badges, and completion scores.')}
            {renderArrayEditor('certs', { name: '', issuer: '', year: '2024', score: 100, status: '200 Verified', imageUrl: '' }, 'Verified Certifications')}
          </>
        );
      case 'blog':
        return (
          <>
            {renderTabHeader('blog', 'Blog & Research Articles', 'Write deep-dive technical articles, proof of concepts, and security writeups.')}
            <div className="mb-4 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-orange-400 uppercase">
                  <BookOpen size={14} />
                  <span>Article Content & Writeup Importer</span>
                </div>
                <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                  Import all full deep-dive research articles with PoCs, Markdown, threat profiles & color levels into the editor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const importedPosts = JSON.parse(JSON.stringify(defaultData.posts));
                  const newData = { ...localData, posts: importedPosts };
                  setLocalData(newData);
                  updateData(newData, adminToken || undefined).catch(() => {});
                }}
                className="px-3.5 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 font-mono text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 shadow-md"
              >
                <RotateCcw size={13} />
                <span>Import Articles Content</span>
              </button>
            </div>
            {renderArrayEditor('posts', { 
              name: '', 
              meta: 'Published · 2024-12-01 · 5 min read', 
              excerpt: '', 
              category: 'Vulnerability Research', 
              author: 'Gowtham', 
              tags: [], 
              colorScheme: 'orange',
              threatSummary: '',
              content: '',
              pocRequest: '',
              pocResponse: '',
              remediation: ''
            }, 'Research Articles & BApps')}
          </>
        );
      case 'contact':
        return (
          <>
            {renderTabHeader('contact', 'Contact Channels & Social Handles', 'Configure your email, and custom social media / platform links (e.g. HackerOne, GitHub, LinkedIn).')}
            {renderObjectEditor('contactInfo', 'Primary Contact Email')}
            {renderArrayEditor('socialLinks', { platform: '', url: '' }, 'Social Media Links & Platforms')}
          </>
        );
      case 'inquiries':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Inbox className="text-orange-500" size={18} />
                <h3 className="font-mono text-sm font-bold text-zinc-100 uppercase tracking-wider">
                  Received Contact Submissions ({contactsList.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => fetchContacts()}
                disabled={isLoadingContacts}
                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 font-mono text-xs text-zinc-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw size={12} className={isLoadingContacts ? 'animate-spin' : ''} />
                <span>{isLoadingContacts ? 'Refreshing...' : 'Refresh Messages'}</span>
              </button>
            </div>

            {contactsList.length === 0 ? (
              <div className="p-8 text-center border border-zinc-800/80 rounded-lg bg-zinc-950/40 text-zinc-500 font-mono text-xs">
                <Mail className="mx-auto mb-2 text-zinc-400" size={24} />
                No contact inquiries found in the database yet. When visitors fill out the Contact panel, their submissions appear here in real-time.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Message List Sidebar (hidden on mobile when a message is opened) */}
                <div
                  className={`${
                    selectedMessage ? 'hidden lg:block' : 'block'
                  } lg:col-span-1 border border-zinc-800 rounded-lg bg-zinc-950/60 overflow-hidden divide-y divide-zinc-800/60 max-h-[500px] overflow-y-auto`}
                >
                  {contactsList.map((c, idx) => {
                    const isActiveExplicit = selectedMessage?.id === c.id;
                    const isDesktopDefault = !selectedMessage && idx === 0;
                    return (
                      <div
                        key={c.id || idx}
                        onClick={() => setSelectedMessage(c)}
                        className={`p-3.5 cursor-pointer transition-colors ${
                          isActiveExplicit
                            ? 'bg-zinc-800/90 border-l-2 border-orange-500'
                            : isDesktopDefault
                              ? 'lg:bg-zinc-800/90 lg:border-l-2 lg:border-orange-500 hover:bg-zinc-900/50'
                              : 'hover:bg-zinc-900/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold text-zinc-100 truncate">{c.name || 'Anonymous'}</span>
                          <span className="font-mono text-[10px] text-zinc-500">
                            {c.created_at ? new Date(c.created_at).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-orange-400/90 truncate mb-1">{c.email}</div>
                        <div className="text-[11px] text-zinc-400 truncate line-clamp-1">{c.message}</div>
                        {c.ai_reply_body && (
                          <div className="mt-1.5 flex items-center gap-1 font-mono text-[10px] text-emerald-400/90">
                            <Check size={10} />
                            <span>AI Replied</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Message Details Preview (on mobile, shown ONLY when a contact is clicked) */}
                <div
                  className={`${
                    selectedMessage ? 'flex' : 'hidden lg:flex'
                  } lg:col-span-2 border border-zinc-800 rounded-lg bg-zinc-900/50 p-4 sm:p-5 flex-col min-h-[300px]`}
                >
                  {(() => {
                    const current = selectedMessage || contactsList[0];
                    if (!current) return null;
                    return (
                      <div className="space-y-4 flex-1 flex flex-col">
                        <div className="lg:hidden pb-2.5 border-b border-zinc-800/80 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setSelectedMessage(null)}
                            className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <ArrowLeft size={13} />
                            <span>Back to All Messages</span>
                          </button>
                        </div>
                        <div className="border-b border-zinc-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="font-sans font-bold text-base text-zinc-100">{current.name}</h4>
                            <a
                              href={`mailto:${encodeURIComponent(current.email || '')}`}
                              className="font-mono text-xs text-orange-400 hover:underline flex items-center gap-1.5 mt-0.5"
                            >
                              <Mail size={12} />
                              <span>{current.email}</span>
                            </a>
                          </div>
                          <div className="font-mono text-[11px] text-zinc-400 flex items-center gap-1">
                            <Calendar size={12} />
                            <span>{current.created_at ? new Date(current.created_at).toLocaleString() : 'Recent'}</span>
                          </div>
                        </div>

                        {/* Metadata Badges if present */}
                        {(current.target || current.payload || current.severity) && (
                          <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                            {current.target && (
                              <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                                Target: {current.target}
                              </span>
                            )}
                            {current.payload && (
                              <span className="px-2 py-0.5 rounded bg-zinc-800 text-cyan-400 border border-zinc-700">
                                Type: {current.payload}
                              </span>
                            )}
                            {current.severity && (
                              <span className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/40">
                                Severity: {current.severity}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Message Body + Saved AI Reply */}
                        <div className="flex-1 space-y-3">
                          <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-4 font-mono text-xs text-zinc-200 whitespace-pre-wrap leading-relaxed">
                            <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-2 font-bold">
                              Visitor Message
                            </div>
                            {current.message}
                          </div>

                          {current.ai_reply_body ? (
                            <div className="bg-zinc-950/90 border border-orange-500/30 rounded-lg p-4 font-mono text-xs text-zinc-200 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-orange-400 uppercase tracking-wider">
                                  <Sparkles size={12} />
                                  <span>AI Reply Sent</span>
                                  {current.ai_reply_source && (
                                    <span className="text-[10px] font-normal text-zinc-400 normal-case">
                                      · {current.ai_reply_source}
                                    </span>
                                  )}
                                </div>
                                {current.ai_replied_at && (
                                  <span className="text-[10px] text-zinc-500">
                                    {new Date(current.ai_replied_at).toLocaleString()}
                                  </span>
                                )}
                              </div>
                              {current.ai_reply_subject && (
                                <div className="text-[11px] text-zinc-400">
                                  <span className="text-zinc-500">Subject:</span> {current.ai_reply_subject}
                                </div>
                              )}
                              <div className="text-zinc-200 whitespace-pre-wrap leading-relaxed">
                                {current.ai_reply_body}
                              </div>
                            </div>
                          ) : (
                            <div className="bg-zinc-950/40 border border-zinc-800/70 rounded-lg px-4 py-2.5 font-mono text-[11px] text-zinc-500">
                              No AI reply recorded for this inquiry yet.
                            </div>
                          )}
                        </div>

                        <div className="pt-2 flex flex-wrap justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteContact(current.id)}
                            className="px-4 py-2 rounded bg-zinc-900 border border-zinc-800 hover:bg-red-500/10 hover:border-red-500/40 text-zinc-400 hover:text-red-400 font-bold font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                            title="Mark as done / Delete from database"
                          >
                            <Trash2 size={13} />
                            <span>Mark as Done</span>
                          </button>
                          <a
                            href={`mailto:${encodeURIComponent(current.email || '')}?subject=Re:%20Portfolio%20Inquiry`}
                            className="px-4 py-2 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Mail size={13} />
                            <span>Reply directly via Email</span>
                          </a>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        );
      case 'advanced':
        return (
          <div className="h-full flex flex-col space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-zinc-900/80 border border-zinc-800 rounded-lg">
              <div className="flex items-center gap-2">
                <Code className="text-orange-400" size={18} />
                <div>
                  <h3 className="font-mono text-xs font-bold text-zinc-100 uppercase tracking-wider">
                    YAML & JSON Schema Editor
                  </h3>
                  <p className="font-mono text-[11px] text-zinc-400">
                    Edit configs in clean readable YAML (left) or structured JSON (right)
                  </p>
                </div>
              </div>

              {/* View Switcher: Split Side-by-Side, YAML Only, JSON Only */}
              <div className="flex items-center gap-1.5 p-1 bg-zinc-950 border border-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setEditorViewMode('split')}
                  className={`px-3 py-1 text-xs font-mono rounded flex items-center gap-1.5 transition-colors cursor-pointer ${
                    editorViewMode === 'split'
                      ? 'bg-orange-500 text-zinc-950 font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Show YAML and JSON side by side"
                >
                  <Columns size={12} />
                  <span>Split Side-by-Side</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditorViewMode('yaml-only')}
                  className={`px-3 py-1 text-xs font-mono rounded flex items-center gap-1.5 transition-colors cursor-pointer ${
                    editorViewMode === 'yaml-only'
                      ? 'bg-orange-500 text-zinc-950 font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Show YAML only"
                >
                  <FileText size={12} />
                  <span>YAML Only</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditorViewMode('json-only')}
                  className={`px-3 py-1 text-xs font-mono rounded flex items-center gap-1.5 transition-colors cursor-pointer ${
                    editorViewMode === 'json-only'
                      ? 'bg-orange-500 text-zinc-950 font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Show JSON only"
                >
                  <Code size={12} />
                  <span>JSON Only</span>
                </button>
              </div>
            </div>

            {/* Split / Full Editor Body */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
              {/* YAML Editor Panel (Left side in split view) */}
              {(editorViewMode === 'split' || editorViewMode === 'yaml-only') && (
                <div className={`${editorViewMode === 'yaml-only' ? 'lg:col-span-2' : 'lg:col-span-1'} flex flex-col border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden`}>
                  <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                      <span className="font-mono text-xs font-bold text-cyan-300">config.yaml (Readable YAML)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyYaml}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-mono transition-colors flex items-center gap-1 cursor-pointer"
                        title="Copy YAML to clipboard"
                      >
                        {copiedType === 'yaml' ? <><Check size={12} className="text-emerald-400" /> Copied</> : <><Copy size={12} /> Copy</>}
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyYaml}
                        className="px-3 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-[11px] font-mono transition-colors flex items-center gap-1 cursor-pointer"
                        title="Parse and apply changes from YAML"
                      >
                        <span>Apply YAML</span>
                      </button>
                    </div>
                  </div>
                  <div className="relative flex-1 p-3">
                    <textarea
                      value={yamlText}
                      onChange={(e) => setYamlText(e.target.value)}
                      className="w-full h-full min-h-[500px] bg-transparent text-cyan-100 font-mono text-xs p-3 focus:outline-none resize-none leading-relaxed border-0"
                      spellCheck={false}
                      placeholder="Enter or edit portfolio configuration in YAML format..."
                    />
                  </div>
                </div>
              )}

              {/* JSON Editor Panel (Right side in split view) */}
              {(editorViewMode === 'split' || editorViewMode === 'json-only') && (
                <div className={`${editorViewMode === 'json-only' ? 'lg:col-span-2' : 'lg:col-span-1'} flex flex-col border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden`}>
                  <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
                      <span className="font-mono text-xs font-bold text-orange-300">schema.json (Strict JSON)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyJson}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-mono transition-colors flex items-center gap-1 cursor-pointer"
                        title="Copy JSON to clipboard"
                      >
                        {copiedType === 'json' ? <><Check size={12} className="text-emerald-400" /> Copied</> : <><Copy size={12} /> Copy</>}
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyJson}
                        className="px-3 py-1 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-[11px] font-mono transition-colors flex items-center gap-1 cursor-pointer"
                        title="Parse and apply changes from JSON"
                      >
                        <span>Apply JSON</span>
                      </button>
                    </div>
                  </div>
                  <div className="relative flex-1 p-3">
                    <textarea
                      value={jsonText}
                      onChange={(e) => setJsonText(e.target.value)}
                      className="w-full h-full min-h-[500px] bg-transparent text-orange-100 font-mono text-xs p-3 focus:outline-none resize-none leading-relaxed border-0"
                      spellCheck={false}
                      placeholder="Enter or edit portfolio configuration in JSON format..."
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-6 md:p-8 w-full h-full flex flex-col">
      {/* Top Header Bar with Sticky Save Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-zinc-100">
              Admin Configuration // Portfolio Data Manager
            </h2>
          </div>
          <p className="font-mono text-[11px] text-zinc-500 mt-1">
            Real-time synchronization across Supabase Cloud & Local Persistence
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLogout}
            className="font-mono text-xs font-semibold px-3.5 py-2.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-all flex items-center gap-1.5 cursor-pointer"
            title="Lock admin panel and revoke session"
          >
            <Lock size={13} />
            <span>Lock Panel</span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            disabled={resetStatus === 'resetting' || saveStatus === 'saving'}
            className="font-mono text-xs font-semibold px-4 py-2.5 rounded border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/60 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Reset all database and portfolio entries to original defaults"
          >
            <RotateCcw size={13} className={resetStatus === 'resetting' ? 'animate-spin' : ''} />
            <span>{resetStatus === 'resetting' ? 'Resetting DB...' : resetStatus === 'success' ? 'Database Reset!' : 'Reset All Data'}</span>
          </button>

          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving' || resetStatus === 'resetting'}
            className={`font-mono text-xs font-bold px-6 py-2.5 rounded border transition-all whitespace-nowrap flex items-center gap-2 shadow-[0_0_15px_rgba(249,115,22,0.25)] ${
              saveStatus === 'success'
                ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                : saveStatus === 'saving'
                ? 'bg-zinc-800 border-zinc-700 text-zinc-400 cursor-wait'
                : 'bg-orange-500 hover:bg-orange-400 border-orange-400 text-zinc-950'
            }`}
          >
            {saveStatus === 'success' ? (
              <>
                <Check size={14} />
                <span>Saved to Database!</span>
              </>
            ) : saveStatus === 'saving' ? (
              <span>Writing Data...</span>
            ) : (
              <>
                <Save size={14} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Universal Alert Dialog */}
      {alertDialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-zinc-900 border border-orange-500/40 rounded-xl p-6 shadow-2xl relative"
          >
            <div className="flex items-center gap-3 text-orange-400 mb-4">
              <div className="p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30">
                <AlertTriangle size={22} />
              </div>
              <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-zinc-100">
                {alertDialog.title}
              </h3>
            </div>
            <p className="text-sm font-sans text-zinc-300 leading-relaxed mb-6">
              {alertDialog.message}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setAlertDialog(prev => ({ ...prev, isOpen: false }))}
                className="px-5 py-2.5 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors shadow-lg"
              >
                Okay
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Universal Confirm Dialog */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`w-full max-w-sm bg-zinc-900 border rounded-xl p-6 shadow-2xl relative ${confirmDialog.isDestructive ? 'border-red-500/40' : 'border-orange-500/40'}`}
          >
            <div className={`flex items-center gap-3 mb-4 ${confirmDialog.isDestructive ? 'text-red-400' : 'text-orange-400'}`}>
              <div className={`p-2.5 rounded-lg border ${confirmDialog.isDestructive ? 'bg-red-500/10 border-red-500/30' : 'bg-orange-500/10 border-orange-500/30'}`}>
                <AlertTriangle size={22} />
              </div>
              <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-zinc-100">
                {confirmDialog.title}
              </h3>
            </div>
            <p className="text-sm font-sans text-zinc-300 leading-relaxed mb-6">
              {confirmDialog.message}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                className="px-5 py-2.5 rounded border border-zinc-700 hover:border-zinc-500 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setConfirmDialog(prev => ({ ...prev, isOpen: false }));
                  confirmDialog.onConfirm();
                }}
                className={`px-5 py-2.5 rounded font-mono text-[11px] font-bold uppercase tracking-wider transition-colors shadow-lg ${
                  confirmDialog.isDestructive 
                    ? 'bg-red-500 hover:bg-red-400 text-white' 
                    : 'bg-orange-500 hover:bg-orange-400 text-zinc-950'
                }`}
              >
                {confirmDialog.confirmText || 'Confirm'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Confirmation Modal for Reset All Data */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-zinc-900 border border-red-500/40 rounded-xl p-6 shadow-2xl relative"
          >
            <button
              onClick={() => setShowResetModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-200 p-1"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3 text-red-400 mb-4">
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-zinc-100">
                  Reset All Portfolio Data?
                </h3>
                <span className="font-mono text-[10.5px] text-red-400">Irreversible Database Action</span>
              </div>
            </div>

            <p className="text-xs text-zinc-300 font-sans leading-relaxed mb-6">
              This action will overwrite your current Supabase database content and local cache, restoring all sections (Dashboard Bio, Skills, Experience, Certifications, Research Articles, Findings, Tech Stack, and Education) to their initial verified defaults.
            </p>

            <div className="flex items-center justify-end gap-3 font-mono text-xs">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetAllData}
                disabled={resetStatus === 'resetting'}
                className="px-5 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold transition-colors flex items-center gap-2 shadow-lg shadow-red-900/30"
              >
                <RefreshCw size={13} className={resetStatus === 'resetting' ? 'animate-spin' : ''} />
                <span>{resetStatus === 'resetting' ? 'Resetting All Data...' : 'Yes, Reset Everything'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Responsive Horizontal Navigation Pills */}
      <div 
        ref={scrollContainerRef}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeave}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        className="flex gap-1.5 overflow-x-auto pb-3 mb-6 border-b border-zinc-800/80 scrollbar-hide cursor-grab active:cursor-grabbing"
      >
        {tabs.map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setActiveTab(t.id);
                localStorage.setItem('admin_activeTab', t.id);
              }}
              className={`px-3.5 py-2 font-mono text-xs rounded-md transition-all whitespace-nowrap flex items-center gap-2 border ${
                isActive 
                  ? 'bg-orange-500/20 text-orange-400 font-bold border-orange-500/40' 
                  : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <Icon size={13} className={isActive ? 'text-orange-400' : 'text-zinc-500'} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor Main Content Area */}
      <div className="flex-1 overflow-y-auto pr-1 pb-16">
        {renderTabContent()}
      </div>
    </motion.div>
  );
}

