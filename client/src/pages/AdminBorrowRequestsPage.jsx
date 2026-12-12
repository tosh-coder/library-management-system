import { useEffect, useState } from 'react';
import { apiRequest, authHeaders } from '../api';

const NEXT_STATUSES = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['BORROWED', 'REJECTED'],
  BORROWED: ['OVERDUE', 'RETURNED'],
  OVERDUE: ['RETURNED'],
  RETURNED: [],
  REJECTED: [],
};

const STATUS_LABELS = {
  APPROVED: 'Approve request',
  REJECTED: 'Reject request',
  BORROWED: 'Mark as borrowed',
  OVERDUE: 'Mark as overdue',
  RETURNED: 'Mark as returned',
};

function AdminBorrowRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      setError('');

      try {
        const data = await apiRequest('/borrow-requests', {
          headers: authHeaders(),
        });

        if (active) {
          setRequests(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load borrow requests.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchRequests();

    return () => {
      active = false;
    };
  }, []);

  async function loadRequests() {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/borrow-requests', {
        headers: authHeaders(),
      });

      setRequests(data);
    } catch (err) {
      setError(err.message || 'Unable to load borrow requests.');
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id, status) {
    setUpdatingId(id);
    setError('');

    try {
      const updatedRequest = await apiRequest(
        `/borrow-requests/${id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          body: JSON.stringify({ status }),
        }
      );

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request.id === id ? updatedRequest : request
        )
      );
    } catch (err) {
      setError(err.message || 'Unable to update borrow request.');
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) {
    return (
      <main className="catalog-page">
        <p>Loading borrow requests...</p>
      </main>
    );
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <div>
          <h1>Borrow Requests Management</h1>
          <p>Review and manage library borrowing requests.</p>
        </div>

        <button type="button" onClick={loadRequests} disabled={loading}>
          Refresh
        </button>
      </header>

      {error && <p className="form-error">{error}</p>}

      {requests.length === 0 ? (
        <p>No borrow requests found.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patron</th>
                <th>Book</th>
                <th>Requested</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Fine (KES)</th>
                <th>Update Status</th>
              </tr>
            </thead>

            <tbody>
              {requests.map((request) => {
                const availableActions =
                  NEXT_STATUSES[request.status] || [];

                return (
                  <tr key={request.id}>
                    <td>{request.id}</td>

                    <td>
                      {request.user?.name}
                      <br />
                      <small>{request.user?.email}</small>
                    </td>

                    <td>{request.book?.title}</td>

                    <td>
                      {new Date(request.requestedAt).toLocaleDateString()}
                    </td>

                    <td>
                      {request.dueDate
                        ? new Date(request.dueDate).toLocaleDateString()
                        : 'Not set'}
                    </td>

                    <td>{request.status}</td>

                    <td>{request.fineAmount}</td>

                    <td>
                      {availableActions.length > 0 ? (
                        <>
                          <select
                            value=""
                            disabled={updatingId === request.id}
                            aria-label={`Update borrowing status for request ${request.id}`}
                            onChange={(event) =>
                              handleStatusChange(
                                request.id,
                                event.target.value
                              )
                            }
                          >
                            <option value="" disabled>
                              Choose action...
                            </option>

                            {availableActions.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>

                          {updatingId === request.id && (
                            <small> Updating...</small>
                          )}
                        </>
                      ) : (
                        <span>No further actions</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default AdminBorrowRequestsPage;
