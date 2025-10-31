import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import { useToast } from '../contexts/ToastContext';
import { Button, Input, Card } from '../components/ui';
import { GoogleIcon } from '../components/Icons';

export const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const toast = useToast();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
            }
            toast(`${isLogin ? 'Logged in' : 'Signed up'} successfully!`, 'success');
            navigate('/');
        } catch (error: any) {
            toast(error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setGoogleLoading(true);
        try {
            await signInWithPopup(auth, googleProvider);
            toast('Logged in with Google successfully!', 'success');
            navigate('/');
        } catch (error: any) {
            toast(error.message, 'error');
        } finally {
            setGoogleLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
            <Card className="w-full max-w-md mx-4">
                <div className="p-8">
                    <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">
                        {isLogin ? 'Welcome Back!' : 'Create an Account'}
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                        <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                        <Button type="submit" className="w-full" isLoading={loading}>
                            {isLogin ? 'Login' : 'Sign Up'}
                        </Button>
                    </form>
                    <div className="mt-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">Or continue with</span>
                            </div>
                        </div>
                        <div className="mt-6">
                            <Button variant="secondary" className="w-full" onClick={handleGoogleSignIn} isLoading={googleLoading}>
                                <GoogleIcon className="w-5 h-5 mr-2" />
                                Sign in with Google
                            </Button>
                        </div>
                    </div>
                    <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
                        {isLogin ? "Don't have an account?" : 'Already have an account?'}
                        <button onClick={() => setIsLogin(!isLogin)} className="font-medium text-blue-600 hover:text-blue-500 ml-1">
                            {isLogin ? 'Sign up' : 'Login'}
                        </button>
                    </p>
                </div>
            </Card>
        </div>
    );
};
