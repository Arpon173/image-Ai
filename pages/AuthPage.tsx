
import React, { useState, useContext } from 'react';
import { GlobalStateContext } from '../context/GlobalStateContext';
import { ADMIN_EMAIL, ADMIN_PASSWORD, APP_NAME } from '../config';
import { User } from '../types';
import { Image } from 'lucide-react';

// A lightweight toast notification placeholder
const toast = {
    success: (message: string) => alert(`SUCCESS: ${message}`),
    error: (message: string) => alert(`ERROR: ${message}`),
};

const AuthPage: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { state, dispatch } = useContext(GlobalStateContext);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLogin) {
            // Admin Login
            if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
                const adminUser: User = { id: 'admin', name: 'Admin', email: ADMIN_EMAIL, credits: Infinity, role: 'admin', isBlocked: false };
                dispatch({ type: 'LOGIN', payload: adminUser });
                toast.success('Admin login successful!');
                return;
            }
            // User Login
            const user = state.users.find(u => u.email === email && u.isBlocked === false); // Faking password check
            if (user) {
                dispatch({ type: 'LOGIN', payload: user });
                toast.success('Login successful!');
            } else if (state.users.find(u => u.email === email && u.isBlocked === true)) {
                toast.error('Your account is blocked. Please contact support.');
            } else {
                toast.error('Invalid credentials or user not found.');
            }
        } else {
            // Sign-Up
            if (state.users.some(u => u.email === email)) {
                toast.error('An account with this email already exists.');
                return;
            }
            const newUser: User = {
                id: `user_${Date.now()}`,
                name,
                email,
                credits: 10, // 10 free starter credits
                role: 'user',
                isBlocked: false,
            };
            dispatch({ type: 'REGISTER', payload: newUser });
            toast.success('Registration successful! Welcome.');
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center gap-2 text-3xl font-bold text-purple-400">
                        <Image size={32} />
                        <h1>{APP_NAME}</h1>
                    </div>
                    <p className="text-gray-400 mt-2">Generate stunning visuals with the power of AI.</p>
                </div>

                <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl shadow-purple-500/10">
                    <div className="flex border-b border-gray-700 mb-6">
                        <button onClick={() => setIsLogin(true)} className={`w-1/2 py-3 text-sm font-medium ${isLogin ? 'text-purple-400 border-b-2 border-purple-400' : 'text-gray-400'}`}>
                            Login
                        </button>
                        <button onClick={() => setIsLogin(false)} className={`w-1/2 py-3 text-sm font-medium ${!isLogin ? 'text-purple-400 border-b-2 border-purple-400' : 'text-gray-400'}`}>
                            Sign Up
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {!isLogin && (
                            <div>
                                <label className="text-sm font-medium text-gray-300">Name</label>
                                <input type="text" value={name} onChange={e => setName(e.target.value)} required
                                    className="w-full mt-1 p-3 bg-gray-700 rounded-lg border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none transition" />
                            </div>
                        )}
                        <div>
                            <label className="text-sm font-medium text-gray-300">Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                                className="w-full mt-1 p-3 bg-gray-700 rounded-lg border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none transition" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-300">Password</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                                className="w-full mt-1 p-3 bg-gray-700 rounded-lg border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:outline-none transition" />
                        </div>
                        <button type="submit"
                            className="w-full py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105">
                            {isLogin ? 'Login' : 'Create Account'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
