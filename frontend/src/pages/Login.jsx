import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/authSlice';
import axios from 'axios';
import { PenTool } from 'lucide-react';

const Login = () => {
    // Modes: 'login', 'register', 'verify-register', 'forgot', 'verify-forgot'
    const [mode, setMode] = useState('login');
    const [formData, setFormData] = useState({ username: '', email: '', password: '', role: 'Reader', otp: '', newPassword: '' });
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');
    const [loading, setLoading] = useState(false);
    const dispatch = useDispatch();

    const handleAction = async (e) => {
        e.preventDefault();
        setError('');
        setMsg('');
        setLoading(true);

        try {
            if (mode === 'login') {
                const res = await axios.post('http://localhost:3000/api/auth/login', { email: formData.email, password: formData.password });
                dispatch(loginSuccess({ user: { _id: res.data._id, id: res.data._id, username: res.data.username, role: res.data.role }, token: res.data.token }));
            } 
            else if (mode === 'register') {
                await axios.post('http://localhost:3000/api/auth/send-otp', { email: formData.email, username: formData.username });
                setMsg('OTP sent to your email.');
                setMode('verify-register');
            }
            else if (mode === 'verify-register') {
                const res = await axios.post('http://localhost:3000/api/auth/register', formData);
                dispatch(loginSuccess({ user: { _id: res.data._id, id: res.data._id, username: res.data.username, role: res.data.role }, token: res.data.token }));
            }
            else if (mode === 'forgot') {
                await axios.post('http://localhost:3000/api/auth/forgot-password/send-otp', { email: formData.email });
                setMsg('OTP sent to your email.');
                setMode('verify-forgot');
            }
            else if (mode === 'verify-forgot') {
                await axios.post('http://localhost:3000/api/auth/forgot-password/reset', { email: formData.email, otp: formData.otp, newPassword: formData.newPassword });
                setMsg('Password reset successful. Please log in.');
                setMode('login');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Action failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-50 font-sans">
            <div className="flex-1 hidden lg:flex flex-col justify-center px-20 bg-[#f7f4ed]">
                <h1 className="font-serif text-8xl font-black tracking-tighter text-slate-900 mb-6">Bloggs.</h1>
                <h2 className="text-3xl font-serif text-slate-800 leading-snug">
                   Every idea needs a <span className="italic">Medium.</span><br/>
                   Read, write, and deepen your understanding.
                </h2>
            </div>
            
            <div className="flex-1 flex flex-col justify-center items-center px-6 shadow-2xl bg-white relative z-10">
                <div className="w-full max-w-sm">
                    <div className="text-center mb-10">
                       <h2 className="text-3xl font-serif font-bold text-slate-900 tracking-tight mb-2">
                           {mode === 'login' && 'Welcome back.'}
                           {mode === 'register' && 'Join Bloggs.'}
                           {mode === 'verify-register' && 'Verify Email.'}
                           {mode === 'forgot' && 'Reset Password.'}
                           {mode === 'verify-forgot' && 'Set New Password.'}
                       </h2>
                    </div>

                    {error && <div className="bg-red-50 text-red-600 p-3 rounded text-sm text-center mb-6">{error}</div>}
                    {msg && <div className="bg-green-50 text-green-700 p-3 rounded text-sm text-center mb-6">{msg}</div>}

                    <form onSubmit={handleAction} className="space-y-5">
                        {(mode === 'register' || mode === 'login' || mode === 'forgot') && (
                            <input type="email" placeholder="Email" className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent" 
                                   value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                        )}

                        {mode === 'register' && (
                            <>
                                <input type="text" placeholder="Username" className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent" 
                                       value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} required />
                                <input type="password" placeholder="Password" className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent" 
                                       value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
                                <select className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent text-slate-600" 
                                        value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                                    <option value="Reader">Reader</option>
                                    <option value="Author">Author</option>
                                </select>
                            </>
                        )}

                        {mode === 'login' && (
                            <input type="password" placeholder="Password" className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent" 
                                   value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
                        )}

                        {(mode === 'verify-register' || mode === 'verify-forgot') && (
                             <input type="text" placeholder="6-digit OTP Code" className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent font-mono tracking-widest text-center" 
                                    value={formData.otp} onChange={e => setFormData({...formData, otp: e.target.value})} required maxLength={6} />
                        )}

                        {mode === 'verify-forgot' && (
                             <input type="password" placeholder="New Password" className="w-full border-b border-slate-300 py-2 focus:outline-none focus:border-slate-800 transition bg-transparent" 
                                    value={formData.newPassword} onChange={e => setFormData({...formData, newPassword: e.target.value})} required />
                        )}

                        <button disabled={loading} type="submit" className="w-full rounded-full bg-slate-900 text-white font-medium py-3 hover:bg-slate-800 transition disabled:opacity-50 mt-6">
                            {mode === 'login' && 'Sign In'}
                            {mode === 'register' && 'Send Verification Code'}
                            {mode === 'verify-register' && 'Verify & Create Account'}
                            {mode === 'forgot' && 'Send Reset Link'}
                            {mode === 'verify-forgot' && 'Reset Password'}
                        </button>
                    </form>

                    <div className="mt-8 text-center text-sm font-medium">
                        {mode === 'login' && (
                            <>
                                <p className="mb-2 text-slate-500">No account? <button onClick={()=>setMode('register')} className="text-slate-900 font-bold hover:underline">Create one</button></p>
                                <button onClick={()=>setMode('forgot')} className="text-slate-500 hover:text-slate-900 transition">Forgot password?</button>
                            </>
                        )}
                        {mode === 'register' && (
                            <p className="text-slate-500">Already have an account? <button onClick={()=>setMode('login')} className="text-slate-900 font-bold hover:underline">Sign in</button></p>
                        )}
                        {(mode === 'forgot' || mode === 'verify-forgot' || mode === 'verify-register') && (
                            <button onClick={()=>setMode('login')} className="text-slate-500 hover:text-slate-900 transition mt-4">Back to login</button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
