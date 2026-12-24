import DOMPurify from 'dompurify';

// Build navigation from the sanitized copy; the editor's stored HTML is unchanged.
export const prepareArticle = (content, { escapeCodeMarkup = false } = {}) => {
    let html = content || '';
    if (escapeCodeMarkup) {
        // The old source contains literal XML tags inside code blocks. Escape
        // those tags in the display copy so they remain visible as code.
        html = html.replace(/(<pre\b[^>]*>\s*<code\b[^>]*>)([\s\S]*?)(<\/code>\s*<\/pre>)/gi,
            (match, start, code, end) => start + code.replace(/<\/?(?!span\b)[a-z][^>]*>/gi,
                tag => tag.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')) + end);
    }
    const clean = DOMPurify.sanitize(html);
    const document = new DOMParser().parseFromString(clean, 'text/html');
    const headings = [...document.body.querySelectorAll('h2')]
        .map((heading, index) => {
            const id = `article-section-${index + 1}`;
            heading.id = id;
            return { id, title: heading.textContent.trim() };
        }).filter(heading => heading.title);
    return { html: document.body.innerHTML, headings };
};
