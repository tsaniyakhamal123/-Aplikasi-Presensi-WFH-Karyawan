import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import EmployeePortal from './pages/EmployeePortal.jsx';
import HrdLayout from './pages/HrdLayout.jsx';
import Employees from './pages/Employees.jsx';
import Monitoring from './pages/Monitoring.jsx';

const home = (user) => (!user ? '/login' : user.role === 'HRD' ? '/hrd/karyawan' : '/absen');

function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={home(user)} replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={home(user)} replace /> : <Login />} />
      <Route
        path="/absen"
        element={
          <RequireRole role="EMPLOYEE">
            <EmployeePortal />
          </RequireRole>
        }
      />
      <Route
        path="/hrd"
        element={
          <RequireRole role="HRD">
            <HrdLayout />
          </RequireRole>
        }
      >
        <Route index element={<Navigate to="karyawan" replace />} />
        <Route path="karyawan" element={<Employees />} />
        <Route path="monitoring" element={<Monitoring />} />
      </Route>
      <Route path="*" element={<Navigate to={home(user)} replace />} />
    </Routes>
  );
}