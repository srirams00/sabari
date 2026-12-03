import { Ban, CheckCircle, Eye, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { formatDateShort, getAccountStatusClass } from '../../utils/profileUtils';

export function AdminClientsPage() {
  const { showToast } = useToast();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminService.getAllClients({
        search,
        status: statusFilter ? statusFilter.toLowerCase() : '',
      });
      setClients(list);
    } catch (err) {
      showToast(err.message || 'Unable to load clients.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadClients();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadClients]);

  const handleToggleBlock = async (client) => {
    try {
      const updated = await adminService.toggleClientStatus(client.id);
      setClients((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      showToast(
        updated.status === 'Blocked'
          ? `${updated.name} has been blocked.`
          : `${updated.name} has been unblocked.`
      );
    } catch (err) {
      showToast(err.message || 'Failed to update client status.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await adminService.deleteClient(deleteTarget.id);
      setClients((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      showToast(`Client "${deleteTarget.name}" removed.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Failed to delete client.', 'error');
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">Manage Clients ({clients.length})</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Review client accounts, view details, and moderate access.
            </p>
          </div>
        </div>

        <div
          className="form-grid-2"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            marginBottom: '20px',
          }}
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search by client name, email, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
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
          <p className="text-secondary">Loading clients...</p>
        ) : clients.length === 0 ? (
          <EmptyState
            title="No Clients Found"
            description="No client records match your current filter."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Location</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td>{c.email}</td>
                    <td>{c.phone}</td>
                    <td>{c.location}</td>
                    <td>{formatDateShort(c.joinedAt)}</td>
                    <td>
                      <span className={`status-badge ${getAccountStatusClass(c.status)}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedClient(c)}
                        >
                          <Eye size={13} /> Details
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleBlock(c)}
                        >
                          {c.status === 'Blocked' ? (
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
                          onClick={() => setDeleteTarget(c)}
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

      {/* Client Details Modal */}
      <Modal
        isOpen={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title="Client Account Details"
        small
        footer={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedClient(null)}
          >
            Close
          </button>
        }
      >
        {selectedClient && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  border: '1px solid var(--border-color)',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <ImageWithFallback
                  src={selectedClient.avatar}
                  alt={selectedClient.name}
                  fallbackText={selectedClient.name}
                  lazy={false}
                />
              </div>
              <div>
                <h3 style={{ fontSize: '1.125rem' }}>{selectedClient.name}</h3>
                <span
                  className={`status-badge ${getAccountStatusClass(
                    selectedClient.status
                  )}`}
                >
                  {selectedClient.status}
                </span>
              </div>
            </div>

            <hr className="divider-h" />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem' }}>
              <div>
                <span className="eyebrow">Email:</span> {selectedClient.email}
              </div>
              <div>
                <span className="eyebrow">Phone:</span> {selectedClient.phone}
              </div>
              <div>
                <span className="eyebrow">Location:</span> {selectedClient.location}
              </div>
              <div>
                <span className="eyebrow">Registered:</span>{' '}
                {formatDateShort(selectedClient.joinedAt)}
              </div>
              {selectedClient.preferredCategories?.length > 0 && (
                <div>
                  <span className="eyebrow">Interested In:</span>{' '}
                  {selectedClient.preferredCategories.join(', ')}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Client Account"
        message={`Are you sure you want to permanently delete client "${deleteTarget?.name}"?`}
        confirmLabel="Delete Client"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
