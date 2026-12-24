import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/pages-style/blogs-page.component.css';
import { GetAllBlogs } from '../../api/BlogApi';
import useAxios from '../../hooks/useAxios';
import Loader from '../atoms/loader';
import { mergePosts } from '../../utils/archivedPosts';

const Blogs = () => {
    const axios = useAxios();
    const [posts, setPosts] = useState([]);
    const [status, setStatus] = useState('loading');
    const [query, setQuery] = useState('');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        setStatus('loading');
        GetAllBlogs(axios).then(result => {
            if (!active) return;
            const data = Array.isArray(result?.data) ? result.data : [];
            setPosts(mergePosts([...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))));
            setStatus('ready');
        }).catch(() => { if (active) { setPosts(mergePosts([])); setStatus('error'); } });
        return () => { active = false; };
    }, [axios, attempt]);

    const search = query.trim().toLocaleLowerCase();
    const visible = posts.filter(post => `${post.title} ${post.description || ''}`.toLocaleLowerCase().includes(search));
    return (
        <div className="container blog-page">
            <div className="section-heading"><p className="home-eyebrow">NOTES & IDEAS</p><h1>Blog</h1><p>Thoughts on software, systems, and things I learn along the way.</p></div>
            <label className="blog-search">Search posts<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by title or topic" /></label>
            {status === 'loading' && <Loader />}
            {status === 'error' && <div className="empty-state" role="alert"><p>Live posts are unavailable. Showing archived posts.</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
            {status !== 'loading' && (visible.length ? <div className="blog-list">
                {visible.map(post => <article className="blog-item" key={post.id}><h2>{post.title}</h2>{post.archived && <p>Archived from the original site</p>}<p>{post.description}</p>{post.slug && <Link to={`/blog/${encodeURIComponent(post.slug)}`}>Read post →</Link>}</article>)}
            </div> : <p className="empty-state" role="status">{search ? 'No posts match your search.' : 'No posts yet. Check back soon.'}</p>)}
        </div>
    );
};
export default Blogs;
