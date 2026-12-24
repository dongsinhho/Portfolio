import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

const CreateCategoryPopup = ({ onClose, onCreate, error, busy }) => {
    const [name, setName] = useState('');
    const [validation, setValidation] = useState('');
    const dialogRef = useRef(null);
    useEffect(() => {
        const previous = document.activeElement;
        dialogRef.current?.querySelector('input')?.focus();
        return () => previous?.focus();
    }, []);
    useEffect(() => {
        const onKeyDown = event => {
            if (event.key === 'Escape' && !busy) onClose();
            if (event.key !== 'Tab') return;
            const controls = [...dialogRef.current.querySelectorAll('input:not([disabled]), button:not([disabled])')];
            if (!controls.length) { event.preventDefault(); return; }
            const first = controls[0], last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose, busy]);
    const submit = async event => {
        event.preventDefault();
        if (!name.trim()) { setValidation('Enter a category name.'); return; }
        setValidation('');
        await onCreate(name.trim());
    };
    return (
        <div className="popup-overlay">
            <div ref={dialogRef} className="popup-content" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
                <h2 id="category-dialog-title">New category</h2>
                <form onSubmit={submit}>
                    <label htmlFor="category-name">Category name</label>
                    <input id="category-name" type="text" maxLength="100" value={name} onChange={event => setName(event.target.value)} />
                    {(validation || error) && <p className="error" role="alert">{validation || error}</p>}
                    <div className="popup-actions"><button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create'}</button><button type="button" onClick={onClose} disabled={busy}>Cancel</button></div>
                </form>
            </div>
        </div>
    );
};
CreateCategoryPopup.propTypes = { onClose: PropTypes.func.isRequired, onCreate: PropTypes.func.isRequired, error: PropTypes.string, busy: PropTypes.bool };
export default CreateCategoryPopup;
