
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Supplier, Transaction } from '../types';
import { format } from 'date-fns';

interface AnalyticsData {
    totalCredit: number;
    totalDebit: number;
    netBalance: number;
}

const formatTimestamp = (date: Date, option: string): string => {
    switch (option) {
        case 'datetime':
            return format(date, 'PPpp');
        case 'date':
            return format(date, 'PP');
        case 'time':
            return format(date, 'pp');
        case 'none':
            return '';
        default:
            return format(date, 'PPpp');
    }
}

export const generatePDF = (
    suppliers: Supplier[], 
    transactions: { [key: string]: Transaction[] }, 
    analytics: AnalyticsData, 
    options: { timestamp: string },
    userName: string
) => {
    const doc = new jsPDF();

    doc.setFontSize(22);
    doc.text("Supplier Ledger Report", 14, 20);
    doc.setFontSize(12);
    doc.text(`Generated for: ${userName}`, 14, 28);
    doc.text(`Date: ${format(new Date(), 'PP')}`, 14, 34);
    
    doc.setFontSize(16);
    doc.text("Summary", 14, 50);
    autoTable(doc, {
        startY: 55,
        head: [['Metric', 'Amount']],
        body: [
            ['Total Credit (Owed)', `₹${analytics.totalCredit.toLocaleString()}`],
            ['Total Debit (Paid)', `₹${analytics.totalDebit.toLocaleString()}`],
            ['Net Balance', `₹${Math.abs(analytics.netBalance).toLocaleString()} ${analytics.netBalance >= 0 ? '(Owed)' : '(Paid)'}`],
        ],
        theme: 'striped',
    });

    let finalY = (doc as any).lastAutoTable.finalY + 15;

    suppliers.forEach(supplier => {
        doc.setFontSize(14);
        doc.text(`Supplier: ${supplier.name}`, 14, finalY);
        finalY += 7;

        const supplierTransactions = transactions[supplier.id] || [];
        const credit = supplierTransactions.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
        const debit = supplierTransactions.filter(t => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
        const balance = credit - debit;

        doc.setFontSize(11);
        doc.text(`Balance: ₹${Math.abs(balance).toLocaleString()} ${balance >= 0 ? '(Owed)' : '(Paid)'}`, 14, finalY);
        finalY += 10;
        
        if (supplierTransactions.length > 0) {
            autoTable(doc, {
                startY: finalY,
                head: [['Date', 'Description', 'Credit', 'Debit']],
                body: supplierTransactions.map(t => {
                    const timestamp = options.timestamp !== 'none' ? formatTimestamp(t.date.toDate(), options.timestamp) : '';
                    return [
                        timestamp,
                        t.description,
                        t.type === 'credit' ? `₹${t.amount.toLocaleString()}` : '',
                        t.type === 'debit' ? `₹${t.amount.toLocaleString()}` : '',
                    ]
                }),
                theme: 'grid',
            });
            finalY = (doc as any).lastAutoTable.finalY + 15;
        } else {
            doc.setFontSize(10);
            doc.text("No transactions for this supplier.", 14, finalY);
            finalY += 10;
        }
    });

    doc.save(`supplier_report_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};

export const generateExcel = (
    suppliers: Supplier[],
    transactions: { [key: string]: Transaction[] },
    analytics: AnalyticsData
) => {
    const wb = XLSX.utils.book_new();

    // Summary Sheet
    const summaryData = [
        ['Metric', 'Amount'],
        ['Total Credit (Owed)', analytics.totalCredit],
        ['Total Debit (Paid)', analytics.totalDebit],
        ['Net Balance', analytics.netBalance],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    // Suppliers Sheet
    const suppliersData = suppliers.map(s => ({
        ID: s.id,
        Name: s.name,
        Mobile: s.mobile,
        Address: s.address || '',
        'Created At': format(s.createdAt.toDate(), 'PPpp'),
    }));
    const wsSuppliers = XLSX.utils.json_to_sheet(suppliersData);
    XLSX.utils.book_append_sheet(wb, wsSuppliers, 'Suppliers');

    // Transactions Sheet
    const allTransactions = Object.values(transactions).flat();
    const transactionsData = allTransactions.map(t => ({
        'Transaction ID': t.id,
        'Supplier ID': t.supplierId,
        'Supplier Name': suppliers.find(s => s.id === t.supplierId)?.name || 'N/A',
        Date: format(t.date.toDate(), 'PPpp'),
        Description: t.description,
        Type: t.type,
        Amount: t.amount,
    }));
    const wsTransactions = XLSX.utils.json_to_sheet(transactionsData);
    XLSX.utils.book_append_sheet(wb, wsTransactions, 'All Transactions');
    
    XLSX.writeFile(wb, `supplier_data_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
};