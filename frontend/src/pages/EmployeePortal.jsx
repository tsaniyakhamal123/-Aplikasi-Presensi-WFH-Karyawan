import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth.jsx';
import { api } from '../api';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import Badge from '../components/Badge.jsx';
import { formatDateTime } from '../components/PhotoModal.jsx';

const MAX_SIZE = 2 * 1024 * 1024;

const dayWib = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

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
  const [history, setHistory] = useState(null); // null = belum dimuat

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await api.myAttendances());
    } catch {
      /* diabaikan: 401 sudah ditangani di api.js */
    }
  }, []);

  // Muat saat dibuka, saat tab difokuskan lagi, dan tiap 30 detik,
  // sehingga presensi yang dihapus HRD ikut hilang dari riwayat.
  useEffect(() => {
    loadHistory();
    const t = setInterval(loadHistory, 30000);
    window.addEventListener('focus', loadHistory);
    return () => {
      clearInterval(t);
      window.removeEventListener('focus', loadHistory);
    };
  }, [loadHistory]);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const sudahHariIni =
    history !== null && history.some((h) => dayWib(h.checkInAt) === dayWib(now));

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
      await api.checkIn(file);
      setSuccess('Presensi berhasil tercatat. Terima kasih!');
      setFile(null);
      setPreview(null);
      await loadHistory();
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

      {history !== null && (
        <div className={`notice ${sudahHariIni ? 'notice-ok' : 'notice-warn'}`}>
          {sudahHariIni
            ? 'Anda sudah presensi WFH hari ini.'
            : 'Anda belum presensi WFH hari ini.'}
        </div>
      )}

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
          <Button
            className="block"
            onClick={submit}
            disabled={!file || sudahHariIni}
            loading={loading}
          >
            ⚡ KIRIM PRESENSI & FOTO BUKTI (CLOCK-IN)
          </Button>
        </section>

        <section className="card">
          <h2>Riwayat Presensi Terakhir</h2>
          <p className="muted small">Data presensi kamu yang tercatat di server.</p>
          {history !== null && history.length === 0 && (
            <p className="muted">Belum ada presensi.</p>
          )}
          <ul className="history">
            {(history || []).map((h) => (
              <li key={h.id}>
                <span>{formatDateTime(h.checkInAt)}</span>
                <Badge>Tercatat</Badge>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}