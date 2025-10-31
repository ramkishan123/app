
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../hooks/useData';
import { useToast } from '../contexts/ToastContext';
import { Button, Input, Card, Modal, Skeleton } from '../components/ui';
import { Supplier, Transaction, TransactionType } from '../types';
import { PlusCircle, Edit, Trash, ArrowLeft, User, Phone, MapPin, UploadCloud } from '../components/Icons';
import { format } from 'date-fns';

const SupplierForm: React.FC<{ supplier?: Supplier; onDone: () => void; }> = ({ supplier, onDone }) => {
    const [name, setName] = useState(supplier?.name || '');
    const [mobile, setMobile] = useState(supplier?.mobile || '');
    const [address, setAddress] = useState(supplier?.address || '');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState(supplier?.imageUrl || '');
    const [errors, setErrors] = useState<{ name?: string, mobile?: string }>({});
    const [loading, setLoading] = useState(false);
    const { addSupplier, updateSupplier } = useData();
    const toast = useToast();

    const validate = () => {
        const newErrors: { name?: string, mobile?: string } = {};
        if (!name.trim()) newErrors.name = "Name is required";
        if (!mobile.trim()) newErrors.mobile = "Mobile number is required";
        else if (!/^\d{10}$/.test(mobile.replace(/\s/g, ''))) newErrors.mobile = "Mobile must be 10 digits";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setLoading(true);
        try {
            if (supplier) {
                await updateSupplier(supplier.id, { name, mobile, address }, imageFile || undefined);
                toast('Supplier updated successfully!', 'success');
            } else {
                await addSupplier({ name, mobile, address }, imageFile || undefined);
                toast('Supplier added successfully!', 'success');
            }
            onDone();
        } catch (error: any) {
            toast(error.message, 'error');
        } finally {
            setLoading(false);
        }
    };
    
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center space-x-4">
                <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center overflow-hidden">
                    {imagePreview ? <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" /> : <User size={48} className="text-gray-400" />}
                </div>
                <label className="cursor-pointer">
                    <span className="flex items-center px-3 py-2 border rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                        <UploadCloud size={16} className="mr-2"/> Upload Image
                    </span>
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
            </div>
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} error={errors.name} required/>
            <Input label="Mobile Number" value={mobile} onChange={e => setMobile(e.target.value)} error={errors.mobile} type="tel" required/>
            <Input label="Address (Optional)" value={address} onChange={e => setAddress(e.target.value)} />
            <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                <Button type="submit" isLoading={loading}>{supplier ? 'Update' : 'Add'} Supplier</Button>
            </div>
        </form>
    );
};

const TransactionForm: React.FC<{ supplierId: string, transaction?: Transaction, onDone: () => void }> = ({ supplierId, transaction, onDone }) => {
    const [amount, setAmount] = useState(transaction?.amount.toString() || '');
    const [type, setType] = useState<TransactionType>(transaction?.type || 'credit');
    const [description, setDescription] = useState(transaction?.description || '');
    const [loading, setLoading] = useState(false);
    const { addTransaction, updateTransaction } = useData();
    const toast = useToast();
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if(!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
            toast('Please enter a valid positive amount', 'error');
            return;
        }
        setLoading(true);
        try {
            if (transaction) {
                await updateTransaction(supplierId, transaction.id, { amount: Number(amount), type, description });
                toast('Transaction updated!', 'success');
            } else {
                await addTransaction(supplierId, { amount: Number(amount), type, description });
                toast('Transaction added!', 'success');
            }
            onDone();
        } catch(error: any) {
            toast(error.message, 'error');
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} required min="0.01" step="0.01" />
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
                <div className="flex mt-1 space-x-2">
                    <button type="button" onClick={() => setType('credit')} className={`flex-1 py-2 rounded-md text-sm transition-colors ${type === 'credit' ? 'bg-red-500 text-white font-semibold' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>Credit (You Owe)</button>
                    <button type="button" onClick={() => setType('debit')} className={`flex-1 py-2 rounded-md text-sm transition-colors ${type === 'debit' ? 'bg-green-500 text-white font-semibold' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>Debit (You Paid)</button>
                </div>
            </div>
            <Input label="Description" value={description} onChange={e => setDescription(e.target.value)} required />
            <div className="flex justify-end space-x-2 pt-4">
                <Button variant="secondary" type="button" onClick={onDone}>Cancel</Button>
                <Button type="submit" isLoading={loading}>{transaction ? 'Update' : 'Add'} Transaction</Button>
            </div>
        </form>
    );
};

export const SupplierDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { suppliers, transactions, fetchTransactions, loading, deleteTransaction } = useData();
    const [isTxModalOpen, setTxModalOpen] = useState(false);
    const [isEditModalOpen, setEditModalOpen] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState<Transaction | null>(null);
    const toast = useToast();

    useEffect(() => {
        if (id) {
            const unsubscribe = fetchTransactions(id);
            return () => unsubscribe && unsubscribe();
        }
    }, [id, fetchTransactions]);

    const supplier = useMemo(() => suppliers.find(s => s.id === id), [suppliers, id]);
    const supplierTransactions = useMemo(() => transactions[id || ''] || [], [transactions, id]);

    const balance = useMemo(() => {
        const credit = supplierTransactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
        const debit = supplierTransactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
        return credit - debit;
    }, [supplierTransactions]);

    const handleDelete = async () => {
        if(!confirmDelete) return;
        try {
            await deleteTransaction(confirmDelete);
            toast('Transaction moved to Recycle Bin', 'success');
        } catch(e: any) {
            toast(e.message, 'error');
        } finally {
            setConfirmDelete(null);
        }
    };
    
    if (loading.suppliers) return <div className="grid gap-6"><Skeleton className="h-48 w-full" /><Skeleton className="h-96 w-full" /></div>;
    if (!supplier) return <div className="text-center py-10 text-gray-500 dark:text-gray-400">Supplier not found. It may have been deleted.</div>;
    
    return (
        <div>
            <button onClick={() => navigate('/suppliers')} className="flex items-center text-blue-600 hover:underline mb-6 font-medium">
                <ArrowLeft size={16} className="mr-2" /> Back to Suppliers
            </button>
            <Card className="mb-6">
                <div className="p-4 md:p-6 flex flex-col md:flex-row items-start space-y-4 md:space-y-0 md:space-x-6">
                    <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 flex-shrink-0 flex items-center justify-center overflow-hidden">
                        {supplier.imageUrl ? <img src={supplier.imageUrl} alt={supplier.name} className="w-full h-full object-cover"/> : <User size={48} className="text-gray-400" />}
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-start">
                           <div>
                                <h1 className="text-2xl font-bold text-gray-800 dark:text-white">{supplier.name}</h1>
                                <p className="text-gray-500 dark:text-gray-400 flex items-center"><Phone size={14} className="mr-1.5"/>{supplier.mobile}</p>
                                {supplier.address && <p className="text-gray-500 dark:text-gray-400 flex items-start mt-1"><MapPin size={14} className="mr-1.5 mt-1"/>{supplier.address}</p>}
                           </div>
                           <Button variant="secondary" onClick={() => setEditModalOpen(true)}><Edit size={16}/></Button>
                        </div>
                        <div className={`mt-4 p-4 rounded-lg ${balance >= 0 ? 'bg-red-100 dark:bg-red-900/50' : 'bg-green-100 dark:bg-green-900/50'}`}>
                            <h3 className={`text-sm font-medium ${balance >= 0 ? 'text-red-800 dark:text-red-200' : 'text-green-800 dark:text-green-200'}`}>Balance</h3>
                            <p className={`text-2xl font-bold ${balance >= 0 ? 'text-red-600 dark:text-red-300' : 'text-green-600 dark:text-green-300'}`}>
                                ₹{Math.abs(balance).toLocaleString()} {balance >= 0 ? '(Owed)' : '(Paid)'}
                            </p>
                        </div>
                    </div>
                </div>
            </Card>

            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">Transaction History</h2>
                <Button onClick={() => setTxModalOpen(true)}>
                    <PlusCircle size={20} className="mr-2"/> Add Transaction
                </Button>
            </div>

            <Card>
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {loading.transactions && supplierTransactions.length === 0 && <div className="p-4 text-center text-gray-500">Loading transactions...</div>}
                    {!loading.transactions && supplierTransactions.length === 0 && <div className="p-10 text-center text-gray-500 dark:text-gray-400">No transactions recorded yet.</div>}
                    {supplierTransactions.map(tx => (
                        <div key={tx.id} className="p-4 flex justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <div className="min-w-0">
                                <p className="font-medium text-gray-800 dark:text-white truncate" title={tx.description}>{tx.description}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{format(tx.date.toDate(), 'PPp')}</p>
                            </div>
                            <div className="flex items-center space-x-4">
                                <p className={`font-bold text-lg ${tx.type === 'credit' ? 'text-red-500' : 'text-green-500'}`}>
                                    {tx.type === 'credit' ? '-' : '+'}₹{tx.amount.toLocaleString()}
                                </p>
                                <button onClick={() => setConfirmDelete(tx)} className="text-gray-400 hover:text-red-500 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                                    <Trash size={18}/>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            <Modal isOpen={isTxModalOpen} onClose={() => setTxModalOpen(false)} title="Add Transaction">
                <TransactionForm supplierId={id!} onDone={() => setTxModalOpen(false)} />
            </Modal>
            <Modal isOpen={isEditModalOpen} onClose={() => setEditModalOpen(false)} title="Edit Supplier">
                <SupplierForm supplier={supplier} onDone={() => setEditModalOpen(false)} />
            </Modal>
            <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm Delete">
                <div>
                    <p className="dark:text-gray-300">Are you sure you want to move this transaction to the recycle bin?</p>
                    <div className="flex justify-end space-x-2 pt-4 mt-4">
                        <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={handleDelete}>Delete</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};