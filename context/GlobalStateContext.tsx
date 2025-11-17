
import React, { createContext, useReducer, Dispatch, ReactNode } from 'react';
import { AppState, Action, User } from '../types';

const initialState: AppState = {
  currentUser: null,
  isAuthenticated: false,
  users: [],
  payments: [],
  settings: {
    paymentDetails: {
      methodName: 'Bkash/Nagad',
      accountNumber: '01700000000',
      qrCodeUrl: 'https://i.ibb.co/6r3x1N1/placeholder-qr.png'
    },
    creditPackages: [
      { id: 'pkg1', name: 'Starter Pack', credits: 100, price: 50 },
      { id: 'pkg2', name: 'Pro Pack', credits: 500, price: 200 },
      { id: 'pkg3', name: 'Power User', credits: 1200, price: 450 },
    ]
  }
};

const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, isAuthenticated: true, currentUser: action.payload };
    case 'LOGOUT':
      return { ...state, isAuthenticated: false, currentUser: null };
    case 'REGISTER':
      return {
        ...state,
        isAuthenticated: true,
        currentUser: action.payload,
        users: [...state.users, action.payload]
      };
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map(user => user.id === action.payload.id ? action.payload : user),
        currentUser: state.currentUser?.id === action.payload.id ? action.payload : state.currentUser
      };
    case 'ADD_PAYMENT_REQUEST':
      return { ...state, payments: [...state.payments, action.payload] };
    case 'UPDATE_PAYMENT_STATUS':
      const { id, status } = action.payload;
      const paymentToUpdate = state.payments.find(p => p.id === id);
      if (status === 'approved' && paymentToUpdate) {
        const userToCredit = state.users.find(u => u.id === paymentToUpdate.userId);
        if (userToCredit) {
          const updatedUser: User = {
            ...userToCredit,
            credits: userToCredit.credits + paymentToUpdate.package.credits
          };
          return {
            ...state,
            payments: state.payments.map(p => p.id === id ? { ...p, status } : p),
            users: state.users.map(u => u.id === updatedUser.id ? updatedUser : u),
            currentUser: state.currentUser?.id === updatedUser.id ? updatedUser : state.currentUser
          };
        }
      }
      return {
        ...state,
        payments: state.payments.map(p => p.id === id ? { ...p, status } : p)
      };
    case 'UPDATE_SETTINGS':
        return {
            ...state,
            settings: { ...state.settings, ...action.payload }
        };
    case 'ADD_CREDIT_PACKAGE':
        return {
            ...state,
            settings: {
                ...state.settings,
                creditPackages: [...state.settings.creditPackages, action.payload]
            }
        };
    case 'UPDATE_CREDIT_PACKAGE':
        return {
            ...state,
            settings: {
                ...state.settings,
                creditPackages: state.settings.creditPackages.map(p => p.id === action.payload.id ? action.payload : p)
            }
        };
    case 'DELETE_CREDIT_PACKAGE':
        return {
            ...state,
            settings: {
                ...state.settings,
                creditPackages: state.settings.creditPackages.filter(p => p.id !== action.payload)
            }
        };
    default:
      return state;
  }
};

export const GlobalStateContext = createContext<{
  state: AppState;
  dispatch: Dispatch<Action>;
}>({
  state: initialState,
  dispatch: () => null
});

export const GlobalStateProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <GlobalStateContext.Provider value={{ state, dispatch }}>
      {children}
    </GlobalStateContext.Provider>
  );
};
