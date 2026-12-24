import archivedPosts from '../mock-data/blog-data';

// These entries were historically bundled with the site and are not database posts.
export const getArchivedPosts = () => archivedPosts.map(post => ({
    ...post,
    id: `archive-${post.slug}`,
    createdAt: null,
    archived: true,
}));

export const mergePosts = (posts) => {
    const saved = Array.isArray(posts) ? posts : [];
    const slugs = new Set(saved.map(post => post.slug));
    return [...saved, ...getArchivedPosts().filter(post => !slugs.has(post.slug))];
};

export const getArchivedPost = slug => getArchivedPosts().find(post => post.slug === slug);
