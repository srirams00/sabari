import { Ban, CheckCircle, Eye, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { formatDateShort, getAccountStatusClass } from '../../utils/profileUtils';

export function AdminFreelancersPage() {
  const { categories, refreshData } = useData();
  const { showToast } = useToast();

  const [freelancers, setFreelancers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedFreelancer, setSelectedFreelancer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadFreelancers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminService.getAllFreelancers({
        search,
        category: categoryFilter,
        status: statusFilter ? statusFilter.toLowerCase() : '',
      });
      setFreelancers(list);
    } catch (err) {
      showToast(err.message || 'Unable to load freelancers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFreelancers();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadFreelancers]);

  const handleToggleBlock = async (freelancer) => {
    try {
      const updated = await adminService.toggleFreelancerStatus(freelancer.id);
      setFreelancers((prev) =>
        prev.map((f) => (f.id === updated.id ? updated : f))
      );
      refreshData();
      showToast(
        updated.status === 'Blocked'
          ? `${updated.name} has been blocked.`
          : `${updated.name} has been unblocked.`
      );
    } catch (err) {
      showToast(err.message || 'Failed to update freelancer status.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await adminService.deleteFreelancer(deleteTarget.id);
      setFreelancers((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      refreshData();
      showToast(`Freelancer "${deleteTarget.name}" removed.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Failed to delete freelancer.', 'error');
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">Manage Freelancers ({freelancers.length})</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Inspect registered freelancers, block/unblock accounts, or remove profiles.
            </p>
          </div>
        </div>

        <div
          className="form-grid-2"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            marginBottom: '20px',
          }}
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>

        {loading ? (
          <p className="text-secondary">Loading freelancers...</p>
        ) : freelancers.length === 0 ? (
          <EmptyState
            title="No Freelancers Match"
            description="Adjust your search or status filter to view registered freelancers."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Freelancer Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Category</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {freelancers.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.name}</strong>
                      <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                        {f.title}
                      </div>
                    </td>
                    <td>{f.email}</td>
                    <td>{f.phone}</td>
                    <td>{f.category}</td>
                    <td>{formatDateShort(f.joinedAt)}</td>
                    <td>
                      <span className={`status-badge ${getAccountStatusClass(f.status)}`}>
                        {f.status}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedFreelancer(f)}
                        >
                          <Eye size={13} /> Details
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleBlock(f)}
                        >
                          {f.status === 'Blocked' ? (
                            <>
                              <CheckCircle size={13} /> Unblock
                            </>
                          ) : (
                            <>
                              <Ban size={13} /> Block
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(f)}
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
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedFreelancer)}
        onClose={() => setSelectedFreelancer(null)}
        title="Freelancer Account Details"
        small
        footer={
          <div style={{ display: 'flex', gap: '8px' }}>
            {selectedFreelancer && selectedFreelancer.status !== 'Blocked' && (
              <Link
                to={`/freelancers/${selectedFreelancer.id}`}
                className="btn btn-outline btn-sm"
              >
                Open Public Profile
              </Link>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedFreelancer(null)}
            >
              Close
            </button>
          </div>
        }
      >
        {selectedFreelancer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
            <div>
              <strong>{selectedFreelancer.name}</strong> — {selectedFreelancer.title}
            </div>
            <div>
              <span className="eyebrow">Category:</span> {selectedFreelancer.category}
            </div>
            <div>
              <span className="eyebrow">Email:</span> {selectedFreelancer.email}
            </div>
            <div>
              <span className="eyebrow">Phone:</span> {selectedFreelancer.phone}
            </div>
            <div>
              <span className="eyebrow">Location:</span> {selectedFreelancer.location}
            </div>
            <div>
              <span className="eyebrow">Experience:</span> {selectedFreelancer.experienceYears} years
            </div>
            <div>
              <span className="eyebrow">Projects:</span> {selectedFreelancer.projects?.length || 0} •{' '}
              <span className="eyebrow">Skills:</span> {selectedFreelancer.skills?.length || 0}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Freelancer Account"
        message={`Permanently delete freelancer "${deleteTarget?.name}" and all of their portfolio projects?`}
        confirmLabel="Delete Freelancer"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
