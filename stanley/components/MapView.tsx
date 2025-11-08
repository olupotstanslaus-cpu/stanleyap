import React, { useMemo, useState } from 'react';
import { Agent, Order } from '../types';

interface MapViewProps {
  agent?: Agent;
  agents?: Agent[];
  destinationAddress?: string;
  orders?: Order[];
  selectedOrderId?: string | null;
  onSelectOrder?: (orderId: string) => void;
  highlightedAgentId?: string;
  enableClustering?: boolean;
}

type SelectedMarker = {
  type: 'agent' | 'cluster' | 'order';
  data: any;
  x: number;
  y: number;
} | null;


const MapView: React.FC<MapViewProps> = ({ 
  agent, 
  agents, 
  destinationAddress,
  orders,
  selectedOrderId,
  onSelectOrder,
  highlightedAgentId,
  enableClustering = false 
}) => {
  const [selectedMarker, setSelectedMarker] = useState<SelectedMarker>(null);
  const allAgents = useMemo(() => agents || (agent ? [agent] : []), [agents, agent]);
  const CLUSTER_RADIUS = 15; // Represents % distance on the mock map

  const displayedMarkers = useMemo(() => {
    const agentsWithLocation = allAgents.filter(a => a.location);

    if (!enableClustering) {
      return agentsWithLocation.map(a => ({ 
        type: 'agent' as const, 
        agent: a, 
        x: ((a.location!.lng % 1) * 80 + 10), 
        y: ((a.location!.lat % 1) * 80 + 10) 
      }));
    }

    const points = agentsWithLocation.map(a => ({
      agent: a,
      x: ((a.location!.lng % 1) * 80 + 10),
      y: ((a.location!.lat % 1) * 80 + 10),
      clustered: false,
    }));

    const clusters: { agents: Agent[], x: number, y: number }[] = [];

    for (const point of points) {
      if (point.clustered) continue;

      const currentCluster = {
        agents: [point.agent],
        x: point.x,
        y: point.y,
      };
      point.clustered = true;

      for (const otherPoint of points) {
        if (otherPoint.clustered || otherPoint.agent.id === point.agent.id) continue;

        const distance = Math.sqrt(Math.pow(currentCluster.x - otherPoint.x, 2) + Math.pow(currentCluster.y - otherPoint.y, 2));

        if (distance < CLUSTER_RADIUS) {
          currentCluster.agents.push(otherPoint.agent);
          // Update cluster center with new point
          currentCluster.x = (currentCluster.x * (currentCluster.agents.length - 1) + otherPoint.x) / currentCluster.agents.length;
          currentCluster.y = (currentCluster.y * (currentCluster.agents.length - 1) + otherPoint.y) / currentCluster.agents.length;
          otherPoint.clustered = true;
        }
      }
      clusters.push(currentCluster);
    }

    return clusters.map(cluster => {
      if (cluster.agents.length > 1) {
        return { type: 'cluster' as const, agents: cluster.agents, x: cluster.x, y: cluster.y };
      } else {
        const agent = cluster.agents[0];
        return { type: 'agent' as const, agent: agent, x: cluster.x, y: cluster.y };
      }
    });

  }, [allAgents, enableClustering]);

  const destinationMarkers = useMemo(() => {
    if (orders) {
        return orders.map((order, index) => ({
            type: 'order' as const,
            order: order,
            x: ((parseInt(order.id.slice(-4), 16) % 70) + 15),
            y: ((parseInt(order.id.slice(-2), 16) % 70) + 15),
        }));
    }
    if (destinationAddress) {
         return [{
            type: 'address' as const,
            address: destinationAddress,
            x: 80,
            y: 80,
        }];
    }
    return [];
  }, [orders, destinationAddress]);
  
  const InfoWindow = () => {
    if (!selectedMarker) return null;

    const { type, data, x, y } = selectedMarker;
    const isAgent = type === 'agent';
    const isOrder = type === 'order';
    const agentData: Agent = isAgent ? data : null;
    const orderData: Order = isOrder ? data : null;
    const clusterData: { agents: Agent[] } = type === 'cluster' ? data : null;

    const styles: React.CSSProperties = {
      position: 'absolute',
      left: `${x}%`,
      top: `${y}%`,
      transform: 'translate(-50%, -120%)',
      zIndex: 20,
    };

    return (
      <div style={styles} className="w-60 bg-white rounded-lg shadow-xl animate-slide-in-left" onClick={e => e.stopPropagation()}>
        <div className="relative p-3">
          <button 
            onClick={() => setSelectedMarker(null)} 
            className="absolute top-1 right-2 text-gray-500 hover:text-gray-800 text-xl font-bold"
            aria-label="Close"
          >
            &times;
          </button>
          
          {isOrder ? (
            <div className="space-y-2">
                <h4 className="font-bold text-gray-800 pr-4">Order #{orderData.id.slice(-6)}</h4>
                <div className="text-sm text-gray-600">
                    <p>To: <span className="font-semibold text-gray-800">{orderData.customerName}</span></p>
                    <p>Address: <span className="font-semibold text-gray-800 truncate">{orderData.deliveryAddress}</span></p>
                </div>
                <div className="border-t pt-2 mt-2">
                    <a 
                        href={`https://www.google.com/maps/dir/?api=1&origin=current+location&destination=${encodeURIComponent(orderData.deliveryAddress)}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 font-semibold hover:underline text-sm"
                    >
                        Navigate &rarr;
                    </a>
                </div>
            </div>
          ) : isAgent ? (
            <div className="space-y-2">
              <h4 className="font-bold text-gray-800 pr-4">{agentData.name}</h4>
              <div className="flex items-center text-sm">
                <span className={`w-3 h-3 rounded-full mr-2 ${agentData.isAvailable ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                <span className={`font-semibold ${agentData.isAvailable ? 'text-green-700' : 'text-gray-700'}`}>
                  {agentData.isAvailable ? 'Available' : 'On Delivery'}
                </span>
              </div>
              <div className="text-sm text-gray-600 border-t pt-2 mt-2">
                Total Commission: <span className="font-semibold text-gray-800">${agentData.commission.toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div>
              <h4 className="font-bold text-gray-800 mb-2 pr-4">{clusterData.agents.length} Agents Here</h4>
              <ul className="space-y-1 max-h-32 overflow-y-auto text-sm pr-2">
                {clusterData.agents.map((a: Agent) => (
                  <li key={a.id} className="flex items-center text-gray-700">
                     <span className={`w-2 h-2 rounded-full mr-2 shrink-0 ${a.isAvailable ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                     <span>{a.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  };

  const getAgentPin = (a: Agent, x: number, y: number) => {
    const isHighlighted = a.id === highlightedAgentId;
    
    const labelBgColor = isHighlighted ? 'bg-yellow-500' : a.isAvailable ? 'bg-blue-600' : 'bg-gray-600';
    const dotBgColor = isHighlighted ? 'bg-yellow-400' : a.isAvailable ? 'bg-blue-500' : 'bg-gray-500';
    const animation = isHighlighted ? 'animate-bounce' : a.isAvailable ? 'animate-pulse' : '';

    return (
      <button
        key={a.id}
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-1000 ease-in-out cursor-pointer"
        style={{ left: `${x}%`, top: `${y}%` }}
        title={a.name}
        onClick={(e) => { e.stopPropagation(); setSelectedMarker({ type: 'agent', data: a, x, y }); }}
      >
        <div className={`text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg z-10 ${labelBgColor}`}>{a.name.split(' ')[0]}</div>
        <div className={`w-3 h-3 ${dotBgColor} ${animation} rounded-full border-2 border-white -mt-1 shadow-md`}></div>
      </button>
    );
  };
  
  const getClusterPin = (cluster: { agents: Agent[], x: number, y: number }) => {
    const isHighlighted = cluster.agents.some(a => a.id === highlightedAgentId);
    const bgColor = isHighlighted ? 'bg-yellow-600' : 'bg-purple-600';
    const animation = isHighlighted ? 'animate-bounce' : '';
    const title = `${cluster.agents.length} agents`;

    return (
      <button
        key={`cluster-${cluster.x}-${cluster.y}`}
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center cursor-pointer"
        style={{ left: `${cluster.x}%`, top: `${cluster.y}%` }}
        title={title}
        onClick={(e) => { e.stopPropagation(); setSelectedMarker({ type: 'cluster', data: cluster, x: cluster.x, y: cluster.y }); }}
      >
        <div className={`flex items-center justify-center text-white font-bold w-10 h-10 rounded-full shadow-lg z-10 border-4 border-white ${bgColor} ${animation}`}>
          {cluster.agents.length}
        </div>
      </button>
    );
  };

  const getOrderPin = (order: Order, x: number, y: number) => {
    const isSelected = order.id === selectedOrderId;
    const bgColor = isSelected ? 'bg-yellow-500' : 'bg-red-600';
    const animation = isSelected ? 'animate-bounce' : '';

    return (
        <button
            key={order.id}
            className={`absolute transform -translate-x-1/2 -translate-y-full flex flex-col items-center transition-all duration-300 cursor-pointer z-10 ${animation}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            title={`Order #${order.id.slice(-6)}`}
            onClick={(e) => {
                e.stopPropagation();
                if (onSelectOrder) {
                    onSelectOrder(order.id);
                }
                setSelectedMarker({ type: 'order', data: order, x, y });
            }}
        >
            <div className={`text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg ${bgColor}`}>
                #{order.id.slice(-6)}
            </div>
            <div className="w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-[6px]" style={{ borderTopColor: isSelected ? '#FBBF24' : '#DC2626' }}></div>
        </button>
    );
  };

  const getDestinationPin = (address: string, x: number, y: number) => (
    <div 
      className="absolute transform -translate-x-1/2 -translate-y-full flex flex-col items-center z-10"
      style={{ left: `${x}%`, top: `${y}%` }}
      title={address}
    >
       <div className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">Destination</div>
       <div className="w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-[6px] border-t-red-600"></div>
    </div>
  );

  return (
    <div className="w-full h-full bg-gray-200 rounded-md relative overflow-hidden" onClick={() => setSelectedMarker(null)}>
      {/* Map grid lines */}
      <div className="absolute inset-0 grid grid-cols-10 grid-rows-10">
        {[...Array(100)].map((_, i) => (
          <div key={i} className="border border-gray-300/50"></div>
        ))}
      </div>
      
      {/* Info Window */}
      <InfoWindow />

      {/* Render Agent/Cluster Markers */}
      {displayedMarkers.map(marker => {
          if (marker.type === 'agent') {
              return getAgentPin(marker.agent, marker.x, marker.y);
          }
          if (marker.type === 'cluster') {
              return getClusterPin(marker);
          }
          return null;
      })}
      
      {/* Render Destination Markers */}
      {destinationMarkers.map(marker => {
          if (marker.type === 'order') {
            return getOrderPin(marker.order, marker.x, marker.y);
          }
          if (marker.type === 'address') {
            return getDestinationPin(marker.address, marker.x, marker.y);
          }
          return null;
      })}
    </div>
  );
};

export default MapView;