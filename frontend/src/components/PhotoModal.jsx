import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from './Modal.jsx';
import Alert from './Alert.jsx';

// Foto bukti butuh token, jadi diambil lewat fetch lalu dibuat object URL
export default function PhotoModal({ attendance, onClose }) {
  const [src, setSrc] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let url;
    let cancelled = false;
    api
      .photo(attendance.id)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attendance.id]);

  return (
    <Modal title={`Foto bukti: ${attendance.fullName || 'Karyawan'} (${attendance.employeeCode || '-'})`} onClose={onClose}>
      <Alert>{error}</Alert>
      {!src && !error && <p className="muted">Memuat foto...</p>}
      {src && <img className="proof-img" src={src} alt="Foto bukti WFH" />}
      <p className="muted small">{formatDateTime(attendance.checkInAt)}</p>
    </Modal>
  );
}

export function formatDateTime(iso) {
  return (
    new Date(iso).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }) + ' WIB'
  );
}