
import { useState } from 'react';
import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import {
  getApplications,
  approveLoan,
} from '../api/applications';

interface ApplicationsListProps {
  role: 'OPS' | 'CREDIT';
}

function ApplicationsList({ role }: ApplicationsListProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const queryClient = useQueryClient();

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: ['applications', page, pageSize],
    queryFn: () => getApplications(page, pageSize),
    placeholderData: (previousData) => previousData,
  });

  const approveMutation = useMutation({
    mutationFn: approveLoan,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
          queryKey: ['applications'],
      });
    },
  });

  function handleApprove(loanApplicationId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to approve this loan?',
    );

    if (confirmed) {
      approveMutation.mutate(loanApplicationId);
    }
  }

  if (isLoading) {
    return <p>Loading applications...</p>;
  }

  if (isError) {
    return (
        <p>
            Failed to fetch applications:{' '}
            {error instanceof Error
                ? error.message
                : 'Something went wrong'}
        </p>
    );
  }

  return (
    <div className="container">
        <h1>Loan Applications</h1>

        <p className="applications-total">
            Total Applications: {data?.total ?? 0}
        </p>

        {isFetching && <p>Refreshing applications...</p>}

        {approveMutation.isError && (
            <p>
                Approval failed:{' '}
                {approveMutation.error instanceof Error
                    ? approveMutation.error.message
                    : 'Something went wrong'}
            </p>
        )}

        {data?.items.length === 0 ? (
            <p>No loan applications found.</p>
        ) : (
            <div className="table-shell">
            <table>
                <thead>
                    <tr>
                        <th>Application ID</th>
                        <th>Borrower</th>
                        <th>Loan Amount</th>
                        <th>Tenure</th>
                        <th>Interest</th>
                        <th>Status</th>
                        {role === 'CREDIT' && <th>Action</th>}
                    </tr>
                </thead>

                <tbody>
                    {data?.items.map((application) => (
                        <tr key={application.loanApplicationId}>
                            <td>{application.loanApplicationId}</td>

                            <td>{application.borrower?.name ?? 'N/A'}</td>

                            <td>
                                ₹{Number(application.loanAmount).toLocaleString('en-IN')}
                            </td>

                            <td>{application.tenure} months</td>

                            <td>{application.annualInterestRate}%</td>

                            <td>{application.status}</td>

                            {role === 'CREDIT' && (
                                <td>
                                    {application.status === 'PENDING' ? (
                                        <button
                                            onClick={() =>
                                                handleApprove(
                                                    application.loanApplicationId,
                                                )
                                            }
                                            disabled={approveMutation.isPending}
                                        >
                                            {approveMutation.isPending
                                                ? 'Approving...'
                                                : 'Approve'}
                                        </button>
                                    ) : (
                                        'No action'
                                    )}
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
            </div>
        )}

        {/* Pagination controls */}
        <div className="pagination">
            <button
                disabled={page === 1}
                onClick={() => setPage((current) => current - 1)}
            >
                Previous
            </button>

            <span className="page-number">
                Page {data?.page ?? page} of {data?.totalPages ?? 0}
            </span>

            <button
                disabled={page >= (data?.totalPages ?? 0)}
                onClick={() => setPage((current) => current + 1)}
            >
                Next
            </button>

            <select
                value={pageSize}
                onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                }}
            >
                <option value={5}>5 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
            </select>
        </div>
    </div>
  );
}

export default ApplicationsList;
