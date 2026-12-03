import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">
              FreelanceConnect<span className="text-accent">.</span>
            </div>
            <p className="footer-desc">
              A curated discovery platform where skilled freelancers showcase verified
              portfolios and clients connect directly via email or phone — with zero
              commissions or middlemen.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Platform</h4>
            <ul className="footer-links">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/discover">Discover Freelancers</Link>
              </li>
              <li>
                <Link to="/categories">Categories</Link>
              </li>
              <li>
                <Link to="/about">About Us</Link>
              </li>
              <li>
                <Link to="/contact">Contact</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Portals</h4>
            <ul className="footer-links">
              <li>
                <Link to="/register/freelancer">Join as Freelancer</Link>
              </li>
              <li>
                <Link to="/login/freelancer">Freelancer Login</Link>
              </li>
              <li>
                <Link to="/register/client">Client Registration</Link>
              </li>
              <li>
                <Link to="/login/client">Client Login</Link>
              </li>
              <li>
                <Link to="/login/admin">Admin Portal</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Direct Contact</h4>
            <ul className="footer-links">
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={14} />
                <a href="mailto:hello@freelanceconnect.example.com">
                  hello@freelanceconnect.example.com
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Phone size={14} />
                <a href="tel:+15550194400">+1 (555) 019-4400</a>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={14} />
                <span>Bengaluru & Remote Worldwide</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {CURRENT_YEAR} FreelanceConnect. Final Year BCA Project —
            Frontend Phase.
          </span>
          <span>Direct Discovery • Email & Phone Connection Only</span>
        </div>
      </div>
    </footer>
  );
}
