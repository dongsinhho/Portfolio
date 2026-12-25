import { useEffect, useMemo, useState } from 'react';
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
import { prepareArticle } from '../../utils/prepareArticle';
import ArticleOverview from '../molecules/ArticleOverview';
import { isImportedPost } from '../../utils/importedPosts';

const Blog = () => {
    const axios = useAxios();
    const { slug } = useParams();
    const [blog, setBlog] = useState(null);
    const [status, setStatus] = useState('loading');
    const [attempt, setAttempt] = useState(0);
    const article = useMemo(() => prepareArticle(blog?.content, { escapeCodeMarkup: isImportedPost(blog?.id) }), [blog?.content, blog?.id]);

    useEffect(() => {
        let active = true;
        setStatus('loading');
        GetBlogBySlug(axios, slug).then(res => {
            if (!active) return;
            setBlog(res.data?.data || null);
            setStatus(res.data?.data ? 'ready' : 'missing');
        }).catch(error => {
            if (!active) return;
            setStatus(error.response?.status === 404 ? 'missing' : 'error');
        });
        return () => { active = false; };
    }, [slug, axios, attempt]);

    if (status === 'loading') return <Loader />;
    if (status === 'missing') return <NotFound isBlog />;
    if (status === 'error') return <div className="container"><div className="empty-state" role="alert"><p>This post is unavailable right now.</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div><GoBack /></div>;
    return (
        <article className="blog-container">
            <BlogTitle blog={{ ...blog, categories: Array.isArray(blog.categories) ? blog.categories : [] }} />
            {isImportedPost(blog.id) && <p className="archive-notice">Archived</p>}
            <ScrollIndicator />
            <ArticleOverview slug={slug} />
            {article.headings.length >= 2 && <nav className="article-toc" aria-label="Table of contents"><h2>In this article</h2><ol>{article.headings.map(heading => <li key={heading.id}><a href={`#${heading.id}`}>{heading.title}</a></li>)}</ol></nav>}
            {blog.content ? <div className="blog-content" dangerouslySetInnerHTML={{ __html: article.html }} /> : <p className="empty-state">The content for this post is not available.</p>}
            <div className="blog-footer"><GoBack /><ScrollTop /></div>
        </article>
    );
};
export default Blog;
