
import { Timestamp } from 'firebase/firestore';

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  mobile: string;
  address?: string;
  imageUrl?: string;
  createdAt: Timestamp;
  userId: string;
}

export type TransactionType = 'credit' | 'debit';

export interface Transaction {
  id: string;
  supplierId: string;
  amount: number;
  type: TransactionType;
  description: string;
  date: Timestamp;
  userId: string;
}

export type RecycledItemType = 'supplier' | 'transaction';

export interface RecycledItem {
  id: string;
  type: RecycledItemType;
  data: Supplier | Transaction;
  deletedAt: Timestamp;
  userId: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
