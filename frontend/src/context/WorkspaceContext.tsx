import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, Outlet } from '../types';
import { apiClient } from '../lib/api';

export interface Restaurant {
  id: string;
  name: string;
  is_demo: boolean;
}

export interface DemoPersona {
  id: string;
  name: string;
  email: string;
  role: string;
  restaurantName: string;
  description: string;
  isDemo: boolean;
  badge: string;
  avatarInitial: string;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'sujal-demo',
    name: 'Sujal (Lead Owner)',
    email: 'demo@payoutguard.ai',
    role: 'Owner & Auditor',
    restaurantName: 'Biryani & Bowls Co.',
    description: '10 sample orders with real-world discrepancies, dispute letters, and recovery audit trails.',
    isDemo: true,
    badge: 'Pre-loaded Demo',
    avatarInitial: 'S'
  },
  {
    id: 'priya-fresh',
    name: 'Priya Sharma (Cloud Kitchen)',
    email: 'priya@freshkitchen.com',
    role: 'Cloud Kitchen Owner',
    restaurantName: "Priya's Fresh Kitchen",
    description: 'Clean workspace from scratch (0 orders). Ready for you to upload your own files and check payouts.',
    isDemo: false,
    badge: 'From Scratch',
    avatarInitial: 'P'
  },
  {
    id: 'amit-fresh',
    name: 'Amit Patel (Franchise)',
    email: 'amit@expresspayout.com',
    role: 'Franchise Partner',
    restaurantName: "Amit's Express Eats",
    description: 'Clean workspace from scratch (0 orders). Test multi-outlet reconciliation and custom statements.',
    isDemo: false,
    badge: 'From Scratch',
    avatarInitial: 'A'
  }
];

interface WorkspaceContextType {
  user: UserProfile | null;
  currentRestaurant: Restaurant | null;
  outlets: Outlet[];
  selectedOutletId: string; // 'all' or outlet UUID
  setSelectedOutletId: (id: string) => void;
  isLoading: boolean;
  isDemoWorkspace: boolean;
  refreshWorkspace: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  logout: () => void;
  loginAsDemo: () => Promise<void>;
  shiftUser: (options: {
    email: string;
    fullName?: string;
    role?: string;
    freshWorkspace?: boolean;
    restaurantName?: string;
  }) => Promise<void>;
  personas: DemoPersona[];
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const DEMO_RESTAURANT_ID = '11111111-1111-1111-1111-111111111111';

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [currentRestaurant, setCurrentRestaurant] = useState<Restaurant | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [selectedOutletId, setSelectedOutletId] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const initSession = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('payoutguard_token');
      let loginData;
      if (token) {
        try {
          const me = await apiClient('/auth/me');
          setUser(me);
        } catch {
          loginData = await apiClient('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: 'demo@payoutguard.ai' }),
          });
          localStorage.setItem('payoutguard_token', loginData.access_token);
          setUser(loginData.user);
        }
      } else {
        loginData = await apiClient('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: 'demo@payoutguard.ai' }),
        });
        localStorage.setItem('payoutguard_token', loginData.access_token);
        setUser(loginData.user);
      }

      // Load restaurants
      const workspaces: Restaurant[] = await apiClient('/workspaces');
      if (workspaces && workspaces.length > 0) {
        const storedUser = user || loginData?.user;
        const isDemo = storedUser?.email === 'demo@payoutguard.ai';
        const targetRest = isDemo
          ? (workspaces.find(w => w.is_demo) || workspaces[0])
          : (workspaces.find(w => !w.is_demo) || workspaces[0]);
        setCurrentRestaurant(targetRest);
        
        // Load outlets
        const outletList: Outlet[] = await apiClient(`/outlets?restaurant_id=${targetRest.id}`);
        setOutlets(outletList);
      }
    } catch (err) {
      console.error('Failed to initialize workspace session:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initSession();
  }, []);

  const refreshWorkspace = async () => {
    if (!currentRestaurant) return;
    try {
      const outletList: Outlet[] = await apiClient(`/outlets?restaurant_id=${currentRestaurant.id}`);
      setOutlets(outletList);
    } catch (err) {
      console.error('Failed to refresh outlets:', err);
    }
  };

  const resetDemoData = async () => {
    setIsLoading(true);
    try {
      await apiClient('/workspaces/demo/reset', { method: 'POST' });
      await initSession();
    } catch (err) {
      console.error('Failed to reset demo data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('payoutguard_token');
    setUser(null);
    setCurrentRestaurant(null);
  };

  const loginAsDemo = async () => {
    await initSession();
  };

  const shiftUser = async ({
    email,
    fullName,
    role = 'owner',
    freshWorkspace = false,
    restaurantName
  }: {
    email: string;
    fullName?: string;
    role?: string;
    freshWorkspace?: boolean;
    restaurantName?: string;
  }) => {
    setIsLoading(true);
    try {
      const data = await apiClient('/auth/shift-user', {
        method: 'POST',
        body: JSON.stringify({
          email,
          full_name: fullName,
          role,
          fresh_workspace: freshWorkspace,
          restaurant_name: restaurantName
        })
      });

      localStorage.setItem('payoutguard_token', data.access_token);
      setUser(data.user);

      // Load workspaces
      const workspaces: Restaurant[] = await apiClient('/workspaces');
      if (workspaces && workspaces.length > 0) {
        const isDemo = email === 'demo@payoutguard.ai';
        const activeRest = isDemo 
          ? (workspaces.find(w => w.is_demo) || workspaces[0])
          : (workspaces.find(w => !w.is_demo) || workspaces[0]);
        setCurrentRestaurant(activeRest);

        // Load outlets
        const outletList: Outlet[] = await apiClient(`/outlets?restaurant_id=${activeRest.id}`);
        setOutlets(outletList);
      } else {
        setCurrentRestaurant(null);
        setOutlets([]);
      }
      setSelectedOutletId('all');
    } catch (err) {
      console.error('Failed to shift user:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        currentRestaurant,
        outlets,
        selectedOutletId,
        setSelectedOutletId,
        isLoading,
        isDemoWorkspace: currentRestaurant?.is_demo ?? true,
        refreshWorkspace,
        resetDemoData,
        logout,
        loginAsDemo,
        shiftUser,
        personas: DEMO_PERSONAS
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
