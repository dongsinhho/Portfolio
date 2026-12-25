import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Header from './components/templat3/header.component';
import Homepage from './components/pages/home-page.component';
import Projects from './components/pages/projects-page.component';
import Blogs from './components/pages/blogs-page.component';
import Blog from './components/pages/blog-page.component';
import Admin from './components/pages/admin-page.component';
import WritePage from './components/pages/write-page.component';
import Login from './components/pages/login-page.component';
import CreateCategoryPopup from './components/molecules/CreateCategoryPopup';
import { DataContext } from './context/DataProvider';
import { DeleteBlogById, GetAllBlogs, GetAllCategory, GetBlogById, GetBlogBySlug, UpdateBlog } from './api/BlogApi';
import { HandleLogin } from './api/UserApi';

jest.mock('./hooks/useAxios', () => { const client = { saveRefreshTokenToCookie: jest.fn() }; return () => client; });
jest.mock('./api/BlogApi', () => ({ GetAllBlogs: jest.fn(), GetAllCategory: jest.fn(), GetBlogById: jest.fn(), GetBlogBySlug: jest.fn(), UpdateBlog: jest.fn(), CreateBlog: jest.fn(), DeleteBlogById: jest.fn() }));
jest.mock('./api/UserApi', () => ({ HandleLogin: jest.fn(), HandleLogout: jest.fn() }));
jest.mock('./api/CategoryApi', () => ({ CreateCategory: jest.fn() }));
jest.mock('ckeditor5/ckeditor5.css', () => ({}), { virtual: true });
jest.mock('./utils/ckEditorConfig', () => ({}));
jest.mock('ckeditor5', () => ({ ClassicEditor: {} }));
jest.mock('@ckeditor/ckeditor5-react', () => ({ CKEditor: ({ data, onChange, onReady }) => {
    const React = require('react');
    React.useEffect(() => { if (onReady) onReady({ getData: () => data.includes('unsupported-content') ? '' : data }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return <textarea aria-label="Content" value={data} onChange={event => onChange(event, { getData: () => event.target.value })} />;
} }));
const renderWithRouter = (component, path = '/') => render(<DataContext.Provider value={{ token: ['', jest.fn()] }}><MemoryRouter initialEntries={[path]}>{component}</MemoryRouter></DataContext.Provider>);
beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); });

