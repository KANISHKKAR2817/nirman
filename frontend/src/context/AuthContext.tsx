import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { api } from '../services/api';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  fullName: string;
  role: Role;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (username: string, password?: string) => Promise<AuthResult>;
  register: (payload: RegisterPayload) => Promise<AuthResult>;
  logout: () => void;
  switchDemoUser: (role: Role) => Promise<void>;
  isLoading: boolean;
}

export const DEMO_USERS: Record<Role, { username: string; fullName: string; role: Role; title: string }> = {
  PROJECT_MANAGER: {
    username: 'pm_sharma',
    fullName: 'Rajesh Sharma',
    role: 'PROJECT_MANAGER',
    title: 'Project administration & schedule approvals',
  },
  SITE_ENGINEER: {
    username: 'eng_patel',
    fullName: 'Aakash Patel',
    role: 'SITE_ENGINEER',
    title: 'Task progress updates & zone inspections',
  },
  SAFETY_OFFICER: {
    username: 'safety_singh',
    fullName: 'Harpreet Singh',
    role: 'SAFETY_OFFICER',
    title: 'Safety incident logging & resolution',
  },
  ADMIN: {
    username: 'admin',
    fullName: 'Vikramaditya Rao',
    role: 'ADMIN',
    title: 'System configuration & access governance',
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('nirman_token'));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('nirman_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('nirman_token');
      if (savedToken) {
        try {
          const u = await api.getCurrentUser();
          setUser(u);
          localStorage.setItem('nirman_user', JSON.stringify(u));
        } catch (err: any) {
          // Only clear session if backend explicitly rejected the token (401/403)
          if (err?.response?.status === 401 || err?.response?.status === 403) {
            setToken(null);
            setUser(null);
            localStorage.removeItem('nirman_token');
            localStorage.removeItem('nirman_user');
          }
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (username: string, password = 'password123'): Promise<AuthResult> => {
    try {
      const data = await api.login({ username: username.trim(), password });
      setToken(data.token);
      localStorage.setItem('nirman_token', data.token);

      const u: User = {
        id: data.id,
        username: data.username,
        email: data.email,
        fullName: data.fullName,
        role: data.role,
        active: true,
      };
      setUser(u);
      localStorage.setItem('nirman_user', JSON.stringify(u));
      return { ok: true };
    } catch (err: any) {
      // If backend is unreachable (network error), allow offline demo credentials
      if (!err?.response) {
        const matchedDemo = Object.values(DEMO_USERS).find(
          (d) => d.username.toLowerCase() === username.trim().toLowerCase()
        );
        if (matchedDemo && password === 'password123') {
          const mockUser: User = {
            id: 1,
            username: matchedDemo.username,
            email: `${matchedDemo.username}@nirman.build`,
            fullName: matchedDemo.fullName,
            role: matchedDemo.role,
            active: true,
          };
          setUser(mockUser);
          localStorage.setItem('nirman_user', JSON.stringify(mockUser));
          return { ok: true };
        }
        return {
          ok: false,
          error: 'Backend unreachable. Use a demo account (password123) or start the API server.',
        };
      }

      const message =
        err.response?.data?.message ||
        (err.response?.status === 401
          ? 'Invalid username or password.'
          : 'Authentication failed. Please try again.');
      return { ok: false, error: message };
    }
  };

  const register = async (payload: RegisterPayload): Promise<AuthResult> => {
    try {
      await api.register(payload);
      return await login(payload.username, payload.password);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        'Registration failed. Ensure username and email are unique.';
      return { ok: false, error: message };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('nirman_token');
    localStorage.removeItem('nirman_user');
  };

  const switchDemoUser = async (role: Role) => {
    const demo = DEMO_USERS[role];
    const result = await login(demo.username, 'password123');
    if (!result.ok) {
      const mockUser: User = {
        id: 1,
        username: demo.username,
        email: `${demo.username}@nirman.build`,
        fullName: demo.fullName,
        role: demo.role,
        active: true,
      };
      setUser(mockUser);
      localStorage.setItem('nirman_user', JSON.stringify(mockUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        switchDemoUser,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
