import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import '../../styles/molecules-style/card.css';
import { isImportedPost } from '../../utils/importedPosts';

const Card = ({ blog }) => {
    const date = blog.createdAt ? new Date(blog.createdAt) : null;
    return (
        <article className="card">
            <div className="card-content">
                {date && !Number.isNaN(date.getTime()) && <time className="card-time" dateTime={date.toISOString()}>{isImportedPost(blog.id) ? 'Imported ' : ''}{date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</time>}
                <h3 className="card-title">{blog.title}</h3>
                <p className="card-description">{blog.description}</p>
                {blog.slug && <Link className="card-link" to={`/blog/${encodeURIComponent(blog.slug)}`}>Read post <span aria-hidden="true">→</span></Link>}
            </div>
        </article>
    );
};
Card.propTypes = { blog: PropTypes.object.isRequired };
export default Card;
