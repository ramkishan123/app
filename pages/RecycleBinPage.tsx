
import React, { useState } from 'react';
import { useData } from '../hooks/useData';
import { useToast } from '../contexts/ToastContext';
import { Button, Card, Modal, Skeleton } from '../components/ui';
import { RecycledItem, Supplier, Transaction } from '../types';
import { format } from 'date-fns';
import { RefreshCw, XCircle } from '../components/Icons';

export const RecycleBinPage = () => {
    const { recycledItems, loading, restoreItem, permanentlyDeleteItem, clearRecycleBin } = useData();
    const [confirmDelete, setConfirmDelete] = useState<RecycledItem | null>(null);
    const [confirmClear, setConfirmClear] = useState(false);
    const toast = useToast();

    const handleRestore = async (item: RecycledItem) => {
        try {
            await restoreItem(item);
            toast('Item restored successfully!', 'success');
        } catch (e: any) {
            toast(e.message, 'error');
        }
    };

    const handlePermanentDelete = async () => {
        if (!confirmDelete) return;
        try {
            await permanentlyDeleteItem(confirmDelete);
            toast('Item permanently deleted!', 'success');
        } catch (e: any) {
            toast(e.message, 'error');
        } finally {
            setConfirmDelete(null);
        }
    };
    
    const handleClearAll = async () => {
        try {
            await clearRecycleBin();
            toast('Recycle bin cleared!', 'success');
        } catch (e: any) {
            toast(e.message, 'error');
        } finally {
            setConfirmClear(false);
        }
    };
    
    const renderItemData = (item: RecycledItem) => {
        if (item.type === 'supplier') {
            const data = item.data as Supplier;
            return <p>Supplier: <span className="font-semibold">{data.name}</span></p>;
        }
        if (item.type === 'transaction') {
            const data = item.data as Transaction;
            return <p>Transaction: <span className="font-semibold">₹{data.amount.toLocaleString()}</span> - {data.description}</p>;
        }
        return null;
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Recycle Bin</h1>
                {recycledItems.length > 0 && <Button variant="danger" onClick={() => setConfirmClear(true)}>Clear All</Button>}
            </div>

            <Card>
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {loading.recycled && (
                        <div className="p-4 space-y-4">
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                        </div>
                    )}
                    {!loading.recycled && recycledItems.length === 0 && (
                        <p className="p-10 text-center text-gray-500 dark:text-gray-400">Recycle bin is empty.</p>
                    )}
                    {recycledItems.map(item => (
                        <div key={item.id} className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="dark:text-gray-300">
                                {renderItemData(item)}
                                <p className="text-sm text-gray-500">Deleted on: {format(item.deletedAt.toDate(), 'PPp')}</p>
                            </div>
                            <div className="flex space-x-2 flex-shrink-0">
                                <Button variant="secondary" onClick={() => handleRestore(item)}><RefreshCw size={16} className="mr-2"/> Restore</Button>
                                <Button variant="danger" onClick={() => setConfirmDelete(item)}><XCircle size={16} className="mr-2"/> Delete</Button>
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm Permanent Delete">
                <div>
                    <p className="dark:text-gray-300">This action is irreversible. Are you sure you want to permanently delete this item?</p>
                    <div className="flex justify-end space-x-2 pt-4 mt-4">
                        <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                        <Button variant="danger" onClick={handlePermanentDelete}>Delete Permanently</Button>
                    </div>
                </div>
            </Modal>
            
            <Modal isOpen={confirmClear} onClose={() => setConfirmClear(false)} title="Confirm Clear All">
                <div>
                    <p className="dark:text-gray-300">Are you sure you want to permanently delete ALL items in the recycle bin? This action cannot be undone.</p>
                    <div className="flex justify-end space-x-2 pt-4 mt-4">
                        <Button variant="secondary" onClick={() => setConfirmClear(false)}>Cancel</Button>
                        <Button variant="danger" onClick={handleClearAll}>Clear All</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};