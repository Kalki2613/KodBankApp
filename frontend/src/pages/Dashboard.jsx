import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import confetti from 'canvas-confetti';

export default function Dashboard() {
    const [balance, setBalance] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleCheckBalance = async () => {
        setLoading(true);
        setError('');
        const token = Cookies.get('auth_token');

        if (!token) {
            setError('No session found. Please login again.');
            setLoading(false);
            setTimeout(() => navigate('/login'), 2000);
            return;
        }

        try {
            const response = await axios.get('http://localhost:5000/api/balance', {
                headers: { Authorization: `Bearer ${token}` },
                withCredentials: true
            });

            setBalance(response.data.balance);

            // Party Popper Confetti Animation
            var duration = 3 * 1000;
            var animationEnd = Date.now() + duration;
            var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

            var interval = setInterval(function () {
                var timeLeft = animationEnd - Date.now();
                if (timeLeft <= 0) return clearInterval(interval);
                var particleCount = 50 * (timeLeft / duration);
                confetti({ ...defaults, particleCount, origin: { x: Math.random(), y: Math.random() - 0.2 } });
            }, 250);

        } catch (err) {
            setError(err.response?.data?.error || 'Failed to fetch balance. Invalid or expired token.');
            if (err.response?.status === 401) {
                setTimeout(() => navigate('/login'), 2000);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        Cookies.remove('auth_token');
        navigate('/login');
    };

    return (
        <div className="min-h-screen relative overflow-hidden bg-slate-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900 via-slate-900 to-black px-4 flex flex-col items-center justify-center">

            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-[100px] pointer-events-none"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-500/20 rounded-full blur-[100px] pointer-events-none"></div>

            <div className="relative z-10 w-full max-w-2xl bg-slate-800/40 backdrop-blur-2xl rounded-[2rem] border border-slate-700/50 shadow-2xl p-10 text-center transition-all">

                <div className="flex justify-between items-start mb-8">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 mb-2 text-left">
                            Dashboard
                        </h1>
                        <p className="text-slate-400 text-left font-medium">Manage your Kodbank account</p>
                    </div>
                    <button onClick={handleLogout} className="text-sm px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 rounded-full transition-colors border border-slate-600/50">
                        Log out
                    </button>
                </div>

                <div className="py-12 px-6 bg-slate-900/40 rounded-3xl border border-slate-700/50 mb-8 shadow-inner relative overflow-hidden group min-h-[200px] flex items-center justify-center flex-col">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-fuchsia-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                    {error ? (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl font-medium inline-block relative z-10">
                            {error}
                        </div>
                    ) : balance !== null ? (
                        <div className="transform transition-all animate-[bounce_0.5s_ease-out] relative z-10">
                            <p className="text-slate-400 text-lg font-medium mb-2">Available Balance</p>
                            <div className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400 tracking-tight">
                                ${parseFloat(balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                    ) : (
                        <div className="text-slate-500 text-lg relative z-10">
                            Click the button below to view your balance safely.
                        </div>
                    )}
                </div>

                <button
                    onClick={handleCheckBalance}
                    disabled={loading}
                    className="group relative w-full sm:w-auto min-w-[240px] px-8 py-4 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-bold text-lg rounded-2xl shadow-[0_0_30px_rgba(6,182,212,0.4)] transform transition-all hover:scale-105 active:scale-95 flex justify-center items-center mx-auto overflow-hidden border border-cyan-400/30"
                >
                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 rounded-2xl"></div>
                    <span className="relative z-10 flex items-center justify-center">
                        {loading ? (
                            <span className="animate-spin h-6 w-6 border-2 border-white/30 border-t-white rounded-full"></span>
                        ) : (
                            <>
                                <svg className="w-6 h-6 mr-2 opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Check Balance
                            </>
                        )}
                    </span>
                </button>
            </div>
        </div>
    );
}
