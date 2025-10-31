import React, { useState, useEffect, useMemo } from 'react';
import { useData } from '../hooks/useData';
import { useAuth } from '../contexts/AuthContext';
import { Button, Card, Modal, Skeleton } from '../components/ui';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { format } from 'date-fns';
import { generatePDF, generateExcel } from '../utils/export';

export const DashboardPage = () => {
    const { suppliers, transactions, loading, fetchTransactions } = useData();
    const { user } = useAuth();
    const [exportModalOpen, setExportModalOpen] = useState(false);
    const [pdfOptions, setPdfOptions] = useState({ timestamp: 'datetime' });

    useEffect(() => {
        suppliers.forEach(s => fetchTransactions(s.id));
    }, [suppliers, fetchTransactions]);

    const allTransactions = useMemo(() => {
        return Object.values(transactions).flat();
    }, [transactions]);

    const analytics = useMemo(() => {
        const totalCredit = allTransactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
        const totalDebit = allTransactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
        const netBalance = totalCredit - totalDebit;

        const supplierBalances = suppliers.map(s => {
            const supplierTransactions = transactions[s.id] || [];
            const credit = supplierTransactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
            const debit = supplierTransactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
            return { name: s.name, balance: credit - debit };
        }).sort((a, b) => b.balance - a.balance);

        const top5Suppliers = supplierBalances.slice(0, 5);

        const monthlyTrends = allTransactions.reduce((acc, t) => {
            const month = format(t.date.toDate(), 'yyyy-MM');
            if (!acc[month]) acc[month] = { credit: 0, debit: 0 };
            acc[month][t.type] += t.amount;
            return acc;
        }, {} as { [key: string]: { credit: number, debit: number } });
        
        const trendData = Object.keys(monthlyTrends).sort().map(month => ({
            month: format(new Date(`${month}-02`), 'MMM yy'), // Use day 02 to avoid timezone issues
            credit: monthlyTrends[month].credit,
            debit: monthlyTrends[month].debit
        }));

        const transactionCounts = {
            credit: allTransactions.filter(t => t.type === 'credit').length,
            debit: allTransactions.filter(t => t.type === 'debit').length
        };

        return { totalCredit, totalDebit, netBalance, top5Suppliers, trendData, transactionCounts };
    }, [suppliers, transactions, allTransactions]);
    
    const handleExportPDF = () => {
        generatePDF(suppliers, transactions, analytics, pdfOptions, user?.displayName || 'User');
        setExportModalOpen(false);
    };

    const handleExportExcel = () => {
        generateExcel(suppliers, transactions, analytics);
        setExportModalOpen(false);
    };

    if (loading.suppliers || (suppliers.length > 0 && loading.transactions)) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Dashboard</h1>
                <Button onClick={() => setExportModalOpen(true)}>Export Data</Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                <Card className="p-4">
                    <h3 className="font-semibold text-gray-500 dark:text-gray-400">Total Credit</h3>
                    <p className="text-3xl font-bold text-red-500">₹{analytics.totalCredit.toLocaleString()}</p>
                </Card>
                <Card className="p-4">
                    <h3 className="font-semibold text-gray-500 dark:text-gray-400">Total Debit</h3>
                    <p className="text-3xl font-bold text-green-500">₹{analytics.totalDebit.toLocaleString()}</p>
                </Card>
                <Card className="p-4">
                    <h3 className="font-semibold text-gray-500 dark:text-gray-400">Net Balance</h3>
                    <p className={`text-3xl font-bold ${analytics.netBalance >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                        ₹{Math.abs(analytics.netBalance).toLocaleString()}
                        <span className="text-sm ml-1">{analytics.netBalance >= 0 ? '(Owed)' : '(Paid)'}</span>
                    </p>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <Card className="p-4 h-96">
                    <h3 className="font-semibold mb-4 text-gray-800 dark:text-white">Top 5 Suppliers by Balance</h3>
                    <ResponsiveContainer>
                        <BarChart data={analytics.top5Suppliers} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)"/>
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip formatter={(value: number) => `₹${value.toLocaleString()}`} />
                            <Bar dataKey="balance" fill="#ef4444" name="Balance Owed" />
                        </BarChart>
                    </ResponsiveContainer>
                </Card>
                <Card className="p-4 h-96">
                    <h3 className="font-semibold mb-4 text-gray-800 dark:text-white">Transaction Counts</h3>
                    <ResponsiveContainer>
                        <PieChart>
                            <Pie data={[{ name: 'Credit', value: analytics.transactionCounts.credit }, { name: 'Debit', value: analytics.transactionCounts.debit }]} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                <Cell fill="#ef4444" />
                                <Cell fill="#22c55e" />
                            </Pie>
                            <Tooltip formatter={(value: number) => value.toLocaleString()} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </Card>
            </div>
            
            <Card className="p-4 h-96">
                <h3 className="font-semibold mb-4 text-gray-800 dark:text-white">Monthly Transaction Trends</h3>
                <ResponsiveContainer>
                    <LineChart data={analytics.trendData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)"/>
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip formatter={(value: number) => `₹${value.toLocaleString()}`} />
                        <Legend />
                        <Line type="monotone" dataKey="credit" stroke="#ef4444" name="Credit" />
                        <Line type="monotone" dataKey="debit" stroke="#22c55e" name="Debit" />
                    </LineChart>
                </ResponsiveContainer>
            </Card>

            <Modal isOpen={exportModalOpen} onClose={() => setExportModalOpen(false)} title="Export Data">
                <div className="space-y-4">
                    <div>
                        <h4 className="font-medium mb-2 dark:text-white">PDF Export Options</h4>
                        <select
                            value={pdfOptions.timestamp}
                            onChange={(e) => setPdfOptions({ timestamp: e.target.value })}
                            className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                            <option value="datetime">Date & Time</option>
                            <option value="date">Date Only</option>
                            <option value="time">Time Only</option>
                            <option value="none">No Timestamp</option>
                        </select>
                    </div>
                    <div className="flex space-x-4">
                        <Button onClick={handleExportPDF} className="w-full">Export PDF</Button>
                        <Button onClick={handleExportExcel} variant="secondary" className="w-full">Export Excel</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
