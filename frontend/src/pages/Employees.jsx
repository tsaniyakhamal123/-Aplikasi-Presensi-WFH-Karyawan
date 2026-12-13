import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import Badge from '../components/Badge.jsx';
import Alert from '../components/Alert.jsx';
import PasswordField from '../components/PasswordField.jsx';

const EMPTY = {
  employeeCode: '',
  fullName: '',
  email: '',
  password: '',
  position: '',
  phone: '',
  role: 'EMPLOYEE',
};

function EmployeeForm({ employee, onClose, onSaved }) {
  const editing = Boolean(employee);
  const [form, setForm] = useState(
    editing ? { ...EMPTY, ...employee, password: '', position: employee.position || '', phone: employee.phone || '' } : EMPTY,
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (editing) {
        const data = {
          employeeCode: form.employeeCode,
          fullName: form.fullName,
          email: form.email,
          position: form.position || null,
          phone: form.phone || null,
          role: form.role,
        };
        if (form.password) data.password = form.password;
        await api.updateEmployee(employee.id, data);
      } else {
        await api.createEmployee({
          ...form,
          position: form.position || undefined,
          phone: form.phone || undefined,
        });
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={editing ? 'Ubah Data Karyawan' : 'Tambah Karyawan Baru'} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Field label="Kode Karyawan" value={form.employeeCode} onChange={set('employeeCode')} required />
        <Field label="Nama Lengkap" value={form.fullName} onChange={set('fullName')} required />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} required />
        <PasswordField
          label={editing ? 'Password baru (opsional)' : 'Password'}
          value={form.password}
          onChange={set('password')}
          minLength={6}
          required={!editing}
        />
        <Field label="Jabatan" value={form.position} onChange={set('position')} />
        <Field label="Telepon" value={form.phone} onChange={set('phone')} />
        <Field label="Role" as="select" value={form.role} onChange={set('role')}>
          <option value="EMPLOYEE">EMPLOYEE</option>
          <option value="HRD">HRD</option>
        </Field>
        <div className="full">
          <Alert>{error}</Alert>
        </div>
        <div className="full actions">
          <Button type="submit" loading={loading}>
            Simpan Karyawan
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function Employees() {
  const [list, setList] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'new' | employee object

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setList(await api.listEmployees());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((e) =>
      [e.employeeCode, e.fullName, e.email, e.position].some((v) => (v || '').toLowerCase().includes(q)),
    );
  }, [list, search]);

  const toggleActive = async (e) => {
    try {
      await api.updateEmployee(e.id, { isActive: !e.isActive });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="content-head">
        <h1>Kelola Data Master Karyawan</h1>
        <div className="head-actions">
          <input
            className="search"
            placeholder="Cari nama, kode, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button onClick={() => setModal('new')}>+ Tambah Karyawan</Button>
        </div>
      </div>
      <Alert>{error}</Alert>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Lengkap</th>
              <th>Email</th>
              <th>Jabatan</th>
              <th>Telepon</th>
              <th>Role</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="8" className="muted center">
                  Memuat...
                </td>
              </tr>
            )}
            {!loading && shown.length === 0 && (
              <tr>
                <td colSpan="8" className="muted center">
                  Tidak ada data
                </td>
              </tr>
            )}
            {shown.map((e) => (
              <tr key={e.id}>
                <td>{e.employeeCode}</td>
                <td>{e.fullName}</td>
                <td>{e.email}</td>
                <td>{e.position || '-'}</td>
                <td>{e.phone || '-'}</td>
                <td>
                  <Badge tone={e.role === 'HRD' ? 'blue' : 'gray'}>{e.role}</Badge>
                </td>
                <td>
                  <Badge tone={e.isActive ? 'green' : 'red'}>{e.isActive ? 'ACTIVE' : 'NONAKTIF'}</Badge>
                </td>
                <td>
                  <div className="row-actions">
                    <Button variant="ghost" onClick={() => setModal(e)}>
                      Ubah
                    </Button>
                    <Button variant="ghost" onClick={() => toggleActive(e)}>
                      {e.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <EmployeeForm
          employee={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
    </>
  );
}