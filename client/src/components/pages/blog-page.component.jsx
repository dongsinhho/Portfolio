import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import BlogTitle from '../molecules/blog-title';
import '../../styles/pages-style/blog-page.component.css';
import NotFound from '../templat3/not-found.component';
import ScrollIndicator from '../templat3/scroll-indicator.component';
import ScrollTop from '../molecules/scroll-top';
import GoBack from '../molecules/go-back';
import { GetBlogBySlug } from '../../api/BlogApi';
import useAxios from '../../hooks/useAxios';
import Loader from '../atoms/loader';
import DOMPurify from 'dompurify';
import { getArchivedPost } from '../../utils/archivedPosts';

const Blog = () => {
    const axios = useAxios();
    const { slug } = useParams();
    const [blog, setBlog] = useState(null);
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        let active = true;
        setStatus('loading');
        GetBlogBySlug(axios, slug).then(res => {
            if (!active) return;
            setBlog(res.data?.data || null);
            setStatus(res.data?.data ? 'ready' : 'missing');
        }).catch(error => {
            if (!active) return;
            const archived = getArchivedPost(slug);
            if (archived) { setBlog(archived); setStatus('ready'); }
            else setStatus(error.response?.status === 404 ? 'missing' : 'error');
        });
        return () => { active = false; };
    }, [slug, axios]);

    if (status === 'loading') return <Loader />;
    if (status === 'missing') return <NotFound isBlog />;
    if (status === 'error') return <div className="container"><p role="alert">This post is unavailable right now. Please try again later.</p><GoBack /></div>;
    return (
        <article className="blog-container">
            <BlogTitle blog={{ ...blog, categories: Array.isArray(blog.categories) ? blog.categories : [] }} />
            {blog.archived && <p className="archive-notice">Archived from the original site. This post is stored in the site source.</p>}
            <ScrollIndicator />
            {blog.content ? <div className="blog-content" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(blog.content) }} /> : <p className="empty-state">The content for this archived post is not available.</p>}
            <div className="blog-footer"><GoBack /><ScrollTop /></div>
        </article>
    );
};
export default Blog;
