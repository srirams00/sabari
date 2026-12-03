import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { categoryService } from '../../services/categoryService';

export function AdminCategoriesPage() {
  const { categories, refreshData } = useData();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openAdd = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCat(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editingCat) {
        await categoryService.updateCategory(editingCat.id, { name, description });
        showToast('Category updated.');
      } else {
        await categoryService.addCategory({ name, description });
        showToast('New category added.');
      }
      refreshData();
      setModalOpen(false);
    } catch (err) {
      setError(err.message || 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await categoryService.deleteCategory(deleteTarget.id);
      refreshData();
      showToast(`Category "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Unable to delete category.', 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">Manage Categories ({categories.length})</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Add, edit, or delete platform disciplines and track freelancer counts.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
            <Plus size={14} /> Add Category
          </button>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Description</th>
                <th>Freelancers</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>
                    <strong>{cat.name}</strong>
                  </td>
                  <td className="text-secondary" style={{ maxWidth: 420 }}>
                    {cat.description}
                  </td>
                  <td>
                    <span className="skill-tag">{cat.totalFreelancers}</span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEdit(cat)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(cat)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add New Category'}
        small
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="category-form"
              className="btn btn-primary btn-sm"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingCat ? 'Save Changes' : 'Create Category'}
            </button>
          </>
        }
      >
        <form
          id="category-form"
          onSubmit={handleSave}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          noValidate
        >
          <div className="form-group">
            <label className="form-label" htmlFor="cat-name-input">
              Category Name
            </label>
            <input
              id="cat-name-input"
              type="text"
              className={`form-input ${error ? 'has-error' : ''}`}
              placeholder="e.g. Data Visualization"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
            />
            {error && <span className="form-error">{error}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cat-desc-input">
              Description
            </label>
            <textarea
              id="cat-desc-input"
              className="form-textarea"
              placeholder="Brief overview of this discipline..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}" (${deleteTarget?.totalFreelancers || 0} freelancers currently listed under it)?`}
        confirmLabel="Delete Category"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
