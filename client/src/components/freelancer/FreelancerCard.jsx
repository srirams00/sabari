import { Briefcase, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAvailabilityClass } from '../../utils/profileUtils';
import { ImageWithFallback } from '../common/ImageWithFallback';

export function FreelancerCard({ freelancer }) {
  const imageSrc = freelancer.avatar || freelancer.coverImage;
  const topSkills = (freelancer.skills || []).slice(0, 3);

  return (
    <article className="freelancer-card">
      <div className="freelancer-card-media">
        <ImageWithFallback
          src={imageSrc}
          alt={freelancer.name}
          fallbackText={freelancer.name}
        />
        <span
          className={`status-badge freelancer-card-status ${getAvailabilityClass(
            freelancer.availability
          )}`}
        >
          <span className="status-dot" />
          {freelancer.availability}
        </span>
      </div>

      <div className="freelancer-card-body">
        <div>
          <span className="freelancer-card-category">{freelancer.category}</span>
          <h3 className="freelancer-card-name">{freelancer.name}</h3>
          <p className="freelancer-card-title">{freelancer.title}</p>
        </div>

        <div className="freelancer-card-skills">
          {topSkills.length > 0 ? (
            topSkills.map((skill) => (
              <span key={skill.id || skill.name} className="skill-tag">
                {skill.name}
              </span>
            ))
          ) : (
            <span className="skill-tag skill-tag-muted">No skills listed yet</span>
          )}
        </div>

        <div className="freelancer-card-meta">
          <span className="freelancer-card-meta-item">
            <Briefcase size={14} />
            {freelancer.experienceYears}{' '}
            {Number(freelancer.experienceYears) === 1 ? 'yr' : 'yrs'} exp
          </span>
          <span className="freelancer-card-meta-item">
            <MapPin size={14} />
            {freelancer.location}
          </span>
        </div>

        <div className="freelancer-card-footer">
          <Link
            to={`/freelancers/${freelancer.id}`}
            className="btn btn-outline btn-sm btn-full"
          >
            View Profile
          </Link>
        </div>
      </div>
    </article>
  );
}
