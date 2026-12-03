import { Eye, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { Modal } from '../../components/common/Modal';
import { ProjectModal } from '../../components/freelancer/ProjectModal';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { freelancerService } from '../../services/freelancerService';
import { portfolioService } from '../../services/portfolioService';
import { formatDateShort, validateImageFile } from '../../utils/profileUtils';
import { isValidUrl } from '../../utils/validators';

const EMPTY_PROJECT_FORM = {
  title: '',
  category: '',
  description: '',
  image: '',
  skillsText: '',
  projectUrl: '',
  completionDate: '',
};

export function FreelancerPortfolioPage() {
  const { categories, refreshData } = useData();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [defaultCategory, setDefaultCategory] = useState('');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [viewProject, setViewProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([portfolioService.getMyProjects(), freelancerService.getMyProfile()])
      .then(([projectList, profileResp]) => {
        if (!active) return;
        setProjects(projectList || []);
        setDefaultCategory(profileResp?.profile?.category || '');
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load portfolio projects.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setSelectedFile(null);
  };

  const openAddModal = () => {
    clearSelectedFile();
    setEditingProject(null);
    setForm({
      ...EMPTY_PROJECT_FORM,
      category: defaultCategory || categories[0]?.name || 'Web Development',
      completionDate: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (project) => {
    clearSelectedFile();
    setEditingProject(project);
    setForm({
      title: project.title || '',
      category: project.category || categories[0]?.name || '',
      description: project.description || '',
      image: project.image || '',
      skillsText: (project.skills || []).join(', '),
      projectUrl: project.projectUrl || '',
      completionDate: project.completionDate || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateImageFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const objectUrl = URL.createObjectURL(file);
      setSelectedFile(file);
      setPreviewUrl(objectUrl);
      showToast('Project image selected. Save to upload.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 3) {
      nextErrors.title = 'Project title must be at least 3 characters.';
    }
    if (!form.category) {
      nextErrors.category = 'Select a project category.';
    }
    if (!form.description.trim() || form.description.trim().length < 15) {
      nextErrors.description = 'Provide a project description (min. 15 characters).';
    }
    if (!isValidUrl(form.projectUrl)) {
      nextErrors.projectUrl = 'Enter a valid URL starting with https:// or http://';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      image: form.image.trim(),
      skills: form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      projectUrl: form.projectUrl.trim(),
      completionDate: form.completionDate,
    };

    setSaving(true);
    try {
      if (editingProject) {
        const updated = await portfolioService.updateProject(
          editingProject.id,
          payload,
          selectedFile
        );
        setProjects((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        showToast('Portfolio project updated.');
      } else {
        const created = await portfolioService.addProject(payload, selectedFile);
        setProjects((prev) => [created, ...prev]);
        showToast('New portfolio project published.');
      }
      clearSelectedFile();
      refreshData();
      setFormOpen(false);
    } catch (err) {
      showToast(err.message || 'Unable to save project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await portfolioService.deleteProject(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      refreshData();
      showToast('Project removed from your portfolio.');
    } catch (err) {
      showToast(err.message || 'Unable to delete project.', 'error');
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">My Portfolio ({projects.length})</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Showcase finished projects, technologies used, and case study visuals.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
            <Plus size={14} /> Add Project
          </button>
        </div>

        {loading ? (
          <p className="text-secondary">Loading portfolio projects...</p>
        ) : projects.length === 0 ? (
          <EmptyState
            title="No Portfolio Projects Yet"
            description="Upload your first case study so prospective clients can inspect your craft before contacting you."
            actionLabel="Add First Project"
            onAction={openAddModal}
          />
        ) : (
          <div className="portfolio-grid">
            {projects.map((project) => (
              <article key={project.id} className="portfolio-card">
                <div className="portfolio-card-img">
                  <ImageWithFallback
                    src={project.image}
                    alt={project.title}
                    fallbackText={project.title}
                  />
                </div>
                <div className="portfolio-card-body">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span className="eyebrow">{project.category}</span>
                    {project.completionDate && (
                      <span className="text-secondary" style={{ fontSize: '0.75rem' }}>
                        {formatDateShort(project.completionDate)}
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.05rem' }}>{project.title}</h3>
                  <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                    {project.description}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(project.skills || []).map((tech, idx) => (
                      <span key={`${tech}-${idx}`} className="skill-tag">
                        {tech}
                      </span>
                    ))}
                  </div>
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-color)',
                      display: 'flex',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setViewProject(project)}
                    >
                      <Eye size={13} /> View
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openEditModal(project)}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleteTarget(project)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Project Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProject ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="project-form"
              className="btn btn-primary btn-sm"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingProject ? 'Save Changes' : 'Publish Project'}
            </button>
          </>
        }
      >
        <form
          id="project-form"
          onSubmit={handleSaveProject}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          noValidate
        >
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="proj-title">
                Project Title
              </label>
              <input
                id="proj-title"
                type="text"
                className={`form-input ${errors.title ? 'has-error' : ''}`}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="proj-cat">
                Project Category
              </label>
              <select
                id="proj-cat"
                className="form-select"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="proj-desc">
              Project Description
            </label>
            <textarea
              id="proj-desc"
              className={`form-textarea ${errors.description ? 'has-error' : ''}`}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
            {errors.description && (
              <span className="form-error">{errors.description}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Project Image</label>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 140,
                  height: 88,
                  border: '1px solid var(--border-color)',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <ImageWithFallback
                  src={previewUrl || form.image}
                  alt="Project preview"
                  fallbackText="Preview"
                  lazy={false}
                />
              </div>
              <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="url"
                  className="form-input"
                  placeholder="Paste project image URL or upload file..."
                  value={form.image}
                  onChange={(e) => {
                    clearSelectedFile();
                    setForm((p) => ({ ...p, image: e.target.value }));
                  }}
                />
                <label className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
                  <Upload size={13} /> {selectedFile ? selectedFile.name : 'Upload Image File'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={handleImageSelect}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="proj-skills">
                Skills / Technologies Used
              </label>
              <input
                id="proj-skills"
                type="text"
                className="form-input"
                placeholder="React.js, Figma, Node.js (comma-separated)"
                value={form.skillsText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, skillsText: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="proj-date">
                Completion Date
              </label>
              <input
                id="proj-date"
                type="date"
                className="form-input"
                value={form.completionDate}
                onChange={(e) =>
                  setForm((p) => ({ ...p, completionDate: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="proj-url">
              Project URL (Optional)
            </label>
            <input
              id="proj-url"
              type="url"
              className={`form-input ${errors.projectUrl ? 'has-error' : ''}`}
              placeholder="https://example.com/case-study"
              value={form.projectUrl}
              onChange={(e) => setForm((p) => ({ ...p, projectUrl: e.target.value }))}
            />
            {errors.projectUrl && (
              <span className="form-error">{errors.projectUrl}</span>
            )}
          </div>
        </form>
      </Modal>

      <ProjectModal
        project={viewProject}
        isOpen={Boolean(viewProject)}
        onClose={() => setViewProject(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Portfolio Project"
        message={`Are you sure you want to permanently remove "${deleteTarget?.title}" from your portfolio?`}
        confirmLabel="Delete Project"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
