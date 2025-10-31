import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
  deleteDoc,
  orderBy,
  writeBatch,
  getDocs,
  Timestamp,
  setDoc,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Supplier, Transaction, RecycledItem, TransactionType } from '../types';

export const useData = () => {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<{ [key: string]: Transaction[] }>({});
  const [recycledItems, setRecycledItems] = useState<RecycledItem[]>([]);
  const [loading, setLoading] = useState({
    suppliers: true,
    transactions: true,
    recycled: true,
  });

  // Fetch Suppliers
  useEffect(() => {
    if (!user) return;
    setLoading(prev => ({ ...prev, suppliers: true }));
    const q = query(collection(db, `users/${user.uid}/suppliers`), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const suppliersData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
      setSuppliers(suppliersData);
      setLoading(prev => ({ ...prev, suppliers: false }));
    }, (error) => {
        console.error("Error fetching suppliers:", error);
        setLoading(prev => ({...prev, suppliers: false}));
    });
    return () => unsubscribe();
  }, [user]);

  // Fetch Transactions for a specific supplier
  const fetchTransactions = useCallback((supplierId: string) => {
    if (!user) return;
    setLoading(prev => ({ ...prev, transactions: true }));
    const q = query(
      collection(db, `users/${user.uid}/suppliers/${supplierId}/transactions`),
      orderBy('date', 'desc')
    );
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const transactionsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(prev => ({ ...prev, [supplierId]: transactionsData }));
      setLoading(prev => ({ ...prev, transactions: false }));
    }, (error) => {
        console.error(`Error fetching transactions for supplier ${supplierId}:`, error);
        setLoading(prev => ({...prev, transactions: false}));
    });
    return unsubscribe;
  }, [user]);

  // Fetch Recycled Items
  useEffect(() => {
    if (!user) return;
    setLoading(prev => ({ ...prev, recycled: true }));
    const q = query(collection(db, `users/${user.uid}/recycleBin`), orderBy('deletedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const recycledData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RecycledItem));
      setRecycledItems(recycledData);
      setLoading(prev => ({ ...prev, recycled: false }));
    }, (error) => {
        console.error("Error fetching recycled items:", error);
        setLoading(prev => ({...prev, recycled: false}));
    });
    return () => unsubscribe();
  }, [user]);

  const addSupplier = async (data: Omit<Supplier, 'id' | 'createdAt' | 'userId'>, imageFile?: File) => {
    if (!user) throw new Error("User not authenticated");
    let imageUrl = '';
    if (imageFile) {
      const storageRef = ref(storage, `users/${user.uid}/supplier_images/${Date.now()}_${imageFile.name}`);
      const snapshot = await uploadBytes(storageRef, imageFile);
      imageUrl = await getDownloadURL(snapshot.ref);
    }
    await addDoc(collection(db, `users/${user.uid}/suppliers`), {
      ...data,
      imageUrl,
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
  };

  const updateSupplier = async (supplierId: string, data: Partial<Supplier>, imageFile?: File) => {
    if (!user) throw new Error("User not authenticated");
    const supplierRef = doc(db, `users/${user.uid}/suppliers`, supplierId);
    let updateData: { [key: string]: any } = { ...data };
    if (imageFile) {
        const storageRef = ref(storage, `users/${user.uid}/supplier_images/${Date.now()}_${imageFile.name}`);
        const snapshot = await uploadBytes(storageRef, imageFile);
        updateData.imageUrl = await getDownloadURL(snapshot.ref);
    }
    await updateDoc(supplierRef, updateData);
  };

  const deleteSupplier = async (supplier: Supplier) => {
    if (!user) throw new Error("User not authenticated");
    
    // Also move all related transactions to recycle bin
    const transQuery = query(collection(db, `users/${user.uid}/suppliers/${supplier.id}/transactions`));
    const transSnapshot = await getDocs(transQuery);
    
    const batch = writeBatch(db);

    // Add supplier to recycle bin
    const recycleSupplierRef = doc(collection(db, `users/${user.uid}/recycleBin`));
    batch.set(recycleSupplierRef, {
        type: 'supplier',
        data: supplier,
        deletedAt: serverTimestamp(),
        userId: user.uid,
    });
    
    // Add transactions to recycle bin
    transSnapshot.forEach(d => {
        const transaction = {id: d.id, ...d.data()} as Transaction;
        const recycleTransRef = doc(collection(db, `users/${user.uid}/recycleBin`));
        batch.set(recycleTransRef, {
            type: 'transaction',
            data: transaction,
            deletedAt: serverTimestamp(),
            userId: user.uid
        });
        batch.delete(d.ref); // Delete original transaction
    });
    
    // Delete original supplier
    batch.delete(doc(db, `users/${user.uid}/suppliers`, supplier.id));

    await batch.commit();
  };
  
  const addTransaction = async (supplierId: string, data: { amount: number; type: TransactionType; description: string }) => {
    if (!user) throw new Error("User not authenticated");
    await addDoc(collection(db, `users/${user.uid}/suppliers/${supplierId}/transactions`), {
      ...data,
      supplierId,
      userId: user.uid,
      date: serverTimestamp(),
    });
  };

  const updateTransaction = async (supplierId: string, transactionId: string, data: Partial<Transaction>) => {
    if (!user) throw new Error("User not authenticated");
    await updateDoc(doc(db, `users/${user.uid}/suppliers/${supplierId}/transactions`, transactionId), data);
  };
  
  const deleteTransaction = async (transaction: Transaction) => {
    if (!user) throw new Error("User not authenticated");
    await addDoc(collection(db, `users/${user.uid}/recycleBin`), {
      type: 'transaction',
      data: transaction,
      deletedAt: serverTimestamp(),
      userId: user.uid,
    });
    await deleteDoc(doc(db, `users/${user.uid}/suppliers/${transaction.supplierId}/transactions`, transaction.id));
  };
  
  const restoreItem = async (item: RecycledItem) => {
    if (!user) throw new Error("User not authenticated");
    const { type, data } = item;
    
    // Firestore Timestamps in recycled item data are fine, `setDoc` can handle them.
    // The key is to preserve the original ID.
    if (type === 'supplier') {
        const supplierData = data as Supplier;
        const supplierRef = doc(db, `users/${user.uid}/suppliers`, supplierData.id);
        await setDoc(supplierRef, supplierData);
    } else if (type === 'transaction') {
        const transactionData = data as Transaction;
        const transactionRef = doc(db, `users/${user.uid}/suppliers/${transactionData.supplierId}/transactions`, transactionData.id);
        await setDoc(transactionRef, transactionData);
    }

    await deleteDoc(doc(db, `users/${user.uid}/recycleBin`, item.id));
  };
  
  const permanentlyDeleteItem = async (item: RecycledItem) => {
    if (!user) throw new Error("User not authenticated");
    
    if (item.type === 'supplier' && (item.data as Supplier).imageUrl) {
        try {
            // It's safer to create a ref from the URL if it's a full URL
            const imageRef = ref(storage, (item.data as Supplier).imageUrl);
            await deleteObject(imageRef);
        } catch(error: any) {
            // Ignore object not found errors, as it might have been deleted already or the URL is invalid.
            if (error.code !== 'storage/object-not-found') {
                console.error("Error deleting image from storage:", error);
            }
        }
    }
    
    await deleteDoc(doc(db, `users/${user.uid}/recycleBin`, item.id));
  };

  const clearRecycleBin = async () => {
    if (!user) throw new Error("User not authenticated");
    const q = query(collection(db, `users/${user.uid}/recycleBin`));
    const snapshot = await getDocs(q);
    
    // Use Promise.all for parallel async operations inside the loop
    await Promise.all(snapshot.docs.map(async (d) => {
        const item = {id: d.id, ...d.data()} as RecycledItem;
        if (item.type === 'supplier' && (item.data as Supplier).imageUrl) {
            try {
                const imageRef = ref(storage, (item.data as Supplier).imageUrl);
                await deleteObject(imageRef);
            } catch(e: any) { 
                if (e.code !== 'storage/object-not-found') {
                    console.error("Could not delete image for cleared item:", e); 
                }
            }
        }
    }));

    // Batch delete documents from Firestore
    const batch = writeBatch(db);
    snapshot.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
  };

  return {
    suppliers,
    transactions,
    recycledItems,
    loading,
    fetchTransactions,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    restoreItem,
    permanentlyDeleteItem,
    clearRecycleBin,
  };
};
