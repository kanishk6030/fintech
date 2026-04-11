import React, { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/client';

const Users = ({ currentUser }) => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [updateError, setUpdateError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    role: 'all',
    status: 'all',
  });

  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true);
      setError('');

      try {
        const response = await apiClient.get('/users');
        setUsers(Array.isArray(response?.data?.data) ? response.data.data : []);
      } catch (fetchError) {
        setError(getApiErrorMessage(fetchError, 'Failed to load users.'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdateUser = async (userId, payload) => {
    if (!userId) return;
    setUpdatingUserId(userId);
    setUpdateError('');

    try {
      const response = await apiClient.patch(`/users/${userId}`, payload);
      const updated = response?.data?.data;
      if (updated) {
        setUsers((previous) =>
          previous.map((user) =>
            user._id === userId
              ? { ...user, role: updated.role, isActive: updated.isActive }
              : user
          )
        );
      }
    } catch (updateErrorValue) {
      setUpdateError(getApiErrorMessage(updateErrorValue, 'Failed to update user.'));
    } finally {
      setUpdatingUserId(null);
    }
  };

  const filteredUsers = users.filter((user) => {
    const query = filters.search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      user.name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query);

    const matchesRole =
      filters.role === 'all' || (filters.role === 'user' && user.role === 'user') || (filters.role === 'admin' && user.role === 'admin');

    const matchesStatus =
      filters.status === 'all' || (filters.status === 'active' && user.isActive) || (filters.status === 'inactive' && !user.isActive);

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-teal-900 text-white p-7 md:p-10 shadow-xl shadow-slate-900/25">
        <p className="text-xs uppercase tracking-[0.18em] text-teal-200">Administration</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-2">User Management</h1>
        <p className="text-slate-200 mt-3">Signed in as {currentUser?.name} ({currentUser?.role}).</p>
      </section>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      {updateError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">{updateError}</div>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
          <h2 className="text-lg font-bold text-slate-900">Total Users: {users.length}</h2>
          <form
            className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 text-xs"
            aria-label="Filter users"
          >
            <div>
              <label
                htmlFor="user-search"
                className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
              >
                Search
              </label>
              <input
                id="user-search"
                name="search"
                type="text"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Name or email"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-100 focus:border-teal-500"
              />
            </div>
            <div>
              <label
                htmlFor="user-role-filter"
                className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
              >
                Role
              </label>
              <select
                id="user-role-filter"
                name="role"
                value={filters.role}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-100 focus:border-teal-500"
              >
                <option value="all">All</option>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="user-status-filter"
                className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
              >
                Status
              </label>
              <select
                id="user-status-filter"
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-teal-100 focus:border-teal-500"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </form>
        </div>

        {isLoading ? (
          <p className="text-sm text-slate-600">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-slate-600">
            No users found yet. New accounts appear here after people sign up or you invite them.
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="text-sm text-slate-600">No users match the current filters.</p>
        ) : (
          <div className="space-y-3" aria-label="User list">
            {filteredUsers.map((user) => {
              const isUpdating = updatingUserId === user._id;
              return (
                <article
                  key={user._id}
                  className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)] items-center gap-4 p-4 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <label
                        htmlFor={`role-${user._id}`}
                        className="uppercase tracking-[0.12em] text-slate-500 font-semibold"
                      >
                        Role
                      </label>
                      <select
                        id={`role-${user._id}`}
                        aria-label={`Change role for ${user.name}`}
                        value={user.role}
                        onChange={(event) =>
                          handleUpdateUser(user._id, { role: event.target.value })
                        }
                        disabled={isUpdating}
                        className="rounded-xl border border-slate-300 px-2 py-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-100 focus:border-teal-500"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="uppercase tracking-[0.12em] text-slate-500 font-semibold">Status</span>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <span className="sr-only">Toggle active status</span>
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={Boolean(user.isActive)}
                          onChange={(event) =>
                            handleUpdateUser(user._id, { isActive: event.target.checked })
                          }
                          disabled={isUpdating}
                          aria-label={`Toggle active status for ${user.name}`}
                        />
                        <span
                          className="w-9 h-5 flex items-center rounded-full border border-slate-300 bg-slate-100 peer-checked:bg-emerald-500 peer-checked:border-emerald-500 transition-colors"
                          aria-hidden="true"
                        >
                          <span className="w-4 h-4 bg-white rounded-full shadow transform translate-x-0 peer-checked:translate-x-4 transition-transform" />
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${user.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </label>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Users;
