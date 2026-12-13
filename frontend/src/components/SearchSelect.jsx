import { useEffect, useMemo, useRef, useState } from 'react';

// Dropdown yang bisa diketik: ketik nama/kode untuk menyaring pilihan
export default function SearchSelect({ label, options, value, onChange, allLabel = 'Semua' }) {
  const selected = options.find((o) => String(o.value) === String(value));
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const choose = (v) => {
    onChange(v);
    setQuery('');
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    if (e.key === 'Enter') {
      e.preventDefault();
      if (matches.length > 0) choose(matches[0].value);
    }
  };

  return (
    <div className="field search-select" ref={wrapRef}>
      <span>{label}</span>
      <input
        value={open ? query : selected ? selected.label : ''}
        placeholder={open ? 'Ketik nama atau kode...' : allLabel}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul className="options">
          <li className="option" onClick={() => choose('')}>
            {allLabel}
          </li>
          {matches.map((o) => (
            <li
              key={o.value}
              className={`option ${String(o.value) === String(value) ? 'active' : ''}`}
              onClick={() => choose(o.value)}
            >
              {o.label}
            </li>
          ))}
          {matches.length === 0 && <li className="option muted">Tidak ditemukan</li>}
        </ul>
      )}
    </div>
  );
}