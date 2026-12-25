import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/pages-style/home-page.component.css';
import { GetAllBlogs } from '../../api/BlogApi';
import useAxios from '../../hooks/useAxios';
import CardSection from '../organisms/card.section';

const Homepage = () => {
    const axios = useAxios();
    const [posts, setPosts] = useState([]);
    const [status, setStatus] = useState('loading');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        setStatus('loading');
        GetAllBlogs(axios).then(result => {
            if (!active) return;
            const data = Array.isArray(result?.data) ? result.data : [];
            setPosts([...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
            setStatus('ready');
        }).catch(() => { if (active) setStatus('error'); });
        return () => { active = false; };
    }, [axios, attempt]);

    return (
        <div className="container home-page">
            <section className="home-hero" aria-labelledby="home-title">
                <p className="home-eyebrow">SOFTWARE ENGINEER · BACKEND DEVELOPER</p>
                <h1 id="home-title">Hello, I'm <span>Hồ Ngọc Đông Sinh.</span></h1>
                <p className="home-summary">I build backend systems and enjoy sharing what I learn about software, networks, and the tools behind them.</p>
                <div className="home-actions">
                    <Link className="home-primary" to="/projects">Explore my projects <span aria-hidden="true">↗</span></Link>
                    <Link className="home-secondary" to="/about">More about me <span aria-hidden="true">→</span></Link>
                </div>
                <div className="home-social" aria-label="Social links">
                    <a href="https://github.com/dongsinhho" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
                    <a href="https://www.linkedin.com/in/hongocdongsinh" target="_blank" rel="noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
                    <a href="mailto:sinhvua@gmail.com">Email <span aria-hidden="true">↗</span></a>
                </div>
            </section>
            <section className="post-section" aria-labelledby="latest-posts">
                <div className="post-section-title"><div><p className="home-eyebrow">NOTES & IDEAS</p><h2 id="latest-posts">Latest posts</h2></div><Link to="/blog">All posts →</Link></div>
                {status === 'loading' && <p role="status">Loading posts…</p>}
                {status === 'error' && <div className="empty-state" role="alert"><p>Posts are unavailable right now.</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
                {status === 'ready' && (posts.length ? <CardSection blogData={posts} /> : <p className="empty-state">No posts yet. Check back soon.</p>)}
            </section>
        </div>
    );
};

export default Homepage;
