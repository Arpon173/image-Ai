
export interface User {
  id: string;
  name: string;
  email: string;
  credits: number;
  role: 'user' | 'admin';
  isBlocked: boolean;
}

export interface CreditPackage {
  id: string;
  name:string;
  credits: number;
  price: number;
}

export interface PaymentDetails {
  methodName: string;
  accountNumber: string;
  qrCodeUrl: string;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userEmail: string;
  package: CreditPackage;
  transactionId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AppSettings {
  paymentDetails: PaymentDetails;
  creditPackages: CreditPackage[];
}

export interface AppState {
  currentUser: User | null;
  isAuthenticated: boolean;
  users: User[];
  payments: PaymentRequest[];
  settings: AppSettings;
}

export type Action =
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'REGISTER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'ADD_PAYMENT_REQUEST'; payload: PaymentRequest }
  | { type: 'UPDATE_PAYMENT_STATUS'; payload: { id: string; status: 'approved' | 'rejected' } }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'ADD_CREDIT_PACKAGE'; payload: CreditPackage }
  | { type: 'UPDATE_CREDIT_PACKAGE'; payload: CreditPackage }
  | { type: 'DELETE_CREDIT_PACKAGE'; payload: string };

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
