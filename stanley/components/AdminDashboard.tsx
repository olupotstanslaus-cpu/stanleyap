
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Order, Agent, OrderStatus, MenuItem, PaymentStatus, Role, ActivityLog, User, Permission } from '../types';
import { formatWhatsAppLink, fileToBase64 } from '../utils/helpers';
import Button from './common/Button';
import Spinner from './common/Spinner';
import Modal from './common/Modal';
import Card from './common/Card';
import MapView from './MapView';
import ClockIcon from './icons/ClockIcon';
import CheckCircleIcon from './icons/CheckCircleIcon';
import ChefHatIcon from './icons/ChefHatIcon';
import TruckIcon from './icons/TruckIcon';
import Calendar from './common/Calendar';
import BarChart from './common/BarChart';
import UsersIcon from './icons/UsersIcon';
import { getComplexAnalysis } from '../services/geminiService';
import ReportsIcon from './icons/ReportsIcon';
import HistoryIcon from './icons/HistoryIcon';
import WhatsAppIcon from './icons/WhatsAppIcon';

// --- Icon Components for Sidebar ---
const DashboardIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>
);
const OrdersIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
);
const PipelineIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
);
const AgentsIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
);
const SettingsIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924-1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0 3.35a1.724 1.724 0 001.066 2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
);
const LogsIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
);
const ShieldIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 20.944a11.955 11.955 0 019-4.944 11.955 11.955 0 019 4.944 12.02 12.02 0 00-3.382-1.944z" />
    </svg>
);
const DeploymentIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.793V5.414a1 1 0 00-1-1H4.586a1 1 0 00-1 1v13.172a1 1 0 001 1h9.207" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h4m-4 4h4m-4-8h4" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.5 22a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM19 17.5l-1.5 1.5-1.5-1.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.5 13V16" />
  </svg>
);


interface AdminDashboardProps {
  orders: Order[];
  agents: Agent[];
  users: User[];
  menuItems: MenuItem[];
  activityLogs: ActivityLog[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus, agentId?: string) => void;
  onBulkUpdateOrderStatus: (orderIds: string[], newStatus: OrderStatus) => void;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenuItem: (item: MenuItem) => void;
  onDeleteMenuItem: (itemId: string) => void;
  onUpdateAgentDetails: (agentId: string, details: { name: string; commissionRate: number }) => void;
  onAddAgent: (name: string, commissionRate: number) => void;
  onDeleteAgent: (agentId: string) => void;
  onToggleAgentManualAvailability: (agentId: string) => void;
  isCallSupportEnabled: boolean;
  onToggleCallSupport: () => void;
  whatsAppNumber: string;
  onUpdateWhatsAppNumber: (newNumber: string) => void;
  onUpdateLogo: (base64: string) => void;
  onUpdateBackground: (base64: string) => void;
  onUpdateUser: (userId: string, updates: { role?: Role; permissions?: Permission[] }) => void;
  isEncryptionEnabled: boolean;
  encryptionKey: string;
  dataRetentionDays: number;
  onToggleEncryption: () => void;
  onGenerateNewKey: () => void;
  onUpdateDataRetention: (days: number) => void;
  assignmentLogic: 'round-robin' | 'closest';
  onUpdateAssignmentLogic: (logic: 'round-robin' | 'closest') => void;
  isWhatsAppApprovalEnabled: boolean;
  onToggleWhatsAppApproval: () => void;
  approvalToken: string;
  onRegenerateApprovalToken: () => void;
  isOfflineModeEnabled: boolean;
  onToggleOfflineMode: () => void;
  canInstallPwa: boolean;
  onShowInstallPrompt: () => void;
  googleMapsApiKey: string;
  onUpdateGoogleMapsApiKey: (key: string) => void;
  useHighAccuracyGps: boolean;
  onToggleHighAccuracyGps: () => void;
  onResetApplication: () => void;
}

type AdminView = 'dashboard' | 'orders' | 'pipeline' | 'agents' | 'settings' | 'logs' | 'security' | 'reports' | 'orderHistory' | 'deployment';