test('navigation and theme control are accessible', () => {
    renderWithRouter(<Header />);
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', '/blog');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
});
test('home links real posts by slug', async () => {
    GetAllBlogs.mockResolvedValue({ data: [{ id: 'id-1', slug: 'real-slug', title: 'Real post', description: 'A note', createdAt: '2026-01-01T00:00:00Z' }] });
    renderWithRouter(<Homepage />);
    expect(await screen.findByRole('link', { name: /read post/i })).toHaveAttribute('href', '/blog/real-slug');
});
test('projects can be filtered by a technology', () => {
    renderWithRouter(<Projects />);
    expect(screen.getByRole('heading', { name: 'AI Agent' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/filter by technology/i), { target: { value: 'Kubernetes' } });
    expect(screen.getByRole('heading', { name: 'Bike Rental System' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'AI Agent' })).not.toBeInTheDocument();
});
test('home can retry loading posts', async () => {
    GetAllBlogs.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: [] });
    renderWithRouter(<Homepage />);
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText(/No posts yet/i)).toBeInTheDocument();
});
test('blog list distinguishes an empty API from an error', async () => {
    GetAllBlogs.mockResolvedValue({ message: 'No Blogs found' });
    renderWithRouter(<Blogs />);
    expect(await screen.findByText(/No posts yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/unavailable/i)).not.toBeInTheDocument();
});
test('blog list offers retry on API failure', async () => {
    GetAllBlogs.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: [] });
    renderWithRouter(<Blogs />);
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText(/No posts yet/i)).toBeInTheDocument();
});
test('blog list marks only posts without content', async () => {
    GetAllBlogs.mockResolvedValue({ data: [
        { id: 'empty', title: 'Placeholder', slug: 'placeholder', hasContent: false },
        { id: 'ready', title: 'Complete', slug: 'complete', hasContent: true },
        { id: 'old-api', title: 'Unknown', slug: 'unknown' },
    ] });
    renderWithRouter(<Blogs />);
    expect(await screen.findByText('Content not available yet')).toBeInTheDocument();
    expect(screen.getAllByText('Content not available yet')).toHaveLength(1);
});
test('blog detail removes unsafe HTML and does not repeatedly fetch', async () => {
    GetBlogBySlug.mockResolvedValue({ data: { data: { title: 'A post', content: '<p>Safe text</p><img src="x" onerror="alert(1)"><script>alert(1)</script>', categories: [], createdAt: '2026-01-01T00:00:00Z' } } });
    const { container } = renderWithRouter(<Routes><Route path="/blog/:slug" element={<Blog />} /></Routes>, '/blog/a-post');
    expect(await screen.findByText('Safe text')).toBeInTheDocument();
    expect(container.querySelector('script')).not.toBeInTheDocument();
    expect(container.querySelector('.blog-content img')).not.toHaveAttribute('onerror');
    expect(GetBlogBySlug).toHaveBeenCalledTimes(1);
});
test('article navigation links to sanitized section headings', async () => {
    GetBlogBySlug.mockResolvedValue({ data: { data: { title: 'Guide', content: '<h2>First section</h2><p>Text</p><h2>Second section</h2><script>alert(1)</script>', categories: [] } } });
    const { container } = renderWithRouter(<Routes><Route path="/blog/:slug" element={<Blog />} /></Routes>, '/blog/guide');
    expect(await screen.findByRole('navigation', { name: 'Table of contents' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'First section' })).toHaveAttribute('href', '#article-section-1');
    expect(container.querySelector('#article-section-1')).toHaveTextContent('First section');
    expect(container.querySelector('script')).not.toBeInTheDocument();
});
test('imported post shows Archived rather than a fabricated publication date', async () => {
    GetBlogBySlug.mockResolvedValue({ data: { data: { id: 'ffe79565-fa48-4e8f-bfff-dded15db7d42', title: 'My first blog', content: '<p>Text</p>', categories: [], createdAt: '2026-12-25T00:00:00Z' } } });
    renderWithRouter(<Routes><Route path="/blog/:slug" element={<Blog />} /></Routes>, '/blog/my-first-blog');
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    expect(screen.queryByText(/25\/12\/2026/)).not.toBeInTheDocument();
});
test('literal XML in an imported code example remains visible without becoming markup', async () => {
    GetBlogBySlug.mockResolvedValue({ data: { data: { id: '618b28c4-7811-4b73-ab03-5944cd15764c', title: 'Windows guide', content: '<pre><code><Product Id="demo"></Product></code></pre>', categories: [], createdAt: '2026-12-25T00:00:00Z' } } });
    const { container } = renderWithRouter(<Routes><Route path="/blog/:slug" element={<Blog />} /></Routes>, '/blog/develop-windows-application');
    const code = await screen.findByText(/<Product Id="demo"><\/Product>/);
    expect(code.tagName).toBe('CODE');
    expect(container.querySelector('.blog-content product')).not.toBeInTheDocument();
});
test('editor loads existing fields and sends category IDs', async () => {
    GetAllCategory.mockResolvedValue({ data: [{ id: 3, name: 'Tech' }] });
    GetBlogById.mockResolvedValue({ data: { data: { title: 'Original', description: 'A description', content: '<p>Original</p>', categories: [{ id: 3, name: 'Tech' }] } } });
    UpdateBlog.mockResolvedValue({ message: 'Saved' });
    renderWithRouter(<Routes><Route path="/write/:blogId" element={<WritePage />} /><Route path="/admin" element={<p>Dashboard</p>} /></Routes>, '/write/post-id');
    expect(await screen.findByDisplayValue('Original')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Tech' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save post' }));
    await waitFor(() => expect(UpdateBlog).toHaveBeenCalledWith(expect.anything(), 'post-id', 'Updated', 'A description', '<p>Original</p>', [3]));
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
});
test('editor retains changes when saving fails', async () => {
    GetAllCategory.mockResolvedValue({ data: [{ id: 3, name: 'Tech' }] });
    GetBlogById.mockResolvedValue({ data: { data: { title: 'Original', description: 'Description', content: '<p>Content</p>', categories: [{ id: 3, name: 'Tech' }] } } });
    UpdateBlog.mockRejectedValue(new Error('offline'));
    renderWithRouter(<Routes><Route path="/write/:blogId" element={<WritePage />} /></Routes>, '/write/post-id');
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'Unsaved changes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save post' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your changes are still here');
    expect(screen.getByLabelText('Title')).toHaveValue('Unsaved changes');
});
test('editor preserves original HTML when visual conversion would lose content', async () => {
    GetAllCategory.mockResolvedValue({ data: [{ id: 3, name: 'Tech' }] });
    GetBlogById.mockResolvedValue({ data: { data: { title: 'Original', description: 'Description', content: '<article>unsupported-content</article>', categories: [{ id: 3, name: 'Tech' }] } } });
    renderWithRouter(<Routes><Route path="/write/:blogId" element={<WritePage />} /></Routes>, '/write/post-id');
    expect(await screen.findByLabelText('HTML source')).toHaveValue('<article>unsupported-content</article>');
    expect(screen.getByText(/visual editor cannot preserve/i)).toBeInTheDocument();
});
test('editor opens unescaped XML examples as source rather than dropping them', async () => {
    GetAllCategory.mockResolvedValue({ data: [{ id: 3, name: 'Tech' }] });
    const content = '<p>Example</p><pre><code><Product Id="demo"></Product></code></pre>';
    GetBlogById.mockResolvedValue({ data: { data: { title: 'Guide', description: 'Description', content, categories: [{ id: 3, name: 'Tech' }] } } });
    renderWithRouter(<Routes><Route path="/write/:blogId" element={<WritePage />} /></Routes>, '/write/post-id');
    expect(await screen.findByLabelText('HTML source')).toHaveValue(content);
    expect(screen.getByText(/unescaped markup/i)).toBeInTheDocument();
});
test('admin requires confirmation before deleting a post', async () => {
    GetAllBlogs.mockResolvedValue({ data: [{ id: 'id-1', title: 'Test post', description: 'A note' }] });
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithRouter(<Admin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Test post' }));
    expect(DeleteBlogById).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    DeleteBlogById.mockResolvedValue({ status: 200 });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Test post' }));
    expect(await screen.findByText(/No posts yet/i)).toBeInTheDocument();
    expect(DeleteBlogById).toHaveBeenCalledWith(expect.anything(), 'id-1');
    confirm.mockRestore();
});
test('login accepts a valid long email domain and submits with a form', async () => {
    HandleLogin.mockResolvedValue({ accessToken: 'token', refreshToken: 'refresh' });
    renderWithRouter(<Routes><Route path="/login" element={<Login />} /><Route path="/admin" element={<p>Dashboard</p>} /></Routes>, '/login');
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'person@example.technology' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password' } });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect(HandleLogin).toHaveBeenCalledWith(expect.anything(), 'person@example.technology', 'password');
});
test('category dialog validates input and closes with Escape', () => {
    const close = jest.fn(), create = jest.fn();
    render(<CreateCategoryPopup onClose={close} onCreate={create} />);
    expect(screen.getByRole('dialog', { name: 'New category' })).toBeInTheDocument();
    expect(screen.getByLabelText('Category name')).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a category name');
    expect(create).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
});
