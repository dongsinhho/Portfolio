import { useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../../styles/pages-style/login-page.component.css';
import { DataContext } from '../../context/DataProvider';
import routes from '../../utils/routes';
import { HandleLogin } from '../../api/UserApi';
import useAxios from '../../hooks/useAxios';

const Login = () => {
    const axios = useAxios();
    const { token: [, setAccessToken] } = useContext(DataContext);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from?.pathname || routes.admin.path;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
            setError('Enter a valid email address and your password.');
            return;
        }
        setBusy(true);
        try {
            const result = await HandleLogin(axios, email.trim(), password);
            if (!result?.accessToken) throw new Error('Missing access token');
            axios.saveRefreshTokenToCookie(result.refreshToken);
            setAccessToken(result.accessToken);
            setPassword('');
            navigate(from, { replace: true });
        } catch (err) {
            setError(err.response?.status === 401 ? 'Email or password is incorrect.' : 'Unable to sign in. Please try again.');
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="container">
            <div className="page-title"><h1>Sign in</h1><p className="login-intro">Access your blog dashboard.</p></div>
            <form className="login-content" onSubmit={handleSubmit} noValidate>
                <label htmlFor="login-email">Email</label>
                <input id="login-email" className="inputBox" type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required />
                <label htmlFor="login-password">Password</label>
                <input id="login-password" className="inputBox" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required />
                {error && <p className="login-error" role="alert">{error}</p>}
                <button className="inputButton" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <span aria-hidden="true">→</span></button>
            </form>
        </div>
    );
};
export default Login;
