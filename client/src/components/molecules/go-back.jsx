import { useNavigate } from 'react-router-dom';
import '../../styles/molecules-style/go-back.css';
const GoBack = () => {
    const navigate = useNavigate();
    return <button type="button" onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate('/blog')} className="go-back">← <span>Back</span></button>;
};
export default GoBack;
