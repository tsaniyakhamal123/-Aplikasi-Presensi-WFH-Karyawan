import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Button from '../components/Button.jsx';

export default function HrdLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="hrd">
      <aside className="sidebar">
        <div className="brand">
          <span>🏢</span> Data Karyawan
        </div>
        <nav>
          <NavLink to="/hrd/karyawan">👥 Master Karyawan</NavLink>
          <NavLink to="/hrd/monitoring">🕒 Monitoring Absensi</NavLink>
        </nav>
        <div className="sidebar-foot">
          <div className="muted small">Masuk sebagai</div>
          <strong>{user.fullName}</strong>
          <Button variant="ghost" onClick={logout} className="block">
            Keluar
          </Button>
        </div>
      </aside>
      <section className="content">
        <Outlet />
      </section>
    </div>
  );
}