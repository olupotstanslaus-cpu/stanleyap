
import React, { useState, useEffect } from 'react';
import { User, Role, Order, Agent, OrderStatus, MenuItem, ChatMessage, PaymentMethod, PaymentStatus, ActivityLog, ActivityType, Permission } from './types';
import LoginScreen from './components/LoginScreen';
import ChatInterface from './components/ChatInterface';
import AdminDashboard from './components/AdminDashboard';
import AgentView from './components/AgentView';
import { AGENTS, INITIAL_MENU } from './constants';
import CheckCircleIcon from './components/icons/CheckCircleIcon';

// --- LocalStorage Hook ---
function useStickyState<T>(defaultValue: T, key: string): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const stickyValue = window.localStorage.getItem(key);
    if (stickyValue !== null) {
      try {
        const parsed = JSON.parse(stickyValue);
        // Special handling for dates which are not preserved by JSON.stringify
        if (key === 'orders' || key === 'activityLogs') {
          return parsed.map((item: any) => ({
            ...item,
            createdAt: item.createdAt ? new Date(item.createdAt) : undefined,
            timestamp: item.timestamp ? new Date(item.timestamp) : undefined,
            history: item.history ? item.history.map((h: any) => ({ ...h, timestamp: new Date(h.timestamp) })) : undefined
          })) as T;
        }
        return parsed;
      } catch (e) {
        console.error(`Could not parse sticky state for key "${key}"`, e);
        return defaultValue;
      }
    }
    return defaultValue;
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

