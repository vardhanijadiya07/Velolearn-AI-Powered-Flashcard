import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, ShieldCheck, Users, Mail, UserPlus, Slash, ToggleLeft, ToggleRight, 
  Trash2, Key, Search, CircleDot, AlertTriangle, Shield, CheckCircle
} from 'lucide-react';
import { User } from '../types';

interface AdminPanelProps {
  currentUser: User;
}

export default function AdminPanel({ currentUser }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok) {
        setUsers(data);
      } else {
        throw new Error(data.error || "Failed to load registrar");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong fetching admin records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (userId: string, currentStatus: 'active' | 'suspended') => {
    if (userId === currentUser.id) {
      setError("Authorization Constraint: You are forbidden from suspending your own administrator credentials!");
      return;
    }

    const tStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      setError(null);
      setSuccess(null);
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: tStatus })
      });
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: tStatus } : u));
        setSuccess(`User status changed successfully to '${tStatus}'!`);
      }
    } catch (err) {
      setError("Failed to alter account status");
    }
  };

  const handleChangeRole = async (userId: string, tRole: 'student' | 'teacher' | 'admin') => {
    try {
      setError(null);
      setSuccess(null);
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: tRole })
      });
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: tRole } : u));
        setSuccess(`User role changed successfully to '${tRole}'!`);
      }
    } catch (err) {
      setError("Failed to alter account role");
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const studentsCount = users.filter(u => u.role === 'student').length;
  const teachersCount = users.filter(u => u.role === 'teacher').length;
  const adminsCount = users.filter(u => u.role === 'admin').length;
  const suspendedCount = users.filter(u => u.status === 'suspended').length;

  return (
    <div className="space-y-6 py-4 font-sans text-left text-slate-800 dark:text-slate-300">
      
      {/* Alert Error/Success Feedbacks */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-250 text-rose-800 rounded-xl text-xs flex items-start space-x-2">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <span><b>Security Constraint:</b> {error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-250 text-emerald-800 rounded-xl text-xs flex items-start space-x-2">
          <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <span><b>System Confirmation:</b> {success}</span>
        </div>
      )}

      {/* Admin Panel Summary Indicators Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-805 p-4 rounded-xl flex items-center space-x-3 shadow-inner">
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-755 dark:bg-indigo-950/40 dark:text-indigo-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 font-mono tracking-widest uppercase">Students Catalog</span>
            <span className="block text-xl font-extrabold text-slate-900 dark:text-white">{studentsCount} Users</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-805 p-4 rounded-xl flex items-center space-x-3 shadow-inner">
          <div className="p-2.5 rounded-lg bg-violet-50 text-violet-755 dark:bg-violet-950/40 dark:text-violet-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 font-mono tracking-widest uppercase">Teachers Ratio</span>
            <span className="block text-xl font-extrabold text-slate-900 dark:text-white">{teachersCount} Users</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-805 p-4 rounded-xl flex items-center space-x-3 shadow-inner">
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-755 dark:bg-indigo-950/40 dark:text-indigo-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 font-mono tracking-widest uppercase">Admins Ingress</span>
            <span className="block text-xl font-extrabold text-slate-900 dark:text-white">{adminsCount} Users</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-805 p-4 rounded-xl flex items-center space-x-3 shadow-inner">
          <div className="p-2.5 rounded-lg bg-rose-50 text-rose-755 dark:bg-rose-950/40 dark:text-rose-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 font-mono tracking-widest uppercase">Suspended Caps</span>
            <span className="block text-xl font-extrabold text-slate-900 dark:text-white">{suspendedCount} Accounts</span>
          </div>
        </div>

      </div>

      {/* Registrar Monitor List Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        
        {/* Actions section */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div>
            <h4 className="text-sm font-bold text-slate-950 dark:text-white">Active Student Register Logs</h4>
            <p className="text-[11px] text-slate-450 mt-0.5">Edit user system roles and toggling permissions bypass.</p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-505 text-slate-900 dark:text-white"
              placeholder="Search by username or email..."
            />
          </div>
        </div>

        {/* User Registrar Table */}
        {loading ? (
          <div className="py-14 text-center text-xs font-mono text-slate-400">Retrieving security registry lists...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-slate-450 border border-dashed rounded-xl bg-slate-50/50">
            No matched student accounts registered.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-150 dark:border-slate-800">
            <table className="w-full text-left text-xs text-slate-500 border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-mono tracking-widest text-slate-450">
                <tr>
                  <th className="px-4 py-3">Registrar Member</th>
                  <th className="px-4 py-3">Security Role</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Registered Date</th>
                  <th className="px-4 py-3 text-right">Moderations Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((user) => {
                  const isCurrent = user.id === currentUser.id;
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-905 transition">
                      
                      {/* Member Info */}
                      <td className="px-4 py-3 select-text">
                        <div className="flex items-center space-x-2.5">
                          <CircleDot className={`w-3.5 h-3.5 ${user.status === 'active' ? 'text-emerald-500 fill-emerald-400' : 'text-rose-500 fill-rose-400'}`} />
                          <div>
                            <span className="block font-bold text-slate-800 dark:text-white">
                              @{user.username} {isCurrent && <span className="text-[9px] font-mono font-normal uppercase px-1 py-0.2 rounded bg-indigo-50 text-indigo-755">(me)</span>}
                            </span>
                            <span className="text-[10px] text-slate-450 flex items-center space-x-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{user.email}</span>
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role selection dropdown */}
                      <td className="px-4 py-3">
                        <select
                          value={user.role}
                          disabled={isCurrent}
                          onChange={(e) => handleChangeRole(user.id, e.target.value as any)}
                          className="px-2 py-1 select-none font-mono text-[10px] font-bold rounded border bg-slate-50 dark:bg-slate-800 border-slate-200 text-slate-700 dark:border-slate-705 dark:text-slate-300 capitalize disabled:opacity-50"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="admin">Administrator</option>
                        </select>
                      </td>

                      {/* Status label */}
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] font-mono capitalize ${
                          user.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' 
                            : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400'
                        }`}>
                          {user.status}
                        </span>
                      </td>

                      {/* Registration timestamp */}
                      <td className="px-4 py-3 font-mono text-[10px] opacity-70">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Seeded Account'}
                      </td>

                      {/* Actions Status toggler toggle */}
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={() => handleToggleStatus(user.id, user.status)}
                          className={`inline-flex items-center space-x-1 px-3 py-1.5 font-bold rounded-lg text-[10.5px] cursor-pointer transition capitalize disabled:opacity-50 ${
                            user.status === 'active'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-slate-800 dark:text-rose-400'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-slate-800 dark:text-emerald-400'
                          }`}
                        >
                          <span>{user.status === 'active' ? 'Suspend Account' : 'Restore Account'}</span>
                        </button>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
}