const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  const { 
    orders, agents, users, menuItems, activityLogs,
    onUpdateOrderStatus, onBulkUpdateOrderStatus, onAddMenuItem, onUpdateMenuItem, onDeleteMenuItem, onUpdateAgentDetails, onAddAgent, onDeleteAgent,
    onToggleAgentManualAvailability, onToggleCallSupport, onUpdateWhatsAppNumber, onUpdateLogo, onUpdateBackground, onUpdateUser,
    onToggleEncryption, onGenerateNewKey, onUpdateDataRetention, onUpdateAssignmentLogic, onToggleWhatsAppApproval, onRegenerateApprovalToken,
    onToggleOfflineMode, onShowInstallPrompt, onUpdateGoogleMapsApiKey, onToggleHighAccuracyGps, onResetApplication,
    ...settingsProps
  } = props;
  
  const [view, setView] = useState<AdminView>('dashboard');
  const [orderToUpdate, setOrderToUpdate] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState<OrderStatus | undefined>();
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<{orderId: string, newStatus: OrderStatus, agentId?: string} | null>(null);
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [menuItemForm, setMenuItemForm] = useState({ name: '', price: '', category: '', imageUrl: '' });
  const [newAgentForm, setNewAgentForm] = useState({ name: '', commissionRate: '0.05' });
  const [recentlyUpdatedOrderIds, setRecentlyUpdatedOrderIds] = useState<Set<string>>(new Set());
  const prevOrdersRef = useRef<Order[]>(orders);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [isBulkConfirmModalOpen, setIsBulkConfirmModalOpen] = useState(false);
  const [pendingBulkUpdate, setPendingBulkUpdate] = useState<{orderIds: string[], newStatus: OrderStatus} | null>(null);
  const [analyticsDate, setAnalyticsDate] = useState(new Date());
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [agentEditForm, setAgentEditForm] = useState({ name: '', commissionRate: '' });
  const [clusterEnabled, setClusterEnabled] = useState(true);
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('');
  const lastAssignedAgentIndexRef = useRef<number>(0);
  const [assignmentMessage, setAssignmentMessage] = useState('');
  const [isResetConfirmModalOpen, setIsResetConfirmModalOpen] = useState(false);

  // --- Unified Settings State ---
  const [localSettings, setLocalSettings] = useState(settingsProps);
  const [isDirty, setIsDirty] = useState(false);

  // Sync local state with props when they change (e.g., after save)
  useEffect(() => {
    setLocalSettings(settingsProps);
    setIsDirty(false);
  }, [JSON.stringify(settingsProps)]); // Using stringify for deep comparison

  const handleSettingsChange = (key: keyof typeof settingsProps, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };
  
  const handleDiscardChanges = () => {
    setLocalSettings(settingsProps);
    setIsDirty(false);
  };

  const handleSaveChanges = () => {
    if (localSettings.whatsAppNumber !== settingsProps.whatsAppNumber) onUpdateWhatsAppNumber(localSettings.whatsAppNumber);
    if (localSettings.isCallSupportEnabled !== settingsProps.isCallSupportEnabled) onToggleCallSupport();
    if (localSettings.isWhatsAppApprovalEnabled !== settingsProps.isWhatsAppApprovalEnabled) onToggleWhatsAppApproval();
    if (localSettings.assignmentLogic !== settingsProps.assignmentLogic) onUpdateAssignmentLogic(localSettings.assignmentLogic);
    if (localSettings.isEncryptionEnabled !== settingsProps.isEncryptionEnabled) onToggleEncryption();
    if (localSettings.dataRetentionDays !== settingsProps.dataRetentionDays) onUpdateDataRetention(localSettings.dataRetentionDays);
    if (localSettings.isOfflineModeEnabled !== settingsProps.isOfflineModeEnabled) onToggleOfflineMode();
    if (localSettings.googleMapsApiKey !== settingsProps.googleMapsApiKey) onUpdateGoogleMapsApiKey(localSettings.googleMapsApiKey);
    if (localSettings.useHighAccuracyGps !== settingsProps.useHighAccuracyGps) onToggleHighAccuracyGps();
    // After saving, the props will update, triggering the useEffect to sync state and set isDirty to false
  };

  const viewTitles: Record<AdminView, string> = {
    dashboard: 'Dashboard', orders: 'Order Management', pipeline: 'Live Order Pipeline',
    agents: 'Agent Management', settings: 'General Settings', logs: 'Activity Log',
    security: 'Security & Users', reports: 'Performance Reports', orderHistory: 'Order History',
    deployment: 'Deployment & Platform'
  };

  const activeOrderCountsByAgent = useMemo(() => {
    const counts = new Map<string, number>();
    orders.forEach(order => {
        if (order.agentId && ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(order.status)) {
            counts.set(order.agentId, (counts.get(order.agentId) || 0) + 1);
        }
    });
    return counts;
  }, [orders]);

  const handleAutoAssignOrders = () => {
    const ordersToAssign = orders.filter(o => 
        ([OrderStatus.PENDING, OrderStatus.CONFIRMED].includes(o.status) || o.status === OrderStatus.AWAITING_APPROVAL) && !o.agentId
    );
    const availableAgents = agents.filter(a => a.isAvailable && (localSettings.assignmentLogic === 'round-robin' || a.location));

    if (ordersToAssign.length === 0 || availableAgents.length === 0) {
      setAssignmentMessage(ordersToAssign.length === 0 ? "No pending orders to assign." : "No agents are available.");
      setTimeout(() => setAssignmentMessage(''), 3000);
      return;
    }

    let assignedCount = 0;
    if (localSettings.assignmentLogic === 'round-robin') {
        let currentAgentIndex = lastAssignedAgentIndexRef.current;
        ordersToAssign.forEach(order => {
            const agent = availableAgents[currentAgentIndex];
            onUpdateOrderStatus(order.id, OrderStatus.CONFIRMED, agent.id);
            assignedCount++;
            currentAgentIndex = (currentAgentIndex + 1) % availableAgents.length;
        });
        lastAssignedAgentIndexRef.current = currentAgentIndex;
    } else { // 'closest' logic
        const geocodeAddress = (address: string) => ({ lat: (address.length % 90), lng: (address.length % 180) }); // simple mock
        const calculateDistance = (loc1: any, loc2: any) => Math.sqrt(Math.pow(loc1.lat - loc2.lat, 2) + Math.pow(loc1.lng - loc2.lng, 2));
        const newAssignments = new Map<string, number>();
        ordersToAssign.forEach(order => {
            const orderLocation = geocodeAddress(order.deliveryAddress);
            let closestAgent: Agent | null = null;
            let minDistance = Infinity;
            availableAgents.forEach(agent => {
                const totalLoad = (activeOrderCountsByAgent.get(agent.id) || 0) + (newAssignments.get(agent.id) || 0);
                if (totalLoad >= 5) return; 
                const distance = calculateDistance(orderLocation, agent.location!);
                if (distance < minDistance) {
                    minDistance = distance;
                    closestAgent = agent;
                }
            });
            if (closestAgent) {
                onUpdateOrderStatus(order.id, OrderStatus.CONFIRMED, closestAgent.id);
                newAssignments.set(closestAgent.id, (newAssignments.get(closestAgent.id) || 0) + 1);
                assignedCount++;
            }
        });
    }
    setAssignmentMessage(`${assignedCount} order(s) have been assigned.`);
    setTimeout(() => setAssignmentMessage(''), 3000);
  };

  const handleResetApplicationData = () => {
    onResetApplication();
    setIsResetConfirmModalOpen(false);
  };

  useEffect(() => {
    if (editingAgent) setAgentEditForm({ name: editingAgent.name, commissionRate: editingAgent.commissionRate.toString() });
  }, [editingAgent]);

  const handleAgentEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgent) return;
    const rate = parseFloat(agentEditForm.commissionRate);
    if (agentEditForm.name.trim() && !isNaN(rate)) {
      onUpdateAgentDetails(editingAgent.id, { name: agentEditForm.name.trim(), commissionRate: rate });
      setEditingAgent(null);
    }
  };

  useEffect(() => {
    const updatedIds = new Set<string>();
    orders.forEach(currentOrder => {
      const prevOrder = prevOrdersRef.current.find(p => p.id === currentOrder.id);
      if (prevOrder && prevOrder.status !== currentOrder.status) updatedIds.add(currentOrder.id);
    });
    if (updatedIds.size > 0) {
      setRecentlyUpdatedOrderIds(updatedIds);
      const timer = setTimeout(() => setRecentlyUpdatedOrderIds(new Set()), 2000);
      return () => clearTimeout(timer);
    }
    prevOrdersRef.current = orders;
  }, [orders]);

  const dashboardStats = useMemo(() => {
    const deliveredOrders = orders.filter(o => o.status === OrderStatus.DELIVERED);
    const totalRevenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
    const monthlyOrders = deliveredOrders.filter(o => new Date(o.createdAt).getMonth() === new Date().getMonth());
    const monthlyRevenue = monthlyOrders.reduce((sum, o) => sum + o.total, 0);
    return { totalOrders: orders.length, totalRevenue, deliveriesThisMonth: monthlyOrders.length, monthlyRevenue };
  }, [orders]);
  
  const sortedOrders = useMemo(() => [...orders].sort((a, b) => {
    if (a.status === OrderStatus.AWAITING_APPROVAL && b.status !== OrderStatus.AWAITING_APPROVAL) return -1;
    if (b.status === OrderStatus.AWAITING_APPROVAL && a.status !== OrderStatus.AWAITING_APPROVAL) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }), [orders]);
  
  const handleUpdateClick = (order: Order) => {
    setOrderToUpdate(order);
    setNewStatus(order.status);
    setSelectedAgent(order.status === OrderStatus.OUT_FOR_DELIVERY && order.agentId ? order.agentId : '');
  };
  
  const handleStageUpdate = () => {
    if (orderToUpdate && newStatus) {
      const agentId = newStatus === OrderStatus.OUT_FOR_DELIVERY ? selectedAgent : undefined;
      setPendingUpdate({ orderId: orderToUpdate.id, newStatus, agentId });
      setIsConfirmModalOpen(true);
    }
  };

  const handleExecuteUpdate = () => {
    if (pendingUpdate) {
      onUpdateOrderStatus(pendingUpdate.orderId, pendingUpdate.newStatus, pendingUpdate.agentId);
      handleModalClose();
    }
  };

  const handleModalClose = () => {
    setOrderToUpdate(null);
    setNewStatus(undefined);
    setSelectedAgent('');
    setIsConfirmModalOpen(false);
    setPendingUpdate(null);
  };
  
  const handleOpenMenuModal = (item: MenuItem | null = null) => {
    setEditingMenuItem(item);
    setMenuItemForm(item ? { name: item.name, price: item.price.toString(), category: item.category, imageUrl: item.imageUrl || '' } : { name: '', price: '', category: '', imageUrl: '' });
    setIsMenuModalOpen(true);
  };

  const handleMenuFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(menuItemForm.price);
    if (!menuItemForm.name || isNaN(price) || !menuItemForm.category) return;
    const itemData = { name: menuItemForm.name, price, category: menuItemForm.category, imageUrl: menuItemForm.imageUrl };
    if (editingMenuItem) onUpdateMenuItem({ ...editingMenuItem, ...itemData });
    else onAddMenuItem(itemData);
    setIsMenuModalOpen(false);
  };

  const handleDeleteItem = (itemId: string) => { if(window.confirm("Are you sure?")) { onDeleteMenuItem(itemId); } };
  
  const handleAddAgentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = parseFloat(newAgentForm.commissionRate);
    if (newAgentForm.name && !isNaN(rate)) {
      onAddAgent(newAgentForm.name, rate);
      setNewAgentForm({ name: '', commissionRate: '0.05' });
    }
  };

  const handleDeleteAgentClick = (agentId: string) => { if (window.confirm("Are you sure?")) { onDeleteAgent(agentId); } };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      callback(`data:${file.type};base64,${base64}`);
    }
  };
  
  const handleSelectOrder = (orderId: string) => {
    const newSelection = new Set(selectedOrderIds);
    newSelection.has(orderId) ? newSelection.delete(orderId) : newSelection.add(orderId);
    setSelectedOrderIds(newSelection);
  };

  const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const relevantOrders = sortedOrders.filter(o => view === 'orders' ? ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(o.status) : true);
    setSelectedOrderIds(event.target.checked ? new Set(relevantOrders.map((order) => order.id)) : new Set());
  };

  const handleBulkUpdateClick = (newStatus: OrderStatus) => {
    if (selectedOrderIds.size === 0) return;
    setPendingBulkUpdate({ orderIds: Array.from(selectedOrderIds), newStatus });
    setIsBulkConfirmModalOpen(true);
  };
  
  const handleExecuteBulkUpdate = () => {
    if (pendingBulkUpdate) {
      onBulkUpdateOrderStatus(pendingBulkUpdate.orderIds, pendingBulkUpdate.newStatus);
      setIsBulkConfirmModalOpen(false);
      setPendingBulkUpdate(null);
      setSelectedOrderIds(new Set());
    }
  };

  const getPaymentStatusColor = (status: PaymentStatus) => ({
    [PaymentStatus.PAID]: 'bg-green-100 text-green-800',
    [PaymentStatus.PENDING]: 'bg-yellow-100 text-yellow-800',
    [PaymentStatus.FAILED]: 'bg-red-100 text-red-800',
  }[status] || 'bg-gray-100 text-gray-800');

  const getOrderStatusColor = (status: OrderStatus) => ({
    [OrderStatus.DELIVERED]: 'bg-green-100 text-green-800',
    [OrderStatus.OUT_FOR_DELIVERY]: 'bg-blue-100 text-blue-800',
    [OrderStatus.PREPARING]: 'bg-indigo-100 text-indigo-800',
    [OrderStatus.CONFIRMED]: 'bg-cyan-100 text-cyan-800',
    [OrderStatus.PENDING]: 'bg-yellow-100 text-yellow-800',
    [OrderStatus.AWAITING_APPROVAL]: 'bg-orange-100 text-orange-800',
    [OrderStatus.CANCELLED]: 'bg-red-100 text-red-800',
  }[status] || 'bg-gray-100 text-gray-800');
  
  const handleShareApprovalLink = (order: Order) => {
    const approvalUrl = `${window.location.origin}?action=approve&orderId=${order.id}&token=${localSettings.approvalToken}`;
    const message = `Please approve Order #${order.id.slice(-6)} for ${order.customerName} (Total: $${order.total.toFixed(2)}).\n\nApproval Link: ${approvalUrl}`;
    const whatsappLink = formatWhatsAppLink(localSettings.whatsAppNumber, message);
    window.open(whatsappLink, '_blank');
  };

  const handlePrintReceipt = (order: Order) => {
    const receiptWindow = window.open('', '_blank');
    if (!receiptWindow) return;
    const itemsHtml = order.items.map(item => {
        const menuItem = menuItems.find(mi => mi.id === item.menuItemId);
        return `<tr><td style="padding: 5px;">${item.quantity}x ${menuItem?.name || 'Unknown'}</td><td style="text-align: right;">$${(menuItem ? menuItem.price * item.quantity : 0).toFixed(2)}</td></tr>`;
    }).join('');
    receiptWindow.document.write(`
      <html><head><title>Receipt #${order.id.slice(-6)}</title><style>body{font-family:sans-serif;margin:2em}h1{text-align:center}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd}.totals td{border:0;padding-top:1em}</style></head>
      <body><h1>Stanley's Cafeteria</h1><p><strong>Order:</strong> #${order.id.slice(-6)}</p><p><strong>To:</strong> ${order.customerName}</p><p><strong>Address:</strong> ${order.deliveryAddress}</p>
      <table><thead><tr><th>Item</th><th style="text-align: right;">Price</th></tr></thead><tbody>${itemsHtml}</tbody></table>
      <table class="totals">
          <tr><td>Subtotal:</td><td style="text-align: right;">$${(order.total - (order.deliveryFee || 0)).toFixed(2)}</td></tr>
          <tr><td>Delivery Fee:</td><td style="text-align: right;">$${(order.deliveryFee || 0).toFixed(2)}</td></tr>
          <tr><td><strong>Total:</strong></td><td style="text-align: right;"><strong>$${order.total.toFixed(2)}</strong></td></tr>
      </table>
      <script>window.onload=()=>{window.print();window.close();}</script></body></html>`);
    receiptWindow.document.close();
  };

  const sidebarNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon }, { id: 'orders', label: 'Order List', icon: OrdersIcon },
    { id: 'pipeline', label: 'Order Pipeline', icon: PipelineIcon }, { id: 'agents', label: 'Agents', icon: AgentsIcon },
    { id: 'orderHistory', label: 'Order History', icon: HistoryIcon }, { id: 'reports', label: 'Reports', icon: ReportsIcon },
    { id: 'logs', label: 'Activity Logs', icon: LogsIcon }, { id: 'settings', label: 'General Settings', icon: SettingsIcon },
    { id: 'security', label: 'Security & Users', icon: ShieldIcon }, { id: 'deployment', label: 'Deployment', icon: DeploymentIcon },
  ];

  const renderView = () => {
    switch (view) {
      case 'dashboard': return <DashboardView />;
      case 'orders': return <OrderListView />;
      case 'pipeline': return <PipelineView />;
      case 'agents': return <AgentsView />;
      case 'settings': return <SettingsView />;
      case 'logs': return <LogsView />;
      case 'security': return <SecurityView />;
      case 'reports': return <ReportsView />;
      case 'orderHistory': return <OrderHistoryView />;
      case 'deployment': return <DeploymentView />;
      default: return <DashboardView />;
    }
  };

  const DashboardView = () => (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card title="Total Orders" value={dashboardStats.totalOrders.toString()} icon={<OrdersIcon />} />
            <Card title="Total Revenue" value={`$${dashboardStats.totalRevenue.toFixed(2)}`} icon={<CheckCircleIcon />} />
            <Card title="Deliveries This Month" value={dashboardStats.deliveriesThisMonth.toString()} icon={<TruckIcon />} />
            <Card title="Monthly Revenue" value={`$${dashboardStats.monthlyRevenue.toFixed(2)}`} icon={<ClockIcon />} />
        </div>
        <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">Live Agent Map</h2>
            <div className="flex items-center mb-4"><label className="flex items-center"><input type="checkbox" checked={clusterEnabled} onChange={() => setClusterEnabled(!clusterEnabled)} className="mr-2"/> Enable Clustering</label></div>
            <div className="h-96"><MapView agents={agents} enableClustering={clusterEnabled} /></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-4 rounded-lg shadow-md">
                <h2 className="text-xl font-bold mb-2">Recent Activity</h2>
                <ul className="space-y-2 max-h-64 overflow-y-auto">{activityLogs.slice(0, 10).map(log => <li key={log.id} className="text-sm text-gray-600 border-b pb-1"><strong>{log.type}:</strong> {log.text} <span className="text-xs text-gray-400 float-right">{new Date(log.timestamp).toLocaleTimeString()}</span></li>)}</ul>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-md">
                <h2 className="text-xl font-bold mb-2">Awaiting Approval</h2>
                <ul className="space-y-2 max-h-64 overflow-y-auto">{orders.filter(o => o.status === OrderStatus.AWAITING_APPROVAL).map(o => <li key={o.id} className="flex justify-between items-center text-sm p-1 hover:bg-gray-50 rounded"><span>#{o.id.slice(-6)} - {o.customerName}</span><Button size="sm" onClick={() => handleUpdateClick(o)}>View</Button></li>)}</ul>
            </div>
        </div>
    </div>
  );

  const OrderListView = () => {
    const activeOrders = sortedOrders.filter(o => ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(o.status));
    return (
        <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                <div className="flex items-center space-x-2">
                    <Button onClick={() => handleBulkUpdateClick(OrderStatus.CONFIRMED)} disabled={selectedOrderIds.size === 0}>Confirm Selected</Button>
                    <Button variant="danger" onClick={() => handleBulkUpdateClick(OrderStatus.CANCELLED)} disabled={selectedOrderIds.size === 0}>Cancel Selected</Button>
                    <Button variant="secondary" onClick={handleAutoAssignOrders}>Auto-Assign Orders</Button>
                    {assignmentMessage && <span className="text-sm text-green-600">{assignmentMessage}</span>}
                </div>
                <Button onClick={() => setView('orderHistory')}>View Full History</Button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="p-4"><input type="checkbox" onChange={handleSelectAllClick} checked={selectedOrderIds.size > 0 && selectedOrderIds.size === activeOrders.length} /></th>
                            <th scope="col" className="px-6 py-3">Order ID</th><th scope="col" className="px-6 py-3">Customer</th>
                            <th scope="col" className="px-6 py-3">Total</th><th scope="col" className="px-6 py-3">Status</th>
                            <th scope="col" className="px-6 py-3">Agent</th><th scope="col" className="px-6 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {activeOrders.map(order => (
                            <tr key={order.id} className={`bg-white border-b hover:bg-gray-50 ${recentlyUpdatedOrderIds.has(order.id) ? 'bg-blue-50' : ''}`}>
                                <td className="w-4 p-4"><input type="checkbox" checked={selectedOrderIds.has(order.id)} onChange={() => handleSelectOrder(order.id)} /></td>
                                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">#{order.id.slice(-6)}</th>
                                <td className="px-6 py-4">{order.customerName}</td><td className="px-6 py-4">${order.total.toFixed(2)}</td>
                                <td className="px-6 py-4"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getOrderStatusColor(order.status)}`}>{order.status}</span></td>
                                <td className="px-6 py-4">{agents.find(a => a.id === order.agentId)?.name || 'N/A'}</td>
                                <td className="px-6 py-4 flex items-center space-x-2">
                                    <Button size="sm" onClick={() => handleUpdateClick(order)}>Update</Button>
                                    <Button size="sm" variant="secondary" onClick={() => handlePrintReceipt(order)}>Print</Button>
                                    {order.status === OrderStatus.AWAITING_APPROVAL && localSettings.isWhatsAppApprovalEnabled && <Button size="sm" variant="secondary" onClick={() => handleShareApprovalLink(order)}><WhatsAppIcon className="w-4 h-4" /></Button>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
  };

  const PipelineView = () => {
      const pipelineStatuses: OrderStatus[] = [OrderStatus.AWAITING_APPROVAL, OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.OUT_FOR_DELIVERY];
      const ordersByStatus = pipelineStatuses.reduce((acc, status) => {
          acc[status] = orders.filter(o => o.status === status);
          return acc;
      }, {} as Record<OrderStatus, Order[]>);

      const statusIcons: Record<OrderStatus, React.ReactElement> = {
          [OrderStatus.AWAITING_APPROVAL]: <ClockIcon className="w-5 h-5 text-orange-500" />,
          [OrderStatus.CONFIRMED]: <CheckCircleIcon className="w-5 h-5 text-cyan-500" />,
          [OrderStatus.PREPARING]: <ChefHatIcon className="w-5 h-5 text-indigo-500" />,
          [OrderStatus.OUT_FOR_DELIVERY]: <TruckIcon className="w-5 h-5 text-blue-500" />,
          [OrderStatus.PENDING]: <></>, [OrderStatus.DELIVERED]: <></>, [OrderStatus.CANCELLED]: <></>,
      };

      return (
          <div className="flex gap-4 overflow-x-auto pb-4">
              {pipelineStatuses.map(status => (
                  <div key={status} className="w-72 bg-gray-100 rounded-lg shadow-inner flex-shrink-0">
                      <div className="p-3 font-bold text-gray-700 bg-white rounded-t-lg flex items-center justify-between shadow">
                          <div className="flex items-center space-x-2">{statusIcons[status]}<span>{status}</span></div>
                          <span className="text-sm bg-gray-200 text-gray-600 rounded-full px-2">{ordersByStatus[status].length}</span>
                      </div>
                      <div className="p-2 space-y-2 h-[calc(100vh-12rem)] overflow-y-auto">
                          {ordersByStatus[status].map(order => (
                              <div key={order.id} className="bg-white p-3 rounded shadow cursor-pointer hover:shadow-lg" onClick={() => handleUpdateClick(order)}>
                                  <div className="font-bold text-sm">#{order.id.slice(-6)} - ${order.total.toFixed(2)}</div>
                                  <div className="text-xs text-gray-600">{order.customerName}</div>
                                  <div className="text-xs text-gray-500 mt-1">{agents.find(a => a.id === order.agentId)?.name || 'Unassigned'}</div>
                              </div>
                          ))}
                      </div>
                  </div>
              ))}
          </div>
      );
  };

  const AgentsView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">Add New Agent</h2>
            <form onSubmit={handleAddAgentSubmit} className="space-y-4">
                <div><label className="block text-sm font-medium">Name</label><input type="text" value={newAgentForm.name} onChange={e => setNewAgentForm({...newAgentForm, name: e.target.value})} className="mt-1 block w-full p-2 border rounded-md" required /></div>
                <div><label className="block text-sm font-medium">Commission Rate (e.g., 0.05 for 5%)</label><input type="number" step="0.01" min="0" value={newAgentForm.commissionRate} onChange={e => setNewAgentForm({...newAgentForm, commissionRate: e.target.value})} className="mt-1 block w-full p-2 border rounded-md" required /></div>
                <Button type="submit">Add Agent</Button>
            </form>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">Manage Agents</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
                {agents.map(agent => (
                    <div key={agent.id} className="p-3 border rounded-lg flex items-center justify-between">
                        <div>
                            <p className="font-semibold">{agent.name} {agent.isManuallyUnavailable && "(Manually Off)"}</p>
                            <p className="text-sm text-gray-600">Active Orders: {activeOrderCountsByAgent.get(agent.id) || 0} | Commission: ${agent.commission.toFixed(2)}</p>
                            <p className={`text-sm font-bold ${agent.isAvailable ? 'text-green-600' : 'text-red-600'}`}>{agent.isAvailable ? 'Available' : 'Unavailable'}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Button size="sm" variant="secondary" onClick={() => onToggleAgentManualAvailability(agent.id)} title="Toggle Manual Availability">Toggle</Button>
                            <Button size="sm" variant="secondary" onClick={() => setEditingAgent(agent)}>Edit</Button>
                            <Button size="sm" variant="danger" onClick={() => handleDeleteAgentClick(agent.id)}>Delete</Button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );

  const SettingsView = () => (
    <div className="space-y-8 max-w-4xl mx-auto">
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 border-b pb-2">General Settings</h2>
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <label className="font-medium">Enable "Call Support" Button</label>
                    <button onClick={() => handleSettingsChange('isCallSupportEnabled', !localSettings.isCallSupportEnabled)} className={`px-4 py-2 rounded-full text-white ${localSettings.isCallSupportEnabled ? 'bg-green-500' : 'bg-gray-500'}`}>{localSettings.isCallSupportEnabled ? 'Enabled' : 'Disabled'}</button>
                </div>
                <div>
                    <label className="block font-medium mb-1">Business WhatsApp Number</label>
                    <input type="text" value={localSettings.whatsAppNumber} onChange={(e) => handleSettingsChange('whatsAppNumber', e.target.value)} className="w-full p-2 border rounded-md" />
                </div>
            </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 border-b pb-2">Menu Management</h2>
            <div className="flex justify-end mb-4"><Button onClick={() => handleOpenMenuModal()}>Add New Item</Button></div>
            <div className="max-h-96 overflow-y-auto space-y-2">
                {menuItems.map(item => (
                    <div key={item.id} className="p-3 border rounded-lg flex items-center justify-between">
                        <div><p className="font-semibold">{item.name} - ${item.price.toFixed(2)}</p><p className="text-sm text-gray-500">{item.category}</p></div>
                        <div className="flex space-x-2"><Button size="sm" variant="secondary" onClick={() => handleOpenMenuModal(item)}>Edit</Button><Button size="sm" variant="danger" onClick={() => handleDeleteItem(item.id)}>Delete</Button></div>
                    </div>
                ))}
            </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 border-b pb-2">Appearance</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block font-medium mb-1">Company Logo</label><input type="file" accept="image/*" onChange={e => handleImageUpload(e, onUpdateLogo)} className="text-sm" /></div>
                <div><label className="block font-medium mb-1">Login Background</label><input type="file" accept="image/*" onChange={e => handleImageUpload(e, onUpdateBackground)} className="text-sm" /></div>
            </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 border-b pb-2">WhatsApp Integration</h2>
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <label className="font-medium">Enable WhatsApp Order Approval</label>
                    <button onClick={() => handleSettingsChange('isWhatsAppApprovalEnabled', !localSettings.isWhatsAppApprovalEnabled)} className={`px-4 py-2 rounded-full text-white ${localSettings.isWhatsAppApprovalEnabled ? 'bg-green-500' : 'bg-gray-500'}`}>{localSettings.isWhatsAppApprovalEnabled ? 'Enabled' : 'Disabled'}</button>
                </div>
                <div className="flex items-center justify-between">
                    <label className="font-medium">Approval Security Token</label>
                    <Button onClick={onRegenerateApprovalToken} variant="secondary">Regenerate Token</Button>
                </div>
                <p className="text-xs text-gray-500">Regenerating the token will invalidate all previously generated approval links.</p>
            </div>
        </div>
    </div>
  );
  
  const LogsView = () => (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <ul className="space-y-3">
        {activityLogs.map(log => (
          <li key={log.id} className="p-3 border-b flex justify-between items-center text-sm">
            <div><span className="font-semibold text-gray-800">{log.type}</span><p className="text-gray-600">{log.text}</p></div>
            <span className="text-gray-400 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const SecurityView = () => (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-4 border-b pb-2 flex items-center"><UsersIcon className="w-6 h-6 mr-2" />User Management</h2>
        <div className="space-y-2">
          {users.map(user => (
            <div key={user.id} className="p-3 border rounded-lg flex items-center justify-between">
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-gray-500">Role: {user.role}</p>
              </div>
              <div>
                {user.id !== 'admin' && (
                  <select value={user.role} onChange={e => onUpdateUser(user.id, { role: e.target.value as Role })} className="p-2 border rounded-md">
                    {Object.values(Role).map(role => <option key={role} value={role}>{role}</option>)}
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-4 border-b pb-2">Agent Assignment Logic</h2>
        <div className="flex space-x-4">
            <label className="flex items-center"><input type="radio" name="assignmentLogic" value="round-robin" checked={localSettings.assignmentLogic === 'round-robin'} onChange={() => handleSettingsChange('assignmentLogic', 'round-robin')} className="mr-2" /> Round-Robin</label>
            <label className="flex items-center"><input type="radio" name="assignmentLogic" value="closest" checked={localSettings.assignmentLogic === 'closest'} onChange={() => handleSettingsChange('assignmentLogic', 'closest')} className="mr-2" /> Closest Available Agent</label>
        </div>
         <p className="text-xs text-gray-500 mt-2">"Closest Agent" requires agents to have location services enabled on their devices.</p>
      </div>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-4 border-b pb-2">Data & Encryption</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="font-medium">Enable E2E Encryption</label>
            <button onClick={() => handleSettingsChange('isEncryptionEnabled', !localSettings.isEncryptionEnabled)} className={`px-4 py-2 rounded-full text-white ${localSettings.isEncryptionEnabled ? 'bg-green-500' : 'bg-gray-500'}`}>{localSettings.isEncryptionEnabled ? 'Enabled' : 'Disabled'}</button>
          </div>
          {localSettings.isEncryptionEnabled && <div className="flex items-center justify-between"><label className="font-medium">Encryption Key</label><Button onClick={onGenerateNewKey} variant="secondary">Generate New Key</Button></div>}
          <div>
            <label className="block font-medium mb-1">Data Retention (days)</label>
            <input type="number" value={localSettings.dataRetentionDays} onChange={e => handleSettingsChange('dataRetentionDays', parseInt(e.target.value, 10))} className="w-full p-2 border rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );

  const ReportsView = () => {
    const deliveredOrders = useMemo(() => orders.filter(o => o.status === OrderStatus.DELIVERED && new Date(o.createdAt).getMonth() === analyticsDate.getMonth() && new Date(o.createdAt).getFullYear() === analyticsDate.getFullYear()), [orders, analyticsDate]);
    const agentPerformance = useMemo(() => {
        const data = new Map<string, { total: number, count: number }>();
        deliveredOrders.forEach(order => {
            if (order.agentId) {
                const current = data.get(order.agentId) || { total: 0, count: 0 };
                data.set(order.agentId, { total: current.total + order.total, count: current.count + 1 });
            }
        });
        return Array.from(data.entries()).map(([agentId, values]) => ({
            label: agents.find(a => a.id === agentId)?.name || 'Unknown',
            value: values.total
        }));
    }, [deliveredOrders, agents]);

    const handleRunAnalysis = async () => {
        setIsAnalyzing(true);
        setAnalysisResult(null);
        const prompt = `Analyze the following agent performance data for Stanley's Cafeteria for ${analyticsDate.toLocaleString('default', { month: 'long' })}. Provide actionable insights on agent efficiency, potential issues, and recommendations for improvement. Data: ${JSON.stringify(agentPerformance)}`;
        try {
            const result = await getComplexAnalysis(prompt);
            setAnalysisResult(result);
        } catch (e) {
            setAnalysisResult("An error occurred during analysis.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1"><Calendar salesData={orders} onDateChange={setAnalyticsDate} currentDate={analyticsDate} /></div>
                <div className="lg:col-span-2"><BarChart data={agentPerformance} title={`Agent Revenue for ${analyticsDate.toLocaleString('default', { month: 'long' })}`} /></div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-bold mb-4">AI-Powered Performance Analysis</h2>
                <Button onClick={handleRunAnalysis} disabled={isAnalyzing}>{isAnalyzing ? <Spinner /> : 'Analyze Agent Performance'}</Button>
                {analysisResult && <div className="mt-4 p-4 bg-gray-50 rounded-lg border whitespace-pre-wrap">{analysisResult}</div>}
            </div>
        </div>
    );
  };
  
  const OrderHistoryView = () => {
    const filteredOrders = useMemo(() => {
        return orders
            .filter(o => {
                const searchLower = historySearch.toLowerCase();
                const matchesSearch = searchLower === '' || o.id.slice(-6).includes(searchLower) || o.customerName.toLowerCase().includes(searchLower) || o.customerPhone.includes(searchLower);
                const matchesStatus = historyStatusFilter === '' || o.status === historyStatusFilter;
                const matchesDate = historyDateFilter === '' || new Date(o.createdAt).toISOString().slice(0, 10) === historyDateFilter;
                return matchesSearch && matchesStatus && matchesDate;
            })
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [orders, historySearch, historyStatusFilter, historyDateFilter]);

    return (
        <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <input type="text" placeholder="Search ID, Name, Phone..." value={historySearch} onChange={e => setHistorySearch(e.target.value)} className="p-2 border rounded-md" />
                <select value={historyStatusFilter} onChange={e => setHistoryStatusFilter(e.target.value)} className="p-2 border rounded-md"><option value="">All Statuses</option>{Object.values(OrderStatus).map(s => <option key={s} value={s}>{s}</option>)}</select>
                <input type="date" value={historyDateFilter} onChange={e => setHistoryDateFilter(e.target.value)} className="p-2 border rounded-md" />
            </div>
            <div className="overflow-x-auto max-h-[60vh]">
                 <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0">
                        <tr>
                            <th scope="col" className="px-6 py-3">Order ID</th><th scope="col" className="px-6 py-3">Date</th>
                            <th scope="col" className="px-6 py-3">Customer</th><th scope="col" className="px-6 py-3">Total</th>
                            <th scope="col" className="px-6 py-3">Status</th><th scope="col" className="px-6 py-3">Agent</th>
                        </tr>
                    </thead>
                    <tbody>{filteredOrders.map(order => (<tr key={order.id} className="bg-white border-b hover:bg-gray-50"><th scope="row" className="px-6 py-4 font-medium text-gray-900">#{order.id.slice(-6)}</th><td className="px-6 py-4">{new Date(order.createdAt).toLocaleDateString()}</td><td className="px-6 py-4">{order.customerName}</td><td className="px-6 py-4">${order.total.toFixed(2)}</td><td className="px-6 py-4"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getOrderStatusColor(order.status)}`}>{order.status}</span></td><td className="px-6 py-4">{agents.find(a => a.id === order.agentId)?.name || 'N/A'}</td></tr>))}</tbody>
                </table>
            </div>
        </div>
    );
  };

  const DeploymentView = () => (
    <div className="space-y-8 max-w-4xl mx-auto">
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 border-b pb-2">Application & Platform</h2>
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <label className="font-medium">Offline Mode</label>
                    <button onClick={() => handleSettingsChange('isOfflineModeEnabled', !localSettings.isOfflineModeEnabled)} className={`px-4 py-2 rounded-full text-white ${localSettings.isOfflineModeEnabled ? 'bg-green-500' : 'bg-gray-500'}`}>{localSettings.isOfflineModeEnabled ? 'Enabled' : 'Disabled'}</button>
                </div>
                <div className="flex items-center justify-between">
                    <label className="font-medium">Installable PWA</label>
                    <Button onClick={onShowInstallPrompt} disabled={!settingsProps.canInstallPwa}>{settingsProps.canInstallPwa ? 'Show Install Prompt' : 'App Installed/Unsupported'}</Button>
                </div>
            </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 border-b pb-2">API & Geolocation</h2>
            <div className="space-y-4">
                <div>
                    <label className="block font-medium mb-1">Google Maps API Key</label>
                    <input type="password" value={localSettings.googleMapsApiKey} onChange={e => handleSettingsChange('googleMapsApiKey', e.target.value)} className="w-full p-2 border rounded-md" />
                </div>
                <div className="flex items-center justify-between">
                    <label className="font-medium">Use High-Accuracy GPS for Agents</label>
                    <button onClick={() => handleSettingsChange('useHighAccuracyGps', !localSettings.useHighAccuracyGps)} className={`px-4 py-2 rounded-full text-white ${localSettings.useHighAccuracyGps ? 'bg-green-500' : 'bg-gray-500'}`}>{localSettings.useHighAccuracyGps ? 'Enabled' : 'Disabled'}</button>
                </div>
            </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-2 border-red-300">
            <h2 className="text-2xl font-bold text-red-700 mb-4">Danger Zone</h2>
            <div className="flex items-center justify-between">
                <div><p className="font-medium">Reset Application Data</p><p className="text-sm text-gray-500">This will clear all local data (orders, users, settings). This cannot be undone.</p></div>
                <Button variant="danger" onClick={() => setIsResetConfirmModalOpen(true)}>Reset Application</Button>
            </div>
        </div>
    </div>
  );
  
  const CommitBar = () => {
      const settingsViews: AdminView[] = ['settings', 'security', 'deployment'];
      if (!isDirty || !settingsViews.includes(view)) {
          return null;
      }
      return (
        <div className="fixed bottom-0 left-0 right-0 bg-white shadow-lg border-t z-50 animate-slide-in-right pl-64">
            <div className="p-4 flex justify-between items-center">
                <p className="font-semibold text-gray-800">You have unsaved changes.</p>
                <div className="flex space-x-3">
                    <Button variant="secondary" onClick={handleDiscardChanges}>Discard</Button>
                    <Button onClick={handleSaveChanges}>Save Changes</Button>
                </div>
            </div>
        </div>
      );
  };

  return (
    <div className="flex h-screen bg-gray-100 text-gray-800 font-sans">
        <aside className="w-64 bg-gray-800 text-gray-200 flex flex-col flex-shrink-0">
            <div className="h-16 flex items-center justify-center bg-gray-900">
                <h1 className="text-xl font-bold">Admin Panel</h1>
            </div>
            <nav className="flex-1 px-2 py-4 space-y-1">
                {sidebarNavItems.map(item => (
                    <a key={item.id} href="#" onClick={(e) => { e.preventDefault(); setView(item.id as AdminView); }}
                       className={`flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors ${view === item.id ? 'bg-gray-700 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
                        <item.icon className="h-5 w-5 mr-3" />
                        {item.label}
                    </a>
                ))}
            </nav>
        </aside>
        <div className="flex-1 flex flex-col overflow-hidden">
            <header className="bg-white shadow p-4 z-10">
                <h1 className="text-2xl font-bold text-gray-700">{viewTitles[view]}</h1>
            </header>
            <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-200 p-4 sm:p-6">
                {renderView()}
            </main>
            <CommitBar />
        </div>
        
        {/* Modals */}
        <Modal isOpen={!!orderToUpdate && orderToUpdate.status === OrderStatus.AWAITING_APPROVAL} onClose={handleModalClose} title={`Approve Order #${orderToUpdate?.id.slice(-6)}`}>
            {orderToUpdate && (
                <div className="space-y-4">
                    <p>Assign an agent to this order to confirm it, or leave it unassigned to move to "Pending".</p>
                    <select value={selectedAgent} onChange={e => setSelectedAgent(e.target.value)} className="w-full p-2 border rounded-md">
                        <option value="">Assign Later (Pending)</option>
                        {agents.filter(a => a.isAvailable).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                    <div className="flex justify-end space-x-2">
                        <Button variant="danger" onClick={() => onUpdateOrderStatus(orderToUpdate.id, OrderStatus.CANCELLED)}>Reject Order</Button>
                        <Button onClick={() => onUpdateOrderStatus(orderToUpdate.id, OrderStatus.CONFIRMED, selectedAgent || undefined)}>Approve & Assign</Button>
                    </div>
                </div>
            )}
        </Modal>

        <Modal isOpen={!!orderToUpdate && orderToUpdate.status !== OrderStatus.AWAITING_APPROVAL} onClose={handleModalClose} title={`Update Order #${orderToUpdate?.id.slice(-6)}`}>
            {orderToUpdate && (
                <div className="space-y-4">
                    <div><label className="block font-medium">New Status</label><select value={newStatus} onChange={e => setNewStatus(e.target.value as OrderStatus)} className="w-full p-2 border rounded-md">{Object.values(OrderStatus).map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                    {newStatus === OrderStatus.OUT_FOR_DELIVERY && (<div><label className="block font-medium">Assign Agent</label><select value={selectedAgent} onChange={e => setSelectedAgent(e.target.value)} className="w-full p-2 border rounded-md" required><option value="">Select Agent</option>{agents.filter(a => a.isAvailable || a.id === orderToUpdate.agentId).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>)}
                    <div className="flex justify-end"><Button onClick={handleStageUpdate}>Update</Button></div>
                </div>
            )}
        </Modal>
        
        <Modal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)} title="Confirm Update">
            <p>Are you sure you want to change the order status to "{pendingUpdate?.newStatus}"?</p>
            <div className="flex justify-end space-x-2 mt-4"><Button variant="secondary" onClick={() => setIsConfirmModalOpen(false)}>Cancel</Button><Button onClick={handleExecuteUpdate}>Confirm</Button></div>
        </Modal>

        <Modal isOpen={isBulkConfirmModalOpen} onClose={() => setIsBulkConfirmModalOpen(false)} title="Confirm Bulk Update">
            <p>Are you sure you want to update {pendingBulkUpdate?.orderIds.length} orders to status "{pendingBulkUpdate?.newStatus}"?</p>
            <div className="flex justify-end space-x-2 mt-4"><Button variant="secondary" onClick={() => setIsBulkConfirmModalOpen(false)}>Cancel</Button><Button onClick={handleExecuteBulkUpdate}>Confirm</Button></div>
        </Modal>

        <Modal isOpen={isMenuModalOpen} onClose={() => setIsMenuModalOpen(false)} title={editingMenuItem ? 'Edit Menu Item' : 'Add Menu Item'}>
            <form onSubmit={handleMenuFormSubmit} className="space-y-4">
                <div><label>Name</label><input type="text" value={menuItemForm.name} onChange={e => setMenuItemForm({...menuItemForm, name: e.target.value})} className="w-full p-2 border rounded" required /></div>
                <div><label>Price</label><input type="number" step="0.01" value={menuItemForm.price} onChange={e => setMenuItemForm({...menuItemForm, price: e.target.value})} className="w-full p-2 border rounded" required /></div>
                <div><label>Category</label><input type="text" value={menuItemForm.category} onChange={e => setMenuItemForm({...menuItemForm, category: e.target.value})} className="w-full p-2 border rounded" required /></div>
                <div><label>Image URL (Optional)</label><input type="text" value={menuItemForm.imageUrl} onChange={e => setMenuItemForm({...menuItemForm, imageUrl: e.target.value})} className="w-full p-2 border rounded" /></div>
                <div className="flex justify-end"><Button type="submit">Save Item</Button></div>
            </form>
        </Modal>
        
        <Modal isOpen={!!editingAgent} onClose={() => setEditingAgent(null)} title="Edit Agent">
            <form onSubmit={handleAgentEditSubmit} className="space-y-4">
                <div><label>Name</label><input type="text" value={agentEditForm.name} onChange={e => setAgentEditForm({...agentEditForm, name: e.target.value})} className="w-full p-2 border rounded" required /></div>
                <div><label>Commission Rate</label><input type="number" step="0.01" min="0" value={agentEditForm.commissionRate} onChange={e => setAgentEditForm({...agentEditForm, commissionRate: e.target.value})} className="w-full p-2 border rounded" required /></div>
                <div className="flex justify-end"><Button type="submit">Save Changes</Button></div>
            </form>
        </Modal>

        <Modal isOpen={isResetConfirmModalOpen} onClose={() => setIsResetConfirmModalOpen(false)} title="Confirm Application Reset">
            <p className="text-lg font-semibold text-red-700">Warning!</p>
            <p>This will permanently delete all data stored in your browser, including orders, users, and settings. This action cannot be undone. Are you absolutely sure you want to continue?</p>
            <div className="flex justify-end space-x-2 mt-4">
                <Button variant="secondary" onClick={() => setIsResetConfirmModalOpen(false)}>Cancel</Button>
                <Button variant="danger" onClick={handleResetApplicationData}>Yes, Reset Everything</Button>
            </div>
        </Modal>
    </div>
  );
};

export default AdminDashboard;
