export interface Transaction {
  id: string;
  amount: number;
  category: string;
  date: string; // ISO
  type: 'income' | 'expense' | 'transfer';
  accountId: string;
  toAccountId?: string;
  notes?: string;
}

export interface Account {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'credit';
  balance: number;
}
