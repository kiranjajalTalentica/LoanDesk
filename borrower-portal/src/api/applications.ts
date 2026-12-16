
import api from './axios';

export interface LoanApplication {
  loanApplicationId: string;
  loanAmount: number;
  tenure: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  annualInterestRate: number;
  borrower: {
      name: string;
  };
}

export interface PaginatedApplications {
  items: LoanApplication[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const getApplications = async (
  page: number,
  pageSize: number,
): Promise<PaginatedApplications> => {
  const response = await api.get('/loan', {
    params: {
        page,
        pageSize,
    },
  });

  return response.data;
};

export const approveLoan = async (
  loanApplicationId: string,
) => {
  const response = await api.post(
      `/loan/${loanApplicationId}/approve`,
  );

  return response.data;
};
