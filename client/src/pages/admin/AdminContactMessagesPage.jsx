import { CheckCheck, Eye, MailOpen, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../hooks/useToast';
import { contactService } from '../../services/contactService';
import { formatDateShort } from '../../utils/profileUtils';

export function AdminContactMessagesPage() {
  const { showToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    let active = true;
    contactService
      .getAdminMessages(statusFilter)
      .then((data) => {
        if (!active) return;
        setMessages(data?.messages || []);
        setUnreadCount(data?.unreadCount || 0);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load contact messages.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, showToast]);

  const handleToggleStatus = async (msg, explicitStatus) => {
    const targetStatus = explicitStatus || (msg.status === 'unread' ? 'read' : 'unread');
    try {
      const updated = await contactService.updateMessageStatus(msg.id, targetStatus);
      setMessages((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      setUnreadCount((prev) =>
        targetStatus === 'read' ? Math.max(0, prev - 1) : prev + 1
      );
      if (selectedMessage?.id === updated.id) {
        setSelectedMessage(updated);
      }
      showToast(`Message marked as ${targetStatus}.`);
    } catch (err) {
      showToast(err.message || 'Unable to update message status.', 'error');
    }
  };

  const handleInspect = async (msg) => {
    setSelectedMessage(msg);
    if (msg.status === 'unread') {
      await handleToggleStatus(msg, 'read');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await contactService.deleteMessage(deleteTarget.id);
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      if (deleteTarget.status === 'unread') {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      if (selectedMessage?.id === deleteTarget.id) {
        setSelectedMessage(null);
      }
      showToast('Contact message deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Unable to delete contact message.', 'error');
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">
              Contact Messages ({messages.length})
            </h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Review inquiries submitted through the public website contact form ({unreadCount} unread).
            </p>
          </div>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 160 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter contact messages by status"
          >
            <option value="">All Messages</option>
            <option value="unread">Unread Only</option>
            <option value="read">Read Only</option>
          </select>
        </div>

        {loading ? (
          <p className="text-secondary">Loading contact messages...</p>
        ) : messages.length === 0 ? (
          <EmptyState
            title="No Contact Messages"
            description="Messages submitted from the public Contact page will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sender</th>
                  <th>Subject</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((msg) => (
                  <tr key={msg.id}>
                    <td>
                      <strong>{msg.name}</strong>
                      <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                        {msg.email}
                      </div>
                    </td>
                    <td>{msg.subject}</td>
                    <td>{formatDateShort(msg.createdAt)}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          msg.status === 'unread' ? 'status-busy' : 'status-available'
                        }`}
                      >
                        <span className="status-dot" />
                        {msg.status === 'unread' ? 'Unread' : 'Read'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleInspect(msg)}
                        >
                          <Eye size={13} /> View
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleStatus(msg)}
                        >
                          {msg.status === 'unread' ? (
                            <>
                              <CheckCheck size={13} /> Mark Read
                            </>
                          ) : (
                            <>
                              <MailOpen size={13} /> Mark Unread
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(msg)}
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
        isOpen={Boolean(selectedMessage)}
        onClose={() => setSelectedMessage(null)}
        title={selectedMessage?.subject || 'Contact Message'}
        small
        footer={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedMessage(null)}
          >
            Close
          </button>
        }
      >
        {selectedMessage && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '0.875rem' }}>
              <div>
                <span className="eyebrow">From:</span> {selectedMessage.name} (
                {selectedMessage.email})
              </div>
              <div className="text-secondary" style={{ marginTop: '4px' }}>
                Received {formatDateShort(selectedMessage.createdAt)}
              </div>
            </div>
            <hr className="divider-h" />
            <p style={{ lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {selectedMessage.message}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Contact Message"
        message={`Delete the message "${deleteTarget?.subject}" from ${deleteTarget?.name}?`}
        confirmLabel="Delete Message"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
