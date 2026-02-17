import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toggleTheme } from '../features/theme/themeSlice';
import { logout } from '../features/auth/authSlice';
import { HiOutlineBars3, HiOutlineSun, HiOutlineMoon, HiOutlineBell, HiOutlineArrowRightOnRectangle, HiOutlineXMark } from 'react-icons/hi2';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';

const Topbar = ({ sidebarOpen, onToggleSidebar, onMobileMenuToggle }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { mode } = useSelector((state) => state.theme);
  const { user } = useSelector((state) => state.auth);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications || []);
      setUnreadCount(data.data.unreadCount || 0);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleNotifs = () => {
    if (!showNotifs) fetchNotifications();
    setShowNotifs(!showNotifs);
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };
    if (showNotifs) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showNotifs]);

  // Auto-fetch unread count on mount
  useEffect(() => {
    const fetchCount = async () => {
      try {
        const { data } = await api.get('/notifications');
        setUnreadCount(data.data.unreadCount || 0);
      } catch {}
    };
    fetchCount();
    const interval = setInterval(fetchCount, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    dispatch(logout()).then(() => navigate('/login'));
  };

  return (
    <header className="sticky top-0 z-20 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-b border-surface-200 dark:border-white/10">
      <div className="flex items-center justify-between px-4 md:px-6 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onMobileMenuToggle}
            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 transition-colors lg:hidden"
          >
            <HiOutlineBars3 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <button
            onClick={onToggleSidebar}
            className="hidden lg:flex p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
          >
            <HiOutlineBars3 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0] || 'User'}</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => dispatch(toggleTheme())}
            className="p-2.5 rounded-xl bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 transition-all duration-300"
          >
            {mode === 'dark' ? (
              <HiOutlineSun className="w-5 h-5 text-gold-500" />
            ) : (
              <HiOutlineMoon className="w-5 h-5 text-gray-600" />
            )}
          </motion.button>

          <div className="relative" ref={panelRef}>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={toggleNotifs}
              className="p-2.5 rounded-xl bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 transition-all relative"
            >
              <HiOutlineBell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </motion.button>

            <AnimatePresence>
              {showNotifs && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 top-12 w-80 sm:w-96 max-h-[420px] bg-white dark:bg-surface-800 border border-surface-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-white/10">
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Notifications</h3>
                    <button onClick={() => setShowNotifs(false)} className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10">
                      <HiOutlineXMark className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>

                  <div className="overflow-y-auto max-h-[360px] divide-y divide-surface-100 dark:divide-white/5">
                    {loading ? (
                      <div className="p-6 text-center text-gray-400 text-sm">Loading...</div>
                    ) : notifications.length > 0 ? (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors ${
                            n.severity === 'error' ? 'bg-red-50/50 dark:bg-red-500/5' :
                            n.severity === 'warning' ? 'bg-yellow-50/50 dark:bg-yellow-500/5' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-lg mt-0.5 flex-shrink-0">{n.icon}</span>
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-medium truncate ${
                                n.severity === 'error' ? 'text-red-600 dark:text-red-400' :
                                n.severity === 'warning' ? 'text-yellow-600 dark:text-yellow-400' :
                                'text-gray-900 dark:text-white'
                              }`}>{n.title}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{n.message}</p>
                              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                                {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center">
                        <span className="text-3xl">🔔</span>
                        <p className="text-gray-400 text-sm mt-2">No notifications yet</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={handleLogout}
            className="p-2.5 rounded-xl bg-surface-100 dark:bg-surface-800 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 transition-all"
            title="Logout"
          >
            <HiOutlineArrowRightOnRectangle className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
