import '../../styles/atoms-style/loader.css';

const Loader = () => {
  return (
    <div className="loading-container" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true"></div>
      <p>Loading...</p>
    </div>
  );
};


export default Loader;
