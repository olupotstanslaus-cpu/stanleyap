
import React, { useEffect, useRef, useState } from 'react';
import { Agent, Order, OrderStatus, MenuItem } from '../types';
import Button from './common/Button';
import { formatWhatsAppLink } from '../utils/helpers';
import MapView from './MapView';

interface AgentViewProps {
  agent: Agent;
  orders: Order[];
  menuItems: MenuItem[];
  onMarkDelivered: (orderId: string) => void;
  onUpdateLocation: (agentId: string, location: { lat: number, lng: number }) => void;
}

const AgentView: React.FC<AgentViewProps> = ({ agent, orders, menuItems, onMarkDelivered, onUpdateLocation }) => {
  const assignedOrders = orders.filter(o => o.agentId === agent.id && o.status === OrderStatus.OUT_FOR_DELIVERY);
  const intervalIdRef = useRef<number | null>(null);
  const [lastLocationUpdate, setLastLocationUpdate] = useState<string>('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    // If there's no selection or the selected order is no longer assigned, pick the first one.
    if (assignedOrders.length > 0 && (!selectedOrderId || !assignedOrders.some(o => o.id === selectedOrderId))) {
        setSelectedOrderId(assignedOrders[0].id);
    } else if (assignedOrders.length === 0) {
        setSelectedOrderId(null);
    }
  }, [assignedOrders, selectedOrderId]);

  useEffect(() => {
    const updateLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            onUpdateLocation(agent.id, { lat: latitude, lng: longitude });
            setLastLocationUpdate(new Date().toLocaleTimeString());
          },
          (error) => {
            console.error("Error getting location:", error);
            setLastLocationUpdate('Error');
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }
    };

    if (assignedOrders.length > 0) {
      if (intervalIdRef.current === null) {
        updateLocation(); // Initial update
        const id = window.setInterval(updateLocation, 15000); // Update every 15 seconds
        intervalIdRef.current = id;
      }
    } else {
      if (intervalIdRef.current !== null) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
        setLastLocationUpdate('');
      }
    }

    // Cleanup on component unmount
    return () => {
      if (intervalIdRef.current !== null) {
        clearInterval(intervalIdRef.current);
      }
    };
  }, [assignedOrders.length, agent.id, onUpdateLocation]);


  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-start mb-6 flex-wrap">
            <div>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome, {agent.name}!</h1>
                 {assignedOrders.length > 0 ? (
                    <div className="flex items-center text-sm text-gray-600">
                        <span className="relative flex h-3 w-3 mr-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </span>
                        <span>
                            Live location tracking is active.
                            {lastLocationUpdate && ` Last update: ${lastLocationUpdate}`}
                        </span>
                    </div>
                ) : (
                    <p className="text-gray-600">You have no active deliveries.</p>
                )}
            </div>
            <div className="mt-2 sm:mt-0 bg-green-100 text-green-800 font-bold py-2 px-4 rounded-lg">
                Total Commission: ${agent.commission.toFixed(2)}
            </div>
        </div>
        
        {assignedOrders.length > 0 && (
            <div className="mb-6 bg-white p-4 rounded-lg shadow-lg" style={{ height: '400px' }}>
                <h2 className="text-xl font-bold text-gray-800 mb-2">My Deliveries Map</h2>
                <MapView 
                    agent={agent} 
                    orders={assignedOrders}
                    selectedOrderId={selectedOrderId}
                    onSelectOrder={setSelectedOrderId}
                />
            </div>
        )}

        {assignedOrders.length > 0 ? (
          <div className="space-y-6">
            {assignedOrders.map(order => {
                const isSelected = order.id === selectedOrderId;
                const whatsAppLink = formatWhatsAppLink(order.customerPhone);
                const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(whatsAppLink)}`;

                return (
                    <div 
                        key={order.id} 
                        className={`bg-white p-6 rounded-lg shadow-lg cursor-pointer transition-all duration-300 ${isSelected ? 'ring-2 ring-blue-500 shadow-xl' : 'hover:shadow-md'}`}
                        onClick={() => setSelectedOrderId(order.id)}
                    >
                        <div className="flex justify-between items-start mb-4 border-b pb-4">
                            <h2 className="text-2xl font-bold text-gray-800">Order #{order.id.slice(-6)}</h2>
                            <Button onClick={(e) => { e.stopPropagation(); onMarkDelivered(order.id); }}>Mark as Delivered</Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-1 space-y-4">
                                <div><h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Customer</h3><p className="text-gray-900">{order.customerName}</p></div>
                                <div><h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Phone</h3><p className="text-gray-900">{order.customerPhone}</p></div>
                                <div><h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Address</h3><p className="text-gray-900">{order.deliveryAddress}</p></div>
                                <div className="pt-2"><img src={qrCodeUrl} alt="WhatsApp QR Code" className="w-32 h-32 border rounded-lg" /><a href={whatsAppLink} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-green-600 hover:underline font-semibold">Chat on WhatsApp &rarr;</a></div>
                            </div>
                            <div className="md:col-span-2 space-y-4">
                                <div className="bg-gray-50 p-4 rounded-lg border">
                                    <h3 className="text-lg font-semibold text-gray-800 mb-3">Order Items</h3>
                                    <ul className="space-y-2">
                                        {order.items.map(item => {
                                            const menuItem = menuItems.find(m => m.id === item.menuItemId);
                                            return (<li key={item.menuItemId} className="flex justify-between items-center text-gray-700 pb-2 border-b border-gray-200 last:border-b-0"><span>{item.quantity}x {menuItem?.name || 'Unknown Item'}</span><span className="font-mono">${(menuItem ? menuItem.price * item.quantity : 0).toFixed(2)}</span></li>);
                                        })}
                                    </ul>
                                    <div className="mt-4 border-t-2 border-gray-300 pt-3">
                                        <div className="flex justify-between items-center text-sm text-gray-700">
                                            <span>Subtotal</span>
                                            <span className="font-mono">${(order.total - (order.deliveryFee || 0)).toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm text-gray-700">
                                            <span>Delivery Fee</span>
                                            <span className="font-mono">${(order.deliveryFee || 0).toFixed(2)}</span>
                                        </div>
                                        <div className="mt-2 pt-2 border-t flex justify-between items-center">
                                            <span className="text-lg font-bold text-gray-900">Total:</span>
                                            <span className="text-xl font-bold text-gray-900">${order.total.toFixed(2)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}
          </div>
        ) : (
          <div className="text-center bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No Active Deliveries</h2>
            <p className="text-gray-600">You have no active deliveries assigned. Enjoy your break!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentView;