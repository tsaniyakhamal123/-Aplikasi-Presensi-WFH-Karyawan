import Field from './Field.jsx';

// Input tanggal: kalender langsung terbuka saat kolom diklik (bukan hanya ikonnya)
export default function DateField({ label, ...props }) {
  const openPicker = (e) => {
    try {
      e.target.showPicker();
    } catch {
      // browser lama tidak mendukung showPicker; kalender tetap bisa dibuka lewat ikon
    }
  };
  return <Field label={label} type="date" onClick={openPicker} {...props} />;
}