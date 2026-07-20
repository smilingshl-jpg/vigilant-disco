import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '../components/ui/alert-dialog';

const BASE = (import.meta.env.VITE_API_URL ?? '') + '/api/admin';

export default function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem('admin_token') || '');
  const [tokenInput, setTokenInput] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);

  const headers = { 'x-admin-token': token };

  async function fetchUsers(t) {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${BASE}/users`, { headers: { 'x-admin-token': t } });
      setUsers(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    localStorage.setItem('admin_token', tokenInput);
    setToken(tokenInput);
    fetchUsers(tokenInput);
  }

  async function approve(userId) {
    try {
      await axios.post(`${BASE}/users/${userId}/approve`, {}, { headers });
      setUsers((u) => u.map((x) => x.id === userId ? { ...x, approved: true } : x));
      toast.success('User approved');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve');
    }
  }

  async function confirmReject() {
    if (!rejectTarget) return;
    const userId = rejectTarget;
    setRejectTarget(null);
    try {
      await axios.delete(`${BASE}/users/${userId}`, { headers });
      setUsers((u) => u.filter((x) => x.id !== userId));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    }
  }

  useEffect(() => {
    if (token) fetchUsers(token);
  }, []);

  const pending = users.filter((u) => !u.approved);
  const approved = users.filter((u) => u.approved);

  if (!token) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="glass-card" style={{ maxWidth: 380, width: '100%', margin: 24 }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5" style={{ background: 'linear-gradient(135deg, var(--primary-dim), var(--primary))' }}>
            <span className="material-symbols-outlined text-white text-xl">admin_panel_settings</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-text-main mb-1">Admin Access</h1>
          <p className="text-text-muted text-sm mb-6">Enter your admin token to manage users.</p>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <input
              type="password"
              className="input-underline"
              placeholder="Admin token"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              required
            />
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <button type="submit" className="btn-primary h-10">Enter</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '32px 24px' }}>
      <div style={{ maxWidth: 700, margin: '0 auto' }}>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-2xl">admin_panel_settings</span>
            <h1 className="font-display text-2xl font-bold text-text-main">User Management</h1>
          </div>
          <button
            onClick={() => { localStorage.removeItem('admin_token'); setToken(''); setUsers([]); }}
            className="text-xs text-text-muted hover:text-text-main flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">logout</span> Sign out
          </button>
        </div>

        {loading && <p className="text-text-muted text-sm">Loading…</p>}
        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {/* Pending */}
        <section className="mb-8">
          <h2 className="sidebar-label mb-3">
            Pending Approval
            {pending.length > 0 && (
              <span className="ml-2 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">{pending.length}</span>
            )}
          </h2>
          {pending.length === 0 ? (
            <p className="text-text-muted text-sm">No pending requests.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {pending.map((u) => (
                <div key={u.id} className="glass-card flex items-center justify-between gap-4" style={{ padding: '12px 16px' }}>
                  <div>
                    <p className="text-text-main text-sm font-medium">{u.name}</p>
                    <p className="text-text-muted text-xs">{u.email}</p>
                    <p className="text-text-muted text-xs">{new Date(u.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => approve(u.id)}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium text-green-400"
                      style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.25)' }}
                    >
                      <span className="material-symbols-outlined text-sm">check_circle</span> Approve
                    </button>
                    <button
                      onClick={() => setRejectTarget(u.id)}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium text-red-400"
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
                    >
                      <span className="material-symbols-outlined text-sm">cancel</span> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Approved */}
        <section>
          <h2 className="sidebar-label mb-3">Approved Users ({approved.length})</h2>
          <div className="flex flex-col gap-2">
            {approved.map((u) => (
              <div key={u.id} className="glass-card flex items-center justify-between gap-4" style={{ padding: '12px 16px', opacity: 0.7 }}>
                <div>
                  <p className="text-text-main text-sm font-medium">{u.name}</p>
                  <p className="text-text-muted text-xs">{u.email}</p>
                </div>
                <div className="flex items-center gap-1 text-green-400 text-xs">
                  <span className="material-symbols-outlined text-sm">verified</span> Approved
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AlertDialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The user account and all associated data will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReject} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