const INITIAL_USERS: User[] = [
  { id: 'admin', name: 'Admin', role: Role.ADMIN, permissions: Object.values(Permission) },
  ...AGENTS
];

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // --- Persistent State ---
  const [orders, setOrders] = useStickyState<Order[]>([], 'orders');
  const [users, setUsers] = useStickyState<User[]>(INITIAL_USERS, 'users');
  const [menuItems, setMenuItems] = useStickyState<MenuItem[]>(INITIAL_MENU, 'menuItems');
  const [isCallSupportEnabled, setIsCallSupportEnabled] = useStickyState(true, 'isCallSupportEnabled');
  const [whatsAppNumber, setWhatsAppNumber] = useStickyState<string>('+971504291207', 'whatsAppNumber');
  const [customerChatHistory, setCustomerChatHistory] = useState<ChatMessage[]>([]);
  const [logoUrl, setLogoUrl] = useStickyState<string | null>(null, 'logoUrl');
  const [backgroundImageUrl, setBackgroundImageUrl] = useStickyState<string | null>(null, 'backgroundImageUrl');
  const [activityLogs, setActivityLogs] = useStickyState<ActivityLog[]>([], 'activityLogs');
  const [isEncryptionEnabled, setIsEncryptionEnabled] = useStickyState(false, 'isEncryptionEnabled');
  const [encryptionKey, setEncryptionKey] = useStickyState<string>('', 'encryptionKey');
  const [dataRetentionDays, setDataRetentionDays] = useStickyState<number>(30, 'dataRetentionDays');
  const [isDarkMode, setIsDarkMode] = useStickyState(false, 'isDarkMode');
  const [assignmentLogic, setAssignmentLogic] = useStickyState<'round-robin' | 'closest'>('round-robin', 'assignmentLogic');
  const [isWhatsAppApprovalEnabled, setIsWhatsAppApprovalEnabled] = useStickyState(true, 'isWhatsAppApprovalEnabled');
  const [approvalToken, setApprovalToken] = useStickyState(`secret-${Math.random().toString(36).substring(2, 15)}`, 'approvalToken');
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);

  // New Deployment Settings State
  const [isOfflineModeEnabled, setIsOfflineModeEnabled] = useStickyState(true, 'isOfflineModeEnabled');
  const [googleMapsApiKey, setGoogleMapsApiKey] = useStickyState('', 'googleMapsApiKey');
  const [useHighAccuracyGps, setUseHighAccuracyGps] = useStickyState(true, 'useHighAccuracyGps');
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);


  const agents = users.filter(u => u.role === Role.AGENT) as Agent[];

  useEffect(() => {
        const handleInstallPrompt = (e: Event) => {
            setInstallPromptEvent(e);
        };
        window.addEventListener('pwa-install-available', handleInstallPrompt);
        return () => window.removeEventListener('pwa-install-available', handleInstallPrompt);
    }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    const orderId = urlParams.get('orderId');
    const token = urlParams.get('token');

    if (action === 'approve' && orderId && token) {
      if (token === approvalToken) {
        setOrders(currentOrders => {
          const orderIndex = currentOrders.findIndex(o => o.id === orderId);
          if (orderIndex === -1) {
            setNotificationMessage(`Order with ID ${orderId} not found.`);
            return currentOrders;
          }

          const order = currentOrders[orderIndex];
          if (order.status === OrderStatus.AWAITING_APPROVAL) {
            logActivity(`Order #${orderId.slice(-6)} approved via link.`, ActivityType.ORDER_STATUS_CHANGE);
            
            const newHistoryEntry = { status: OrderStatus.CONFIRMED, timestamp: new Date() };
            const updatedOrder = { ...order, status: OrderStatus.CONFIRMED, history: [...order.history, newHistoryEntry] };
            
            const newOrders = [...currentOrders];
            newOrders[orderIndex] = updatedOrder;

            setNotificationMessage(`Order #${orderId.slice(-6)} has been successfully approved!`);
            return newOrders;
          } else {
            setNotificationMessage(`Order #${orderId.slice(-6)} could not be approved (Status: ${order.status}).`);
            return currentOrders;
          }
        });
      } else {
        setNotificationMessage('Invalid approval token. Action denied.');
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [approvalToken]);

  const logActivity = (text: string, type: ActivityType) => {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date(),
      text,
      type,
    };
    setActivityLogs(prev => [newLog, ...prev].slice(0, 200)); // Keep last 200 logs
  };

  const handleLogin = (user: User) => {
    if (user.role === Role.CUSTOMER) {
      const storedHistory = localStorage.getItem(`chatHistory_${user.id}`);
      if (storedHistory) { setCustomerChatHistory(JSON.parse(storedHistory)); } 
      else { setCustomerChatHistory([]); }
    }
    // Find the full user object from state to ensure we have the latest data
    const fullUser = users.find(u => u.id === user.id) || user;
    setCurrentUser(fullUser);
  };
  
  const handleLogout = () => {
      setCustomerChatHistory([]);
      setCurrentUser(null);
  };

    const handleShowInstallPrompt = async () => {
        if (!installPromptEvent) {
            alert('The app cannot be installed right now. It might already be installed or your browser does not support it.');
            return;
        }
        installPromptEvent.prompt();
        const { outcome } = await installPromptEvent.userChoice;
        console.log(`User response to the install prompt: ${outcome}`);
        setInstallPromptEvent(null); // The prompt can only be used once.
    };

    const handleToggleOfflineMode = async () => {
        const enabling = !isOfflineModeEnabled;
        setIsOfflineModeEnabled(enabling);
        logActivity(`Offline mode was ${enabling ? 'enabled' : 'disabled'}.`, ActivityType.SETTINGS_UPDATED);

        if (!enabling) {
            // Unregister service worker and clear caches
            if ('serviceWorker' in navigator) {
                const registration = await navigator.serviceWorker.getRegistration();
                if (registration) {
                    await registration.unregister();
                }
                const keys = await caches.keys();
                await Promise.all(keys.map(key => caches.delete(key)));
                alert('Offline mode disabled. The page will now reload to apply changes.');
                window.location.reload();
            }
        } else {
            // Register service worker
             if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js').then(reg => {
                    console.log('Service worker re-registered.', reg);
                    alert('Offline mode enabled. The app will now work offline after the first visit.');
                });
            }
        }
    };

    const handleResetApplication = () => {
        const confirmation = window.confirm("Are you sure you want to reset all application data? This will clear all orders, users, settings, and chat histories. This action cannot be undone.");
        if (confirmation) {
            // Unregister service worker first
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistration().then(registration => {
                    if (registration) {
                        registration.unregister().then(() => {
                            // Clear local storage and caches after unregistering
                            localStorage.clear();
                            caches.keys().then(keys => {
                                keys.forEach(key => caches.delete(key));
                            }).then(() => {
                                alert("Application has been reset. The page will now reload.");
                                window.location.reload();
                            });
                        });
                    } else {
                         // No service worker, just clear storage
                        localStorage.clear();
                        alert("Application has been reset. The page will now reload.");
                        window.location.reload();
                    }
                });
            } else {
                localStorage.clear();
                alert("Application has been reset. The page will now reload.");
                window.location.reload();
            }
        }
    };


  const handleToggleCallSupport = () => {
    const enabling = !isCallSupportEnabled;
    setIsCallSupportEnabled(enabling);
    logActivity(`"Call Support" button was ${enabling ? 'enabled' : 'disabled'}.`, ActivityType.SETTINGS_UPDATED);
  };
  const handleUpdateWhatsAppNumber = (newNumber: string) => {
    setWhatsAppNumber(newNumber);
    logActivity(`Business WhatsApp number updated to ${newNumber}.`, ActivityType.SETTINGS_UPDATED);
  };
  const handleUpdateLogo = (url: string) => {
    setLogoUrl(url);
    logActivity(`Company logo was updated.`, ActivityType.SETTINGS_UPDATED);
  };
  const handleUpdateBackground = (url: string) => {
    setBackgroundImageUrl(url);
    logActivity(`Login screen background was updated.`, ActivityType.SETTINGS_UPDATED);
  };

  const handleToggleEncryption = () => {
    const enabling = !isEncryptionEnabled;
    setIsEncryptionEnabled(enabling);
    logActivity(`End-to-end encryption was ${enabling ? 'enabled' : 'disabled'}.`, ActivityType.ENCRYPTION_SETTINGS_UPDATED);
  };

  const handleGenerateNewKey = () => {
      const newKey = `enc_key_${[...Array(16)].map(() => Math.random().toString(36)[2]).join('')}`;
      setEncryptionKey(newKey);
      logActivity(`A new encryption key was generated.`, ActivityType.ENCRYPTION_SETTINGS_UPDATED);
  };

  const handleUpdateDataRetention = (days: number) => {
      setDataRetentionDays(days);
      logActivity(`Data retention policy updated to ${days} days.`, ActivityType.ENCRYPTION_SETTINGS_UPDATED);
  };
  
  const handleUpdateAssignmentLogic = (logic: 'round-robin' | 'closest') => {
      setAssignmentLogic(logic);
      logActivity(`Agent assignment logic updated to "${logic}".`, ActivityType.SETTINGS_UPDATED);
  };

  const handleToggleWhatsAppApproval = () => {
    const enabling = !isWhatsAppApprovalEnabled;
    setIsWhatsAppApprovalEnabled(enabling);
    logActivity(`WhatsApp order approval links ${enabling ? 'enabled' : 'disabled'}.`, ActivityType.SETTINGS_UPDATED);
  };

  const handleRegenerateApprovalToken = () => {
    const newToken = `secret-${Math.random().toString(36).substring(2, 15)}`;
    setApprovalToken(newToken);
    logActivity('WhatsApp approval token was regenerated.', ActivityType.SETTINGS_UPDATED);
  };

  const handleChatHistoryChange = (newHistory: ChatMessage[]) => {
    if (currentUser?.role === Role.CUSTOMER) {
      setCustomerChatHistory(newHistory);
      localStorage.setItem(`chatHistory_${currentUser.id}`, JSON.stringify(newHistory));
    }
  };

  const handlePlaceOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'history' | 'chatTranscript' | 'paymentStatus' | 'agentId'>): string => {
    const newOrder: Order = {
        ...orderData,
        id: `ord${Date.now().toString().slice(-6)}`, createdAt: new Date(), status: OrderStatus.AWAITING_APPROVAL,
        paymentStatus: PaymentStatus.PENDING, history: [{ status: OrderStatus.AWAITING_APPROVAL, timestamp: new Date() }],
        chatTranscript: customerChatHistory,
    };
    setOrders(prev => [...prev, newOrder]);
    logActivity(`New order #${newOrder.id.slice(-6)} placed by ${newOrder.customerName}. Total: $${newOrder.total.toFixed(2)} (incl. $${(newOrder.deliveryFee || 0).toFixed(2)} fee).`, ActivityType.ORDER_CREATED);
    return newOrder.id;
  };
  
  const handleUpdatePaymentStatus = (orderId: string, newStatus: PaymentStatus) => {
    setOrders(prevOrders => prevOrders.map(order => order.id === orderId ? { ...order, paymentStatus: newStatus } : order));
  };

  const handleAddMenuItem = (newItem: Omit<MenuItem, 'id'>) => {
    setMenuItems(prev => [...prev, { ...newItem, id: `m${Date.now()}` }]);
    logActivity(`Menu item "${newItem.name}" added to category "${newItem.category}".`, ActivityType.MENU_ITEM_ADDED);
  };
  const handleUpdateMenuItem = (updatedItem: MenuItem) => {
    setMenuItems(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
    logActivity(`Menu item "${updatedItem.name}" was updated.`, ActivityType.MENU_ITEM_UPDATED);
  };
  const handleDeleteMenuItem = (itemId: string) => {
    const itemToDelete = menuItems.find(item => item.id === itemId);
    if(itemToDelete) { logActivity(`Menu item "${itemToDelete.name}" was deleted.`, ActivityType.MENU_ITEM_DELETED); }
    setMenuItems(prev => prev.filter(item => item.id !== itemId));
  };
  
  const handleUpdateUser = (userId: string, updates: { role?: Role; permissions?: Permission[] }) => {
    const userToUpdate = users.find(u => u.id === userId);
    if (!userToUpdate) return;
    
    let logMessages: string[] = [];
    if (updates.role && updates.role !== userToUpdate.role) {
      logMessages.push(`role changed from ${userToUpdate.role} to ${updates.role}`);
    }
    // A more detailed permission log could be added here if needed
    if (updates.permissions) {
      logMessages.push('permissions updated');
    }
    
    if (logMessages.length > 0) {
      logActivity(`User "${userToUpdate.name}" updated: ${logMessages.join(', ')}.`, ActivityType.USER_ROLE_UPDATED);
    }

    setUsers(prevUsers => prevUsers.map(user => 
      user.id === userId ? { ...user, ...updates } : user
    ));
  };


  const handleAddAgent = (name: string, commissionRate: number) => {
    const newAgent: Agent = { id: `agent${Date.now()}`, name, role: Role.AGENT, isAvailable: true, isManuallyUnavailable: false, commission: 0, commissionRate, permissions: [] };
    setUsers(prev => [...prev, newAgent]);
    logActivity(`New agent "${name}" was added.`, ActivityType.AGENT_CREATED);
  };
  const handleDeleteAgent = (agentId: string) => {
    const agentToDelete = agents.find(agent => agent.id === agentId);
    if(agentToDelete) { logActivity(`Agent "${agentToDelete.name}" was deleted.`, ActivityType.AGENT_DELETED); }
    setUsers(prev => prev.filter(user => user.id !== agentId));
    setOrders(prev => prev.map(order => order.agentId === agentId ? {...order, agentId: undefined, status: OrderStatus.PENDING } : order));
  };

  const handleUpdateAgentDetails = (agentId: string, details: { name: string; commissionRate: number }) => {
    const agentToUpdate = agents.find(agent => agent.id === agentId);
    if (!agentToUpdate) return;
    
    const logs: string[] = [];
    if (agentToUpdate.name !== details.name) {
      logs.push(`name changed to "${details.name}"`);
    }
    if (agentToUpdate.commissionRate !== details.commissionRate) {
      logs.push(`commission rate changed to ${details.commissionRate * 100}%`);
    }

    if (logs.length > 0) {
      logActivity(`Details for agent "${agentToUpdate.name}" updated: ${logs.join(', ')}.`, ActivityType.AGENT_DETAILS_UPDATED);
    }
    
    setUsers(prevUsers => prevUsers.map(user => 
      user.id === agentId ? { ...user, name: details.name, commissionRate: details.commissionRate } : user
    ) as User[]);
  };

  const handleToggleAgentManualAvailability = (agentId: string) => {
    const agent = agents.find(a => a.id === agentId);
    if(agent) { logActivity(`Agent "${agent.name}" manual availability toggled ${agent.isManuallyUnavailable ? 'ON' : 'OFF'}.`, ActivityType.AGENT_AVAILABILITY_TOGGLED); }
    
    setUsers(prevUsers => prevUsers.map(user => {
      if (user.id === agentId && user.role === Role.AGENT) {
        const agentUser = user as Agent;
        const isManuallyUnavailable = !agentUser.isManuallyUnavailable;
        const hasActiveOrders = orders.some(o => o.agentId === agentId && ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(o.status));
        const isAvailable = !hasActiveOrders && !isManuallyUnavailable;
        return { ...agentUser, isManuallyUnavailable, isAvailable };
      }
      return user;
    }));
  };
  
  const handleUpdateAgentLocation = (agentId: string, location: { lat: number; lng: number }) => {
    setUsers(prevUsers => prevUsers.map(user => {
      if (user.id === agentId && user.role === Role.AGENT) {
        return { ...user, location: { ...location, timestamp: Date.now() } };
      }
      return user;
    }));
  };


  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus, agentId?: string) => {
    const originalOrder = orders.find(o => o.id === orderId);
    if (!originalOrder) return;

    let finalAgentId = agentId;
    let finalStatus = newStatus;

    if (originalOrder.status === OrderStatus.AWAITING_APPROVAL && newStatus === OrderStatus.CONFIRMED && !agentId) {
        const activeOrderCounts = new Map<string, number>();
        orders.forEach(order => { if (order.agentId && ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(order.status)) { activeOrderCounts.set(order.agentId, (activeOrderCounts.get(order.agentId) || 0) + 1); } });
        const availableAgents = agents.filter(a => a.isAvailable).sort((a, b) => (activeOrderCounts.get(a.id) || 0) - (activeOrderCounts.get(b.id) || 0));
        if (availableAgents.length > 0) { finalAgentId = availableAgents[0].id; finalStatus = OrderStatus.CONFIRMED; } 
        else { finalStatus = OrderStatus.PENDING; }
    }
  
    const agentName = agents.find(a => a.id === finalAgentId)?.name || 'Auto-Assigned';
    let logText = `Order #${orderId.slice(-6)} status changed from "${originalOrder.status}" to "${finalStatus}".`;
    if (finalAgentId && finalAgentId !== originalOrder.agentId) { logText += ` Assigned to ${agentName}.`; }
    logActivity(logText, ActivityType.ORDER_STATUS_CHANGE);

    setOrders(prevOrders => {
        const nextOrders = prevOrders.map(order => {
          if (order.id !== orderId) return order;
          const newHistoryEntry = order.status !== finalStatus ? [...order.history, { status: finalStatus, timestamp: new Date() }] : order.history;
          return { ...order, status: finalStatus, agentId: finalAgentId !== undefined ? finalAgentId : order.agentId, history: newHistoryEntry };
        });

        // Agent availability and commission update logic needs to run after orders are updated
        setUsers(prevUsers => {
            let nextUsers = [...prevUsers];
            // Handle commission
            if (finalStatus === OrderStatus.DELIVERED && originalOrder.status !== OrderStatus.DELIVERED && originalOrder.agentId) {
                nextUsers = nextUsers.map(user => 
                  (user.id === originalOrder.agentId && user.role === Role.AGENT) 
                    ? { ...user, commission: (user as Agent).commission + (originalOrder.total * (user as Agent).commissionRate) } 
                    : user
                );
            }
            
            // Handle availability
            const affectedAgentIds = new Set<string | undefined>([originalOrder.agentId, finalAgentId]);
            affectedAgentIds.forEach(id => {
              if (!id) return;
              const agentToUpdate = nextUsers.find(u => u.id === id) as Agent | undefined;
              if (agentToUpdate) {
                const activeOrdersCount = nextOrders.filter(o => o.agentId === id && ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(o.status)).length;
                const isAvailable = activeOrdersCount === 0 && !agentToUpdate.isManuallyUnavailable;
                nextUsers = nextUsers.map(u => 
                  u.id === id ? { ...u, isAvailable, location: isAvailable ? undefined : (u as Agent).location } : u
                );
              }
            });
            return nextUsers;
        });

        return nextOrders;
    });
  };

  const handleBulkUpdateOrderStatus = (orderIds: string[], newStatus: OrderStatus) => {
    logActivity(`${orderIds.length} orders updated to status "${newStatus}".`, ActivityType.ORDER_STATUS_CHANGE);
    const ordersToUpdate = orders.filter(o => orderIds.includes(o.id));
    if (ordersToUpdate.length === 0) return;

    const affectedAgentIds = new Set<string>();
    ordersToUpdate.forEach(o => { if (o.agentId) affectedAgentIds.add(o.agentId); });

    const nextOrders = orders.map(order => {
        if (!orderIds.includes(order.id)) return order;
        const newHistoryEntry = order.status !== newStatus ? [...order.history, { status: newStatus, timestamp: new Date() }] : order.history;
        return { ...order, status: newStatus, history: newHistoryEntry };
    });
    setOrders(nextOrders);

    setUsers(prevUsers => {
      let nextUsers = [...prevUsers];
      if (newStatus === OrderStatus.DELIVERED) {
          const commissionUpdates = new Map<string, number>();
          ordersToUpdate.forEach(order => {
              if (order.agentId && order.status !== OrderStatus.DELIVERED) {
                  const agent = agents.find(a => a.id === order.agentId);
                  if (agent) { commissionUpdates.set(agent.id, (commissionUpdates.get(agent.id) || 0) + (order.total * agent.commissionRate)); }
              }
          });
          nextUsers = nextUsers.map(user => commissionUpdates.has(user.id) ? { ...user, commission: (user as Agent).commission + (commissionUpdates.get(user.id) || 0) } : user);
      }
      affectedAgentIds.forEach(agentId => {
          const agentToUpdate = nextUsers.find(u => u.id === agentId) as Agent | undefined;
          if (agentToUpdate) {
              const activeOrdersCount = nextOrders.filter(o => o.agentId === agentId && ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(o.status)).length;
              const isAvailable = activeOrdersCount === 0 && !agentToUpdate.isManuallyUnavailable;
              nextUsers = nextUsers.map(u => u.id === agentId ? { ...u, isAvailable, location: isAvailable ? undefined : (u as Agent).location } : u);
          }
      });
      return nextUsers;
    });
};

  const handleToggleDarkMode = () => setIsDarkMode(prev => !prev);

  const renderContent = () => {
    if (!currentUser) {
      return <LoginScreen onLogin={handleLogin} agents={agents} whatsAppNumber={whatsAppNumber} logoUrl={logoUrl} />;
    }

    switch (currentUser.role) {
      case Role.CUSTOMER:
        return <ChatInterface 
                    user={currentUser} orders={orders} agents={agents} menuItems={menuItems}
                    onPlaceOrder={handlePlaceOrder} onUpdateOrderStatus={handleUpdateOrderStatus} 
                    onUpdatePaymentStatus={handleUpdatePaymentStatus} isCallSupportEnabled={isCallSupportEnabled}
                    chatHistory={customerChatHistory} onChatHistoryChange={handleChatHistoryChange}
                    whatsAppNumber={whatsAppNumber} 
                    isDarkMode={isDarkMode} onToggleDarkMode={handleToggleDarkMode}
                    />;
      case Role.ADMIN:
        return <AdminDashboard 
                  orders={orders} agents={agents} users={users.filter(u => u.role !== Role.CUSTOMER)} menuItems={menuItems} activityLogs={activityLogs}
                  onUpdateOrderStatus={handleUpdateOrderStatus} onBulkUpdateOrderStatus={handleBulkUpdateOrderStatus}
                  onAddMenuItem={handleAddMenuItem} onUpdateMenuItem={handleUpdateMenuItem} onDeleteMenuItem={handleDeleteMenuItem}
                  onUpdateAgentDetails={handleUpdateAgentDetails} onAddAgent={handleAddAgent} onDeleteAgent={handleDeleteAgent}
                  onToggleAgentManualAvailability={handleToggleAgentManualAvailability} isCallSupportEnabled={isCallSupportEnabled} 
                  onToggleCallSupport={handleToggleCallSupport} whatsAppNumber={whatsAppNumber} onUpdateWhatsAppNumber={handleUpdateWhatsAppNumber}
                  onUpdateLogo={handleUpdateLogo} onUpdateBackground={handleUpdateBackground}
                  onUpdateUser={handleUpdateUser}
                  isEncryptionEnabled={isEncryptionEnabled}
                  encryptionKey={encryptionKey}
                  dataRetentionDays={dataRetentionDays}
                  onToggleEncryption={handleToggleEncryption}
                  onGenerateNewKey={handleGenerateNewKey}
                  onUpdateDataRetention={handleUpdateDataRetention}
                  assignmentLogic={assignmentLogic}
                  onUpdateAssignmentLogic={handleUpdateAssignmentLogic}
                  isWhatsAppApprovalEnabled={isWhatsAppApprovalEnabled}
                  onToggleWhatsAppApproval={handleToggleWhatsAppApproval}
                  approvalToken={approvalToken}
                  onRegenerateApprovalToken={handleRegenerateApprovalToken}

                  // Deployment Settings Props
                  isOfflineModeEnabled={isOfflineModeEnabled}
                  onToggleOfflineMode={handleToggleOfflineMode}
                  canInstallPwa={!!installPromptEvent}
                  onShowInstallPrompt={handleShowInstallPrompt}
                  googleMapsApiKey={googleMapsApiKey}
                  onUpdateGoogleMapsApiKey={setGoogleMapsApiKey}
                  useHighAccuracyGps={useHighAccuracyGps}
                  onToggleHighAccuracyGps={() => setUseHighAccuracyGps(prev => !prev)}
                  onResetApplication={handleResetApplication}
                   />;
      case Role.AGENT:
        return <AgentView 
                    agent={currentUser as Agent} orders={orders} menuItems={menuItems}
                    onMarkDelivered={(orderId) => handleUpdateOrderStatus(orderId, OrderStatus.DELIVERED)} 
                    onUpdateLocation={handleUpdateAgentLocation} />;
      default:
        return <LoginScreen onLogin={handleLogin} agents={agents} whatsAppNumber={whatsAppNumber} logoUrl={logoUrl}/>;
    }
  };
  
  const appStyle: React.CSSProperties = backgroundImageUrl ? {
      backgroundImage: `url(${backgroundImageUrl})`, backgroundSize: 'cover',
      backgroundPosition: 'center', backgroundAttachment: 'fixed',
  } : {};

  return (
    <div className="font-sans antialiased text-gray-900" style={appStyle}>
        <div className={backgroundImageUrl ? "bg-black bg-opacity-50 min-h-screen" : ""}>
          {currentUser && (
               <button onClick={handleLogout} className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-md text-sm z-50 hover:bg-red-600 shadow-lg">Log Out</button>
          )}
          {notificationMessage && (
            <div className="fixed top-5 right-5 bg-green-600 text-white py-3 px-5 rounded-lg shadow-lg z-[100] flex items-center space-x-4 animate-slide-in-right">
              <CheckCircleIcon className="w-6 h-6"/>
              <span>{notificationMessage}</span>
              <button onClick={() => setNotificationMessage(null)} className="text-lg font-bold leading-none">&times;</button>
            </div>
          )}
          {renderContent()}
        </div>
    </div>
  );
};

export default App;
