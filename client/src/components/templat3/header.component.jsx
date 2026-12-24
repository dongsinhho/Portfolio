import React, { useState, useEffect, useContext } from 'react';
import { Link, NavLink } from 'react-router-dom';
import '../../styles/template-style/header.component.css';
import { DataContext } from '../../context/DataProvider';

const Header = () => {
    const [theme, setTheme] = useState(() => localStorage.getItem('dark-mode') === 'true' ? 'dark' : 'light');
    const { token: [accessToken] } = useContext(DataContext);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('dark-mode', theme === 'dark');
    }, [theme]);

    return (
        <header>
            <div className="navbar">
                <div className="logo">
                    <Link to="/" aria-label="Hndsinh, home"><span className="bracket">&lt;</span>hnds<span className="dot">.</span>dev<span className="bracket">/&gt;</span></Link>
                </div>
                <div className="nav-links">
                    <nav aria-label="Main navigation">
                        <ul>
                            <li><NavLink className="link" to="/about">About</NavLink></li>
                            <li><NavLink className="link" to="/blog">Blog</NavLink></li>
                            <li><NavLink className="link" to="/projects">Projects</NavLink></li>
                            {accessToken && <li><NavLink className="link" to="/admin">Admin</NavLink></li>}
                        </ul>
                    </nav>
                    <button className="theme" type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                        aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}>
                        {theme === 'light' ? <span aria-hidden="true">☾</span> : <span aria-hidden="true">☀</span>}
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;
