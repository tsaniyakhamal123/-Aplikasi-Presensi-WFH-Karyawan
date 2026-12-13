import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth.jsx';
import { api } from '../api';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import Badge from '../components/Badge.jsx';
import { formatDateTime } from '../components/PhotoModal.jsx';

const MAX_SIZE = 2 * 1024 * 1024;

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function EmployeePortal() {
  const { user, logout } = useAuth();
  const now = useClock();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);

  const historyKey = `riwayat-${user.id}`;
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(historyKey)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pick = (f) => {
    setError('');
    setSuccess('');
    if (!f) return;
    if (!['image/jpeg', 'image/png'].includes(f.type)) {
      return setError('Foto harus berformat JPG atau PNG');
    }
    if (f.size > MAX_SIZE) return setError('Ukuran foto maksimal 2 MB');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.checkIn(file);
      const next = [{ id: res.id, checkInAt: res.checkInAt }, ...history].slice(0, 5);
      setHistory(next);
      localStorage.setItem(historyKey, JSON.stringify(next));
      setSuccess('Absensi berhasil tercatat. Terima kasih!');
      setFile(null);
      setPreview(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const dateText = now.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const timeText = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false });

  return (
    <div className="page">
      <header className="topbar">
        <div className="card hello">
          <div className="avatar">{user.fullName.charAt(0)}</div>
          <div>
            <strong>Halo, {user.fullName}</strong>
            <div className="muted small">Portal Karyawan · WFH</div>
          </div>
        </div>
        <div className="card clock">
          <div>
            <strong>{dateText}</strong>
            <div className="clock-time">{timeText} WIB</div>
          </div>
          <Button variant="ghost" onClick={logout}>
            Keluar
          </Button>
        </div>
      </header>

      <main className="grid-2">
        <section className="card">
          <h2>Capture / Upload Foto Bukti WFH</h2>
          <div
            className={`dropzone ${drag ? 'drag' : ''}`}
            onClick={() => inputRef.current.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pick(e.dataTransfer.files[0]);
            }}
          >
            {preview ? (
              <img src={preview} alt="Pratinjau" className="preview" />
            ) : (
              <>
                <div className="drop-icon">📷</div>
                <p>Klik atau seret foto ke sini</p>
                <p className="muted small">JPG / PNG, maksimal 2 MB</p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png"
              capture="user"
              hidden
              onChange={(e) => pick(e.target.files[0])}
            />
          </div>
          {file && (
            <p className="muted small">
              {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </p>
          )}
          <Alert>{error}</Alert>
          <Alert tone="success">{success}</Alert>
          <Button className="block" onClick={submit} disabled={!file} loading={loading}>
            ⚡ KIRIM ABSENSI & FOTO BUKTI (CLOCK-IN)
          </Button>
        </section>

        <section className="card">
          <h2>Riwayat Absensi Terakhir</h2>
          <p className="muted small">Absensi yang kamu kirim dari perangkat ini.</p>
          {history.length === 0 && <p className="muted">Belum ada absensi.</p>}
          <ul className="history">
            {history.map((h) => (
              <li key={h.id}>
                <span>{formatDateTime(h.checkInAt)}</span>
                <Badge>Terkirim</Badge>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}