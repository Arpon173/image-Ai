
import React, { useState, useContext, ChangeEvent, FormEvent, useRef } from 'react';
import { GlobalStateContext } from '../context/GlobalStateContext';
import { APP_NAME } from '../config';
import { generateImage } from '../services/geminiService';
import { User, CreditPackage, PaymentDetails, PaymentRequest, AspectRatio } from '../types';
import {
  LayoutDashboard, LogOut, User as UserIcon, Settings, DollarSign, CheckCircle, XCircle, Trash2, Edit, PlusCircle, CreditCard, Bot, Image as ImageIcon, Download, Palette, ShieldCheck, ShoppingCart, BarChart, Server
} from 'lucide-react';


// Lightweight toast notification placeholder
const toast = {
    success: (message: string) => alert(`SUCCESS: ${message}`),
    error: (message: string) => alert(`ERROR: ${message}`),
    promise: <T,>(promise: Promise<T>, messages: { loading: string; success: string; error: string; }) => {
        alert(messages.loading);
        promise
            .then(() => alert(messages.success))
            .catch(() => alert(messages.error));
        return promise;
    }
};

const Sidebar: React.FC<{ activePage: string; setActivePage: (page: string) => void; onLogout: () => void }> = ({ activePage, setActivePage, onLogout }) => {
    const { state } = useContext(GlobalStateContext);
    const isAdmin = state.currentUser?.role === 'admin';

    const navItems = [
        { id: 'generate', label: 'Generate Image', icon: Bot, role: ['user', 'admin'] },
        { id: 'buy_credits', label: 'Buy Credits', icon: ShoppingCart, role: ['user'] },
    ];

    const adminNavItems = [
        { id: 'admin_dashboard', label: 'Dashboard', icon: LayoutDashboard, role: ['admin'] },
        { id: 'user_management', label: 'Users', icon: UserIcon, role: ['admin'] },
        { id: 'payment_verification', label: 'Payments', icon: ShieldCheck, role: ['admin'] },
        { id: 'website_config', label: 'Configuration', icon: Settings, role: ['admin'] },
    ];

    const renderNavItems = (items: typeof navItems) => items.map(item => (
        <li key={item.id}>
            <button
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activePage === item.id ? 'bg-purple-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
            >
                <item.icon size={20} />
                <span className="font-medium">{item.label}</span>
            </button>
        </li>
    ));

    return (
        <aside className="w-64 bg-gray-800 text-white p-4 flex flex-col fixed h-full">
            <div className="flex items-center gap-2 text-2xl font-bold text-purple-400 mb-8 px-2">
                <ImageIcon size={28} />
                <span>{APP_NAME}</span>
            </div>
            <nav className="flex-grow">
                <ul className="space-y-2">
                    {renderNavItems(navItems)}
                    {isAdmin && <div className="my-4 border-t border-gray-700"></div>}
                    {isAdmin && renderNavItems(adminNavItems)}
                </ul>
            </nav>
            <div className="mt-auto">
                 <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-red-500 hover:text-white transition-colors"
                >
                    <LogOut size={20} />
                    <span className="font-medium">Logout</span>
                </button>
            </div>
        </aside>
    );
};

const Header: React.FC = () => {
    const { state } = useContext(GlobalStateContext);
    const user = state.currentUser;

    return (
        <header className="bg-gray-800/50 backdrop-blur-sm p-4 flex justify-end items-center sticky top-0 z-10 border-b border-gray-700">
            <div className="flex items-center gap-4 text-white">
                <div className="flex items-center gap-2 bg-gray-700 px-3 py-1.5 rounded-full">
                    <CreditCard size={18} className="text-purple-400" />
                    <span className="font-semibold text-sm">
                        {user?.role === 'admin' ? 'Unlimited' : user?.credits} Credits
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center font-bold text-sm">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <p className="font-semibold text-sm">{user?.name}</p>
                        <p className="text-xs text-gray-400">{user?.email}</p>
                    </div>
                </div>
            </div>
        </header>
    );
};

// --- USER FACING PAGES ---

const ImageGenerationPage: React.FC = () => {
    const [prompt, setPrompt] = useState('');
    const [negativePrompt, setNegativePrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [stylePreset, setStylePreset] = useState('photorealistic');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionImages, setSessionImages] = useState<{ id: string, url: string, prompt: string }[]>([]);
    
    const { state, dispatch } = useContext(GlobalStateContext);
    const userCredits = state.currentUser?.credits ?? 0;

    const handleGenerate = async () => {
        if (!prompt.trim()) {
            toast.error('Please enter a prompt.');
            return;
        }
        if (userCredits < 1 && state.currentUser?.role !== 'admin') {
            toast.error('You do not have enough credits.');
            return;
        }
        
        setIsLoading(true);

        if(state.currentUser?.role !== 'admin') {
          const updatedUser = { ...state.currentUser!, credits: state.currentUser!.credits - 1 };
          dispatch({ type: 'UPDATE_USER', payload: updatedUser });
        }

        const fullPrompt = `${prompt}, ${stylePreset} style${negativePrompt ? `, negative prompt: ${negativePrompt}` : ''}`;
        
        try {
            const imageUrl = await generateImage(fullPrompt, aspectRatio);
            setSessionImages(prev => [{ id: Date.now().toString(), url: imageUrl, prompt: prompt }, ...prev]);
            toast.success('Image generated successfully!');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "An unknown error occurred.");
            // Refund credit on failure
            if(state.currentUser?.role !== 'admin') {
              const updatedUser = { ...state.currentUser!, credits: state.currentUser!.credits + 1 };
              dispatch({ type: 'UPDATE_USER', payload: updatedUser });
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = (id: string) => {
        setSessionImages(prev => prev.filter(img => img.id !== id));
    };
    
    const aspectRatios: AspectRatio[] = ["1:1", "3:4", "4:3", "9:16", "16:9"];
    const stylePresets = ['photorealistic', 'cinematic', 'anime', 'fantasy art', '3d render', 'pixel art'];

    return (
        <div className="p-8 text-white space-y-8">
            <h1 className="text-3xl font-bold">Image Generation</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-gray-800 p-6 rounded-lg">
                        <h2 className="text-xl font-semibold mb-4">Craft Your Vision</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Prompt</label>
                                <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={4} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600 focus:ring-purple-500 focus:border-purple-500 transition" placeholder="e.g., A majestic lion in a futuristic city..."></textarea>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Negative Prompt (Optional)</label>
                                <textarea value={negativePrompt} onChange={e => setNegativePrompt(e.target.value)} rows={2} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600 focus:ring-purple-500 focus:border-purple-500 transition" placeholder="e.g., blurry, ugly, deformed..."></textarea>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Aspect Ratio</label>
                                <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value as AspectRatio)} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600 focus:ring-purple-500 focus:border-purple-500 transition">
                                    {aspectRatios.map(ar => <option key={ar} value={ar}>{ar}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Style Preset</label>
                                <select value={stylePreset} onChange={e => setStylePreset(e.target.value)} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600 focus:ring-purple-500 focus:border-purple-500 transition">
                                    {stylePresets.map(style => <option key={style} value={style}>{style.charAt(0).toUpperCase() + style.slice(1)}</option>)}
                                </select>
                            </div>
                            <button onClick={handleGenerate} disabled={isLoading || (userCredits < 1 && state.currentUser?.role !== 'admin')} className="w-full py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-all disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                                {isLoading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <Bot size={20} />}
                                Generate (1 Credit)
                            </button>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <h2 className="text-xl font-semibold mb-4">Session Gallery</h2>
                    <div className="bg-gray-800 p-4 rounded-lg min-h-[60vh]">
                        {isLoading && (
                            <div className="w-full aspect-square bg-gray-700 rounded-lg animate-pulse flex items-center justify-center">
                                <ImageIcon size={64} className="text-gray-500"/>
                            </div>
                        )}
                        {!isLoading && sessionImages.length === 0 && (
                             <div className="flex items-center justify-center h-full text-gray-400">Your generated images will appear here.</div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {sessionImages.map(image => (
                                <div key={image.id} className="group relative overflow-hidden rounded-lg">
                                    <img src={image.url} alt={image.prompt} className="w-full h-full object-cover"/>
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                                        <p className="text-sm text-white truncate">{image.prompt}</p>
                                        <div className="flex gap-2 mt-2">
                                            <a href={image.url} download={`${image.prompt.slice(0, 20)}.jpg`} className="p-2 bg-purple-600 rounded-full hover:bg-purple-700"><Download size={16} /></a>
                                            <button onClick={() => handleDelete(image.id)} className="p-2 bg-red-600 rounded-full hover:bg-red-700"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const BuyCreditsPage: React.FC = () => {
    const { state, dispatch } = useContext(GlobalStateContext);
    const { creditPackages, paymentDetails } = state.settings;
    const [selectedPackage, setSelectedPackage] = useState<CreditPackage | null>(null);
    const [transactionId, setTransactionId] = useState('');

    const handleBuyNow = (pkg: CreditPackage) => {
        setSelectedPackage(pkg);
    };

    const handleSubmitPayment = (e: FormEvent) => {
        e.preventDefault();
        if (!transactionId.trim() || !selectedPackage || !state.currentUser) return;

        const newPaymentRequest: PaymentRequest = {
            id: `payment_${Date.now()}`,
            userId: state.currentUser.id,
            userEmail: state.currentUser.email,
            package: selectedPackage,
            transactionId,
            status: 'pending',
            createdAt: new Date().toISOString()
        };
        dispatch({ type: 'ADD_PAYMENT_REQUEST', payload: newPaymentRequest });
        toast.success('Payment request submitted! It will be reviewed shortly.');
        setSelectedPackage(null);
        setTransactionId('');
    };
    
    return (
        <div className="p-8 text-white">
            <h1 className="text-3xl font-bold mb-8">Buy Credits</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {creditPackages.map(pkg => (
                    <div key={pkg.id} className="bg-gray-800 p-6 rounded-lg border border-gray-700 flex flex-col text-center items-center hover:border-purple-500 hover:shadow-lg hover:shadow-purple-500/10 transition-all">
                        <Palette size={40} className="text-purple-400 mb-4"/>
                        <h2 className="text-2xl font-semibold">{pkg.name}</h2>
                        <p className="text-4xl font-bold my-4 text-purple-400">{pkg.credits.toLocaleString()}</p>
                        <p className="text-gray-400 mb-6">Credits</p>
                        <button onClick={() => handleBuyNow(pkg)} className="w-full py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-all">
                            Buy Now for ৳{pkg.price}
                        </button>
                    </div>
                ))}
            </div>
            
            {/* Payment Modal */}
            {selectedPackage && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md relative">
                        <button onClick={() => setSelectedPackage(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                            <XCircle size={24} />
                        </button>
                        <h2 className="text-2xl font-bold mb-4">Complete Your Purchase</h2>
                        <p className="text-gray-300 mb-6">You are buying the <span className="font-semibold text-purple-400">{selectedPackage.name}</span> for <span className="font-semibold">৳{selectedPackage.price}</span>.</p>
                        
                        <div className="bg-gray-700 p-4 rounded-lg text-center">
                            <p className="text-sm text-gray-400">Send ৳{selectedPackage.price} to the following {paymentDetails.methodName} account:</p>
                            <p className="text-lg font-mono my-2">{paymentDetails.accountNumber}</p>
                            {paymentDetails.qrCodeUrl && (
                                <div className="flex justify-center mt-2">
                                     <img src={paymentDetails.qrCodeUrl} alt="Payment QR Code" className="w-40 h-40 rounded-md" />
                                </div>
                            )}
                        </div>

                        <form onSubmit={handleSubmitPayment} className="mt-6">
                            <label className="block text-sm font-medium text-gray-300 mb-1">Transaction ID (TrxID)</label>
                            <input
                                type="text"
                                value={transactionId}
                                onChange={(e) => setTransactionId(e.target.value)}
                                required
                                className="w-full p-2 bg-gray-700 rounded-md border border-gray-600 focus:ring-purple-500 focus:border-purple-500 transition"
                                placeholder="Enter the transaction ID from your payment"
                            />
                            <button type="submit" className="w-full mt-4 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-all">
                                Submit for Verification
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- ADMIN PAGES ---

const AdminDashboardPage: React.FC = () => {
    const { state } = useContext(GlobalStateContext);
    const totalUsers = state.users.length;
    const pendingApprovals = state.payments.filter(p => p.status === 'pending').length;
    const sessionRevenue = state.payments
        .filter(p => p.status === 'approved')
        .reduce((sum, p) => sum + p.package.price, 0);

    const stats = [
        { label: 'Total Session Users', value: totalUsers, icon: UserIcon, color: 'text-blue-400' },
        { label: 'Pending Approvals', value: pendingApprovals, icon: ShieldCheck, color: 'text-yellow-400' },
        { label: 'Session Revenue', value: `৳${sessionRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-green-400' },
        { label: 'Server Status', value: 'Online', icon: Server, color: 'text-green-400' },
    ];
    
    return (
        <div className="p-8 text-white">
            <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map(stat => (
                    <div key={stat.label} className="bg-gray-800 p-6 rounded-lg border border-gray-700">
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-gray-400">{stat.label}</p>
                            <stat.icon size={24} className={stat.color} />
                        </div>
                        <p className="text-3xl font-bold mt-2">{stat.value}</p>
                    </div>
                ))}
            </div>
             {/* Add more widgets like recent activity, charts etc. here */}
        </div>
    );
};


const UserManagementPage: React.FC = () => {
    const { state, dispatch } = useContext(GlobalStateContext);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [credits, setCredits] = useState(0);

    const handleToggleBlock = (user: User) => {
        const updatedUser = { ...user, isBlocked: !user.isBlocked };
        dispatch({ type: 'UPDATE_USER', payload: updatedUser });
        toast.success(`User ${user.isBlocked ? 'unblocked' : 'blocked'}.`);
    };

    const handleOpenCreditModal = (user: User) => {
        setEditingUser(user);
        setCredits(0);
    };

    const handleCreditChange = () => {
        if (!editingUser) return;
        const updatedUser = { ...editingUser, credits: Math.max(0, editingUser.credits + credits) };
        dispatch({ type: 'UPDATE_USER', payload: updatedUser });
        toast.success(`Credits updated for ${editingUser.email}.`);
        setEditingUser(null);
    };

    return (
        <div className="p-8 text-white">
            <h1 className="text-3xl font-bold mb-8">User Management</h1>
            <div className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
                <table className="w-full text-left">
                    <thead className="bg-gray-700">
                        <tr>
                            <th className="p-4">Email</th>
                            <th className="p-4">Name</th>
                            <th className="p-4">Credits</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {state.users.map(user => (
                            <tr key={user.id} className="border-b border-gray-700 last:border-b-0 hover:bg-gray-700/50">
                                <td className="p-4">{user.email}</td>
                                <td className="p-4">{user.name}</td>
                                <td className="p-4">{user.credits}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 text-xs rounded-full ${user.isBlocked ? 'bg-red-500/30 text-red-300' : 'bg-green-500/30 text-green-300'}`}>
                                        {user.isBlocked ? 'Blocked' : 'Active'}
                                    </span>
                                </td>
                                <td className="p-4 flex gap-2">
                                    <button onClick={() => handleOpenCreditModal(user)} className="p-2 bg-blue-600 rounded-md hover:bg-blue-700"><PlusCircle size={16} /></button>
                                    <button onClick={() => handleToggleBlock(user)} className={`p-2 rounded-md ${user.isBlocked ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                                        {user.isBlocked ? <CheckCircle size={16} /> : <XCircle size={16} />}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

             {/* Credit Modal */}
            {editingUser && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md">
                        <h2 className="text-2xl font-bold mb-4">Manage Credits</h2>
                        <p className="text-gray-300 mb-6">For user: <span className="font-semibold text-purple-400">{editingUser.email}</span></p>
                        <p className="mb-2">Current Credits: {editingUser.credits}</p>
                         <label className="block text-sm font-medium text-gray-300 mb-1">Add or Remove Credits (use - for removal)</label>
                         <input
                            type="number"
                            value={credits}
                            onChange={(e) => setCredits(parseInt(e.target.value) || 0)}
                            className="w-full p-2 bg-gray-700 rounded-md border border-gray-600"
                         />
                         <div className="flex gap-4 mt-6">
                            <button onClick={() => setEditingUser(null)} className="w-full py-2 bg-gray-600 hover:bg-gray-700 rounded-lg font-semibold">Cancel</button>
                            <button onClick={handleCreditChange} className="w-full py-2 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold">Update Credits</button>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const PaymentVerificationPage: React.FC = () => {
    const { state, dispatch } = useContext(GlobalStateContext);
    const pendingPayments = state.payments.filter(p => p.status === 'pending');

    const handlePayment = (id: string, status: 'approved' | 'rejected') => {
        dispatch({ type: 'UPDATE_PAYMENT_STATUS', payload: { id, status } });
        toast.success(`Payment ${status}.`);
    };

    return (
         <div className="p-8 text-white">
            <h1 className="text-3xl font-bold mb-8">Payment Verification</h1>
            <div className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
                <table className="w-full text-left">
                    <thead className="bg-gray-700">
                        <tr>
                            <th className="p-4">User Email</th>
                            <th className="p-4">Package</th>
                            <th className="p-4">Price</th>
                            <th className="p-4">TrxID</th>
                            <th className="p-4">Date</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pendingPayments.length > 0 ? pendingPayments.map(p => (
                            <tr key={p.id} className="border-b border-gray-700 last:border-b-0 hover:bg-gray-700/50">
                                <td className="p-4">{p.userEmail}</td>
                                <td className="p-4">{p.package.name} ({p.package.credits} credits)</td>
                                <td className="p-4">৳{p.package.price}</td>
                                <td className="p-4 font-mono">{p.transactionId}</td>
                                <td className="p-4 text-sm">{new Date(p.createdAt).toLocaleString()}</td>
                                <td className="p-4 flex gap-2">
                                    <button onClick={() => handlePayment(p.id, 'approved')} className="p-2 bg-green-600 rounded-md hover:bg-green-700"><CheckCircle size={16} /></button>
                                    <button onClick={() => handlePayment(p.id, 'rejected')} className="p-2 bg-red-600 rounded-md hover:bg-red-700"><XCircle size={16} /></button>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={6} className="text-center p-8 text-gray-400">No pending payments.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const WebsiteConfigurationPage: React.FC = () => {
    const { state, dispatch } = useContext(GlobalStateContext);
    const [paymentDetails, setPaymentDetails] = useState<PaymentDetails>(state.settings.paymentDetails);
    const [editingPackage, setEditingPackage] = useState<CreditPackage | Partial<CreditPackage> | null>(null);
    
    const handlePaymentDetailsChange = (e: ChangeEvent<HTMLInputElement>) => {
        setPaymentDetails({ ...paymentDetails, [e.target.name]: e.target.value });
    };

    const handleSavePaymentDetails = (e: FormEvent) => {
        e.preventDefault();
        dispatch({ type: 'UPDATE_SETTINGS', payload: { paymentDetails } });
        toast.success('Payment details updated.');
    };
    
    const handleQrUpload = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;
                const updatedDetails = { ...paymentDetails, qrCodeUrl: base64String };
                setPaymentDetails(updatedDetails);
                dispatch({ type: 'UPDATE_SETTINGS', payload: { paymentDetails: updatedDetails } });
                toast.success('QR Code updated.');
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSavePackage = () => {
        if (!editingPackage?.name || !editingPackage.credits || !editingPackage.price) {
            toast.error("All package fields are required.");
            return;
        }

        if ('id' in editingPackage && editingPackage.id) {
             dispatch({ type: 'UPDATE_CREDIT_PACKAGE', payload: editingPackage as CreditPackage });
             toast.success('Package updated.');
        } else {
             const newPackage: CreditPackage = {
                id: `pkg_${Date.now()}`,
                name: editingPackage.name,
                credits: editingPackage.credits,
                price: editingPackage.price,
            };
             dispatch({ type: 'ADD_CREDIT_PACKAGE', payload: newPackage });
             toast.success('New package added.');
        }
        setEditingPackage(null);
    };

    const handleDeletePackage = (id: string) => {
        if (window.confirm("Are you sure you want to delete this package?")) {
            dispatch({ type: 'DELETE_CREDIT_PACKAGE', payload: id });
            toast.success('Package deleted.');
        }
    };

    return (
        <div className="p-8 text-white space-y-12">
            <div>
                <h1 className="text-3xl font-bold mb-8">Website Configuration</h1>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Payment Settings */}
                    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
                        <h2 className="text-xl font-semibold mb-4">Payment Settings</h2>
                        <form onSubmit={handleSavePaymentDetails} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Method Name</label>
                                <input type="text" name="methodName" value={paymentDetails.methodName} onChange={handlePaymentDetailsChange} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600"/>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Account Number</label>
                                <input type="text" name="accountNumber" value={paymentDetails.accountNumber} onChange={handlePaymentDetailsChange} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600"/>
                            </div>
                            <div className="flex items-end gap-4">
                                <div className="flex-grow">
                                    <label className="block text-sm font-medium text-gray-300 mb-1">QR Code</label>
                                    <label htmlFor="qr-upload" className="w-full cursor-pointer text-center py-2 bg-gray-600 hover:bg-gray-500 rounded-lg font-semibold transition-all block">
                                        Upload New QR
                                    </label>
                                    <input id="qr-upload" type="file" accept="image/*" onChange={handleQrUpload} className="hidden"/>
                                </div>
                                <img src={paymentDetails.qrCodeUrl} alt="QR Code" className="w-24 h-24 rounded-md bg-white p-1"/>
                            </div>
                            <button type="submit" className="w-full py-2 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold">Save Payment Settings</button>
                        </form>
                    </div>

                    {/* Credit Packages */}
                    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
                         <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-semibold">Credit Packages</h2>
                            <button onClick={() => setEditingPackage({})} className="flex items-center gap-2 py-2 px-4 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold"><PlusCircle size={18}/> Add Package</button>
                        </div>
                        <div className="space-y-2">
                            {state.settings.creditPackages.map(pkg => (
                                <div key={pkg.id} className="flex items-center justify-between bg-gray-700 p-3 rounded-md">
                                    <div>
                                        <p className="font-semibold">{pkg.name}</p>
                                        <p className="text-sm text-gray-400">{pkg.credits} credits for ৳{pkg.price}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => setEditingPackage(pkg)} className="p-2 text-gray-300 hover:text-white"><Edit size={16}/></button>
                                        <button onClick={() => handleDeletePackage(pkg.id)} className="p-2 text-gray-300 hover:text-red-400"><Trash2 size={16}/></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Package Edit/Add Modal */}
            {editingPackage && (
                 <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md space-y-4">
                        <h2 className="text-2xl font-bold">{editingPackage.id ? 'Edit' : 'Add'} Package</h2>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Package Name</label>
                            <input type="text" value={editingPackage.name || ''} onChange={(e) => setEditingPackage({...editingPackage, name: e.target.value})} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600"/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Credits</label>
                            <input type="number" value={editingPackage.credits || ''} onChange={(e) => setEditingPackage({...editingPackage, credits: parseInt(e.target.value) || 0})} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600"/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Price (৳)</label>
                            <input type="number" value={editingPackage.price || ''} onChange={(e) => setEditingPackage({...editingPackage, price: parseInt(e.target.value) || 0})} className="w-full p-2 bg-gray-700 rounded-md border border-gray-600"/>
                        </div>
                         <div className="flex gap-4 pt-4">
                            <button onClick={() => setEditingPackage(null)} className="w-full py-2 bg-gray-600 hover:bg-gray-700 rounded-lg font-semibold">Cancel</button>
                            <button onClick={handleSavePackage} className="w-full py-2 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold">Save Package</button>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
};


const DashboardPage: React.FC = () => {
    const { state, dispatch } = useContext(GlobalStateContext);
    const initialPage = state.currentUser?.role === 'admin' ? 'admin_dashboard' : 'generate';
    const [activePage, setActivePage] = useState(initialPage);

    const handleLogout = () => {
        dispatch({ type: 'LOGOUT' });
        toast.success("You've been logged out.");
    };

    const renderContent = () => {
        switch (activePage) {
            case 'generate': return <ImageGenerationPage />;
            case 'buy_credits': return <BuyCreditsPage />;
            case 'admin_dashboard': return <AdminDashboardPage />;
            case 'user_management': return <UserManagementPage />;
            case 'payment_verification': return <PaymentVerificationPage />;
            case 'website_config': return <WebsiteConfigurationPage />;
            default: return <ImageGenerationPage />;
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-900">
            <Sidebar activePage={activePage} setActivePage={setActivePage} onLogout={handleLogout} />
            <main className="flex-1 ml-64">
                <Header />
                <div className="p-0">
                    {renderContent()}
                </div>
            </main>
        </div>
    );
};

export default DashboardPage;
