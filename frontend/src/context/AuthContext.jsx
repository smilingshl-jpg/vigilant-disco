import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('sc_token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sc_user')); } catch { return null; }
  });

  useEffect(() => {
    if (token) localStorage.setItem('sc_token', token);
    else localStorage.removeItem('sc_token');
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('sc_user', JSON.stringify(user));
    else localStorage.removeItem('sc_user');
  }, [user]);

  function login(data) {
    setToken(data.token);
    setUser(data.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  // Merge profile edits into the cached user (Issue #12)
  function updateUser(patch) {
    setUser((u) => (u ? { ...u, ...patch } : u));
  }

  return (
    <AuthContext.Provider value={{ token, user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
