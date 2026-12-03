import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="section-pad">
      <div className="container" style={{ maxWidth: 640, textAlign: 'center' }}>
        <span className="eyebrow">Error 404</span>
        <h1
          className="editorial-uppercase"
          style={{ fontSize: 'clamp(3rem, 8vw, 5rem)', margin: '12px 0' }}
        >
          PAGE NOT FOUND
        </h1>
        <p className="text-secondary" style={{ marginBottom: '28px' }}>
          The page you are looking for does not exist or may have been moved.
          Return to the home page or browse our freelancer directory.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={15} /> Return Home
          </Link>
          <Link to="/discover" className="btn btn-outline">
            Discover Freelancers
          </Link>
        </div>
      </div>
    </section>
  );
}
