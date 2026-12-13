import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import Alert from '../components/Alert.jsx';
import PasswordField from '../components/PasswordField.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('EMPLOYEE');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password, role);
      navigate(user.role === 'HRD' ? '/hrd/karyawan' : '/absen', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={submit}>
        <div className="login-head">
          <h1>PORTAL PRESENSI WFH</h1>
          <p className="muted">Secure authentication</p>
        </div>

        <div className="tabs">
          {['EMPLOYEE', 'HRD'].map((r) => (
            <button
              type="button"
              key={r}
              className={`tab ${role === r ? 'active' : ''}`}
              onClick={() => setRole(r)}
            >
              {r === 'EMPLOYEE' ? 'Employee' : 'HRD'}
            </button>
          ))}
        </div>

        <Field
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@perusahaan.com"
          required
        />
        <PasswordField
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
        <Alert>{error}</Alert>
        <Button type="submit" loading={loading} className="block">
          MASUK KE SISTEM →
        </Button>
      </form>
    </div>
  );
}