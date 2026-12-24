import { useEffect, useState } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import { ClassicEditor } from 'ckeditor5';
import { Link, useNavigate, useParams } from 'react-router-dom';
import '../../styles/pages-style/write-page.component.css';
import 'ckeditor5/ckeditor5.css';
import editorConfig from '../../utils/ckEditorConfig';
import { CreateBlog, GetAllCategory, GetBlogById, UpdateBlog } from '../../api/BlogApi';
import { CreateCategory } from '../../api/CategoryApi';
import useAxios from '../../hooks/useAxios';
import CreateCategoryPopup from '../molecules/CreateCategoryPopup';
import '../../styles/molecules-style/create-category-popup.css';
import Loader from '../atoms/loader';

const WritePage = () => {
    const axios = useAxios();
    const { blogId } = useParams();
    const navigate = useNavigate();
    const [form, setForm] = useState({ title: '', description: '', content: '' });
    const [categories, setCategories] = useState([]);
    const [selected, setSelected] = useState([]);
    const [status, setStatus] = useState('loading');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [popup, setPopup] = useState(false);
    const [categoryError, setCategoryError] = useState('');
    const [categoryBusy, setCategoryBusy] = useState(false);

    useEffect(() => {
        let active = true;
        setStatus('loading');
        Promise.all([GetAllCategory(axios), blogId ? GetBlogById(axios, blogId) : Promise.resolve(null)])
            .then(([categoryResult, blogResult]) => {
                if (!active) return;
                setCategories(Array.isArray(categoryResult?.data) ? categoryResult.data : []);
                if (blogId) {
                    const blog = blogResult?.data?.data;
                    if (!blog) throw new Error('Post not found');
                    setForm({ title: blog.title || '', description: blog.description || '', content: blog.content || '' });
                    setSelected((blog.categories || []).map(category => category.id));
                } else {
                    setForm({ title: '', description: '', content: '' });
                    setSelected([]);
                }
                setStatus('ready');
            }).catch(() => { if (active) setStatus('error'); });
        return () => { active = false; };
    }, [axios, blogId]);

    const createCategory = async (name) => {
        setCategoryError('');
        if (categories.some(item => item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
            setCategoryError('That category already exists.');
            return false;
        }
        setCategoryBusy(true);
        try {
            await CreateCategory(axios, name);
            const result = await GetAllCategory(axios);
            const next = Array.isArray(result?.data) ? result.data : [];
            setCategories(next);
            const created = next.find(item => item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
            if (!created) throw new Error('Category not found');
            setSelected(current => [...current, created.id]);
            setPopup(false);
            return true;
        } catch {
            setCategoryError('Could not create the category. Please try again.');
            return false;
        } finally { setCategoryBusy(false); }
    };

    const save = async (event) => {
        event.preventDefault();
        setError('');
        if (!form.title.trim() || !form.description.trim() || !form.content.trim()) {
            setError('Add a title, description and content before saving.'); return;
        }
        if (!selected.length) { setError('Choose at least one category.'); return; }
        if (selected.some(id => !categories.some(category => category.id === id))) {
            setError('A selected category is unavailable. Reload the page and try again.'); return;
        }
        setSaving(true);
        try {
            if (blogId) await UpdateBlog(axios, blogId, form.title.trim(), form.description.trim(), form.content, selected);
            else await CreateBlog(axios, form.title.trim(), form.description.trim(), form.content, selected);
            navigate('/admin');
        } catch (err) {
            setError(err.response?.status === 403 ? 'Your account does not have permission to save posts.' : 'Could not save this post. Your changes are still here; please try again.');
        } finally { setSaving(false); }
    };

    if (status === 'loading') return <Loader />;
    if (status === 'error') return <div className="container"><p role="alert">Could not load the editor. Please try again.</p><Link to="/admin">Back to blog manager</Link></div>;
    return (
        <div className="container">
            <div className="page-title"><h1>{blogId ? 'Edit post' : 'Write a post'}</h1></div>
            <form className="blog-input" onSubmit={save}>
                <div className="blog-info">
                    <label htmlFor="post-title">Title</label>
                    <input id="post-title" maxLength="100" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} required />
                    <label htmlFor="post-description">Description</label>
                    <input id="post-description" maxLength="100" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} required />
                    <div className="category-section">
                        <div className="category-input"><label htmlFor="post-category">Categories</label>
                            <select id="post-category" className="category-box" value="" onChange={event => { const id = Number(event.target.value); if (id) setSelected(current => current.includes(id) ? current : [...current, id]); }}>
                                <option value="">Choose a category</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                            </select>
                            <button type="button" onClick={() => { setCategoryError(''); setPopup(true); }}>Add category</button>
                        </div>
                        <div className="selected-category" aria-label="Selected categories">{selected.map(id => {
                            const category = categories.find(item => item.id === id);
                            return <div key={id}><span>{category?.name || `Category ${id}`}</span><button type="button" aria-label={`Remove ${category?.name || 'category'}`} onClick={() => setSelected(current => current.filter(value => value !== id))}>×</button></div>;
                        })}</div>
                    </div>
                </div>
                <p className="editor-label">Content</p>
                <div id="post-editor"><CKEditor editor={ClassicEditor} config={editorConfig} data={form.content} onChange={(event, editor) => setForm(current => ({ ...current, content: editor.getData() }))} /></div>
                {error && <p className="editor-error" role="alert">{error}</p>}
                <div className="editor-actions"><button id="post-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save post'}</button><Link to="/admin">Cancel</Link></div>
            </form>
            {popup && <CreateCategoryPopup onClose={() => setPopup(false)} onCreate={createCategory} error={categoryError} busy={categoryBusy} />}
        </div>
    );
};
export default WritePage;
