
import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../contexts/ToastContext';
import { useData } from '../hooks/useData';
import { Button, Input, Card, Modal, Skeleton } from '../components/ui';
import { Supplier } from '../types';
import { PlusCircle, Trash, Search, User, Phone, MapPin, UploadCloud } from '../components/Icons';
import { motion, AnimatePresence } from 'framer-motion';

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
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} error={errors.name} required />
            <Input label="Mobile Number" value={mobile} onChange={e => setMobile(e.target.value)} error={errors.mobile} type="tel" required />
            <Input label="Address (Optional)" value={address} onChange={e => setAddress(e.target.value)} />
            <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>
                <Button type="submit" isLoading={loading}>{supplier ? 'Update' : 'Add'} Supplier</Button>
            </div>
        </form>
    );
};

export const SuppliersListPage = () => {
    const { suppliers, loading, deleteSupplier } = useData();
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setModalOpen] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState<Supplier | null>(null);
    const toast = useToast();
    
    const filteredSuppliers = useMemo(() => {
        return suppliers.filter(s =>
            s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.mobile.includes(searchTerm)
        );
    }, [suppliers, searchTerm]);

    const handleDelete = async () => {
        if(!confirmDelete) return;
        try {
            await deleteSupplier(confirmDelete);
            toast('Supplier moved to Recycle Bin', 'success');
        } catch(error: any) {
            toast(error.message, 'error');
        } finally {
            setConfirmDelete(null);
        }
    };

    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Suppliers</h1>
                <div className="w-full md:w-auto flex gap-4">
                    <div className="relative flex-grow">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search suppliers..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                    </div>
                    <Button onClick={() => setModalOpen(true)}>
                        <PlusCircle size={20} className="mr-2"/> Add Supplier
                    </Button>
                </div>
            </div>

            {loading.suppliers && <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}</div>}
            
            {!loading.suppliers && filteredSuppliers.length === 0 ? (
                <div className="text-center py-16">
                    <p className="text-gray-500 dark:text-gray-400">
                        {searchTerm ? 'No suppliers match your search.' : 'No suppliers found. Add one to get started!'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AnimatePresence>
                    {filteredSuppliers.map((s, index) => (
                        <motion.div
                            key={s.id}
                            layout
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ duration: 0.3, delay: index * 0.05 }}
                        >
                            <Card className="flex flex-col h-full hover:shadow-xl transition-shadow duration-300">
                                <Link to={`/supplier/${s.id}`} className="flex-grow p-4">
                                    <div className="flex items-start space-x-4">
                                        <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 flex-shrink-0 flex items-center justify-center overflow-hidden">
                                            {s.imageUrl ? <img src={s.imageUrl} alt={s.name} className="w-full h-full object-cover"/> : <User size={32} className="text-gray-400" />}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold text-lg text-gray-800 dark:text-white truncate" title={s.name}>{s.name}</h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center"><Phone size={14} className="mr-1.5 flex-shrink-0"/>{s.mobile}</p>
                                            {s.address && <p className="text-sm text-gray-500 dark:text-gray-400 flex items-start mt-1"><MapPin size={14} className="mr-1.5 mt-0.5 flex-shrink-0"/>{s.address}</p>}
                                        </div>
                                    </div>
                                </Link>
                                <div className="p-2 bg-gray-50 dark:bg-gray-700/50 flex justify-end items-center">
                                    <button onClick={() => setConfirmDelete(s)} className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors">
                                        <Trash size={20} />
                                    </button>
                                </div>
                            </Card>
                        </motion.div>
                    ))}
                    </AnimatePresence>
                </div>
            )}
            
            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title="Add New Supplier">
                <SupplierForm onDone={() => setModalOpen(false)} />
            </Modal>
            <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm Delete">
                <div>
                    <p className="dark:text-gray-300">Are you sure you want to move '{confirmDelete?.name}' and all its transactions to the recycle bin?</p>
                    <div className="flex justify-end space-x-2 pt-4 mt-4">
                        <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={handleDelete}>Delete</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};