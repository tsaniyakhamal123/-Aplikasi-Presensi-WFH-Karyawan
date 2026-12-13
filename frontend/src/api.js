const EMPLOYEE_API = import.meta.env.VITE_EMPLOYEE_API || 'http://localhost:3001';
const ATTENDANCE_API = import.meta.env.VITE_ATTENDANCE_API || 'http://localhost:3002';

export const getToken = () => localStorage.getItem('token');

async function request(base, path, { method = 'GET', body, form, blob } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(base + path, {
      method,
      headers,
      body: form || (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new Error('Server tidak dapat dihubungi. Pastikan kedua service backend menyala.');
  }

  if (!res.ok) {
    // Token kedaluwarsa: paksa login ulang (kecuali saat memang sedang login)
    if (res.status === 401 && path !== '/auth/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    const data = await res.json().catch(() => ({}));
    const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(msg || 'Terjadi kesalahan');
  }
  return blob ? res.blob() : res.json();
}

const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  // employee-service (3001)
  login: (email, password, role) =>
    request(EMPLOYEE_API, '/auth/login', { method: 'POST', body: { email, password, role } }),
  listEmployees: () => request(EMPLOYEE_API, '/employees'),
  createEmployee: (data) => request(EMPLOYEE_API, '/employees', { method: 'POST', body: data }),
  updateEmployee: (id, data) =>
    request(EMPLOYEE_API, `/employees/${id}`, { method: 'PATCH', body: data }),

  // attendance-service (3002)
  checkIn: (file) => {
    const form = new FormData();
    form.append('photo', file);
    return request(ATTENDANCE_API, '/attendances', { method: 'POST', form });
  },
  myAttendances: () => request(ATTENDANCE_API, '/attendances/me'),
  listAttendances: (filters) => request(ATTENDANCE_API, `/attendances${qs(filters)}`),
  deleteAttendance: (id) =>
    request(ATTENDANCE_API, `/attendances/${id}`, { method: 'DELETE' }),
  photo: (id) => request(ATTENDANCE_API, `/attendances/${id}/photo`, { blob: true }),
};