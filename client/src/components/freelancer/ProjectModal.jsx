import { Calendar, ExternalLink, Tag } from 'lucide-react';
import { formatDateShort } from '../../utils/profileUtils';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { Modal } from '../common/Modal';

export function ProjectModal({ project, isOpen, onClose }) {
  if (!project) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project.title}
      footer={
        <>
          {project.projectUrl && (
            <a
              href={project.projectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              Visit Project <ExternalLink size={14} />
            </a>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div
          style={{
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <ImageWithFallback
            src={project.image}
            alt={project.title}
            fallbackText={project.title}
            lazy={false}
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Tag size={14} />
            {project.category}
          </span>
          {project.completionDate && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} />
              Completed {formatDateShort(project.completionDate)}
            </span>
          )}
          {project.freelancerName && (
            <span>By {project.freelancerName}</span>
          )}
        </div>

        <div>
          <h4 className="eyebrow" style={{ marginBottom: '8px' }}>
            Project Overview
          </h4>
          <p style={{ color: 'var(--text-primary)', lineHeight: 1.7 }}>
            {project.description}
          </p>
        </div>

        {project.skills?.length > 0 && (
          <div>
            <h4 className="eyebrow" style={{ marginBottom: '8px' }}>
              Technologies & Skills Used
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {project.skills.map((tech, idx) => (
                <span key={`${tech}-${idx}`} className="skill-tag">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
