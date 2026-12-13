import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import Button from '../components/Button.jsx';
import DateField from '../components/DateField.jsx';
import SearchSelect from '../components/SearchSelect.jsx';
import Alert from '../components/Alert.jsx';
import Modal from '../components/Modal.jsx';
import PhotoModal, { formatDateTime } from '../components/PhotoModal.jsx';

export default function Monitoring() {
  const [employees, setEmployees] = useState([]);
  const [filters, setFilters] = useState({ employeeId: '', from: '', to: '' });
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.listAttendances(filters));
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    api.listEmployees().then(setEmployees).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    setDeleting(true);
    setNotice('');
    try {
      await api.deleteAttendance(toDelete.id);
      setNotice('Presensi berhasil dihapus.');
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
      setToDelete(null);
      load();
    }
  };

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  const options = useMemo(
    () => employees.map((e) => ({ value: e.id, label: `${e.employeeCode} · ${e.fullName}` })),
    [employees],
  );
  const selectedEmployee = employees.find((e) => String(e.id) === String(filters.employeeId));

  const stats = useMemo(() => {
    const day = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const today = day(new Date());
    return {
      total: rows.length,
      people: new Set(rows.map((r) => r.employeeId)).size,
      today: rows.filter((r) => day(r.checkInAt) === today).length,
    };
  }, [rows]);

  return (
    <>
      <div className="content-head">
        <h1>Dashboard HRD: Monitoring Presensi</h1>
      </div>

      <div className="card filters">
        <SearchSelect
          label="Filter karyawan"
          options={options}
          value={filters.employeeId}
          onChange={(v) => setFilters({ ...filters, employeeId: v })}
          allLabel="Semua karyawan"
        />
        <DateField label="Dari" value={filters.from} onChange={set('from')} />
        <DateField label="Sampai" value={filters.to} onChange={set('to')} />
        <Button
          variant="ghost"
          onClick={() => setFilters({ employeeId: '', from: '', to: '' })}
        >
          Reset Date
        </Button>
        <Button variant="ghost" onClick={load}>
          Refresh
        </Button>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="muted small">
            {selectedEmployee ? `Total presensi ${selectedEmployee.fullName}` : 'Total presensi'}
          </span>
          <strong>{stats.total}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">Karyawan yang presensi</span>
          <strong>{stats.people}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">Presensi hari ini</span>
          <strong>{stats.today}</strong>
        </div>
      </div>

      <Alert>{error}</Alert>
      <Alert tone="success">{notice}</Alert>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tanggal & Waktu (WIB)</th>
              <th>Kode</th>
              <th>Nama Karyawan</th>
              <th>Foto Bukti</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="5" className="muted center">
                  Memuat...
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan="5" className="muted center">
                  Belum ada data presensi
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{formatDateTime(r.checkInAt)}</td>
                <td>{r.employeeCode || '-'}</td>
                <td>{r.fullName || `ID ${r.employeeId}`}</td>
                <td>
                  <Button variant="ghost" onClick={() => setSelected(r)}>
                    Lihat foto
                  </Button>
                </td>
                <td>
                  <Button variant="danger" onClick={() => setToDelete(r)}>
                    Hapus
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && <PhotoModal attendance={selected} onClose={() => setSelected(null)} />}

      {toDelete && (
        <Modal title="Hapus presensi?" onClose={() => setToDelete(null)}>
          <p>
            Presensi <strong>{toDelete.fullName || `ID ${toDelete.employeeId}`}</strong> pada{' '}
            {formatDateTime(toDelete.checkInAt)} beserta foto buktinya akan dihapus permanen.
          </p>
          <div className="actions">
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Ya, hapus
            </Button>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              Batal
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}