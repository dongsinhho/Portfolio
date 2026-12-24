import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/pages-style/admin-page.component.css';
import useAxios from '../../hooks/useAxios';
import { HandleLogout } from '../../api/UserApi';
import { DataContext } from '../../context/DataProvider';
import { DeleteBlogById, GetAllBlogs } from '../../api/BlogApi';
import Loader from '../atoms/loader';

const Admin = () => {
    const axios = useAxios();
    const navigate = useNavigate();
    const { token: [, setAccessToken] } = useContext(DataContext);
    const [posts, setPosts] = useState([]);
    const [status, setStatus] = useState('loading');
    const [error, setError] = useState('');
    const [deleting, setDeleting] = useState(null);

    const load = useCallback(async () => {
        setStatus('loading');
        try {
            const result = await GetAllBlogs(axios);
            setPosts(Array.isArray(result?.data) ? result.data : []);
            setStatus('ready');
        } catch {
            setStatus('error');
        }
    }, [axios]);
    useEffect(() => { load(); }, [load]);

    const remove = async (post) => {
        if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
        setDeleting(post.id); setError('');
        try {
            await DeleteBlogById(axios, post.id);
            setPosts(current => current.filter(item => item.id !== post.id));
        } catch { setError('Could not delete this post. Please try again.'); }
        finally { setDeleting(null); }
    };
    const logout = async () => {
        try { await HandleLogout(axios); } catch { /* Clear local session even if the server is unavailable. */ }
        axios.deleteRefreshTokenFromCookie();
        setAccessToken('');
        navigate('/login', { replace: true });
    };

    return (
        <div className="container">
            <div className="page-title"><h1>Blog manager</h1><p className="admin-subtitle">Create and manage your posts.</p></div>
            <div className="list-button"><Link className="admin-button admin-primary" to="/write">New post</Link><button className="admin-button" type="button" onClick={logout}>Sign out</button></div>
            {error && <p className="admin-error" role="alert">{error}</p>}
            {status === 'loading' && <Loader />}
            {status === 'error' && <div className="empty-state" role="alert">Could not load posts. <button className="action-list" type="button" onClick={load}>Try again</button></div>}
            {status === 'ready' && (posts.length ? <div className="admin-blog-list">{posts.map(post => (
                <article className="admin-blog-item" key={post.id}><h2>{post.title}</h2><p>{post.description}</p>
                    <div className="admin-actions"><Link className="action-list" to={`/write/${post.id}`}>Edit<span className="sr-only"> {post.title}</span></Link><button className="action-list" type="button" disabled={deleting !== null} onClick={() => remove(post)}>{deleting === post.id ? 'Deleting…' : 'Delete'}<span className="sr-only"> {post.title}</span></button></div>
                </article>
            ))}</div> : <p className="empty-state">No posts yet. Create your first post to get started.</p>)}
        </div>
    );
};
export default Admin;
