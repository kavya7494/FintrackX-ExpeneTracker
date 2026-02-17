import { useState } from 'react';
import { motion } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { formatDate } from '../utils/helpers';
import { HiOutlineDocumentArrowDown, HiOutlineEnvelope } from 'react-icons/hi2';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const ReportsPage = () => {
  const [downloading, setDownloading] = useState(false);
  const [emailing, setEmailing] = useState(false);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await api.get(`/analytics/report/download?year=${year}&month=${month}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `FinTrack-Report-${formatDate(new Date())}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded');
    } catch {
      toast.error('Failed to download report');
    } finally {
      setDownloading(false);
    }
  };

  const handleEmail = async () => {
    setEmailing(true);
    try {
      await api.post(`/analytics/report/email?year=${year}&month=${month}`);
      toast.success('Summary sent to your email');
    } catch {
      toast.error('Failed to send email');
    } finally {
      setEmailing(false);
    }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Reports</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Generate and export financial reports</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PDF Report */}
        <motion.div variants={item} className="glass-card p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center mx-auto mb-6">
            <HiOutlineDocumentArrowDown className="w-8 h-8 text-primary-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">PDF Financial Report</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
            Download a comprehensive PDF report with income/expense summary, category breakdown, wallet overview and AI insights.
          </p>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Period</label>
            <div className="flex gap-2 justify-center">
              <select value={month} onChange={e => setMonth(Number(e.target.value))} className="input-field max-w-[160px]">
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{new Date(2024, i).toLocaleString('default', { month: 'long' })}</option>
                ))}
              </select>
              <select value={year} onChange={e => setYear(Number(e.target.value))} className="input-field max-w-[100px]">
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <button onClick={handleDownload} disabled={downloading}
            className="btn-primary inline-flex items-center gap-2">
            {downloading ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</>
            ) : (
              <><HiOutlineDocumentArrowDown className="w-5 h-5" /> Download PDF</>
            )}
          </button>
        </motion.div>

        {/* Email Summary */}
        <motion.div variants={item} className="glass-card p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 flex items-center justify-center mx-auto mb-6">
            <HiOutlineEnvelope className="w-8 h-8 text-cyan-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Email Monthly Summary</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
            Receive a beautifully formatted email summary of your current month's financial activity directly in your inbox.
          </p>
          <button onClick={handleEmail} disabled={emailing}
            className="btn-primary inline-flex items-center gap-2 !bg-cyan-500 hover:!bg-cyan-600">
            {emailing ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending...</>
            ) : (
              <><HiOutlineEnvelope className="w-5 h-5" /> Send to Email</>
            )}
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default ReportsPage;
