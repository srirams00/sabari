import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { skillService } from '../../services/skillService';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export function FreelancerSkillsPage() {
  const { refreshData } = useData();
  const { showToast } = useToast();

  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [level, setLevel] = useState('Advanced');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    skillService
      .getMySkills()
      .then((list) => {
        if (active) setSkills(list);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load skills.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Enter a skill name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      let updatedSkills;
      if (editingId) {
        updatedSkills = await skillService.updateSkill(editingId, { name, level });
        showToast('Skill updated.');
      } else {
        updatedSkills = await skillService.addSkill({ name, level });
        showToast('Skill added to your profile.');
      }
      setSkills(updatedSkills);
      setName('');
      setLevel('Advanced');
      setEditingId(null);
      setError('');
      refreshData();
    } catch (err) {
      setError(err.message || 'Unable to save skill.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (skill) => {
    setEditingId(skill.id);
    setName(skill.name);
    setLevel(skill.level);
    setError('');
  };

  const handleRemove = async (skillId) => {
    try {
      const updatedSkills = await skillService.deleteSkill(skillId);
      setSkills(updatedSkills);
      if (editingId === skillId) {
        setEditingId(null);
        setName('');
      }
      refreshData();
      showToast('Skill removed.');
    } catch (err) {
      showToast(err.message || 'Unable to remove skill.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <form className="panel" onSubmit={handleSubmit} noValidate>
        <div className="panel-header">
          <div>
            <h1 className="panel-title">
              {editingId ? 'Edit Skill' : 'Add New Skill'}
            </h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Skills appear on your discovery card and profile page.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setEditingId(null);
                setName('');
                setLevel('Advanced');
                setError('');
              }}
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="form-grid-2" style={{ alignItems: 'end' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="skill-name-input">
              Skill Name
            </label>
            <input
              id="skill-name-input"
              type="text"
              className={`form-input ${error ? 'has-error' : ''}`}
              placeholder="e.g. React.js, Figma, Premiere Pro"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
            />
            {error && <span className="form-error">{error}</span>}
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'end', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: 1, minWidth: 160 }}>
              <label className="form-label" htmlFor="skill-level-select">
                Proficiency Level
              </label>
              <select
                id="skill-level-select"
                className="form-select"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Plus size={15} /> {submitting ? 'Saving...' : editingId ? 'Update Skill' : 'Add Skill'}
            </button>
          </div>
        </div>
      </form>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">My Skills ({skills.length})</h2>
        </div>

        {loading ? (
          <p className="text-secondary">Loading skills...</p>
        ) : skills.length === 0 ? (
          <EmptyState
            title="No Skills Added Yet"
            description="Add your core tools, frameworks, or craft disciplines above so clients can discover you via skill filters."
          />
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="skill-tag"
                style={{
                  padding: '8px 12px',
                  gap: '10px',
                  backgroundColor: 'var(--bg-main)',
                }}
              >
                <span>
                  <strong>{skill.name}</strong>{' '}
                  <span className="text-secondary">({skill.level})</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleEdit(skill)}
                  aria-label={`Edit ${skill.name}`}
                  style={{ color: 'var(--text-secondary)', padding: '2px' }}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(skill.id)}
                  aria-label={`Remove ${skill.name}`}
                  style={{ color: 'var(--danger)', padding: '2px' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
