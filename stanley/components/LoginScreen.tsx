import React from 'react';
import { User, Role, Agent } from '../types';
import Button from './common/Button';
import { formatWhatsAppLink } from '../utils/helpers';

interface LoginScreenProps {
  onLogin: (user: User) => void;
  agents: Agent[];
  whatsAppNumber: string;
  logoUrl: string | null;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, agents, whatsAppNumber, logoUrl }) => {
  // FIX: Added missing 'permissions' property to satisfy the User type.
  const adminUser: User = { id: 'admin', name: 'Admin', role: Role.ADMIN, permissions: [] };
  // FIX: Added missing 'permissions' property to satisfy the User type.
  const customerUser: User = { id: 'customer1', name: 'Customer', role: Role.CUSTOMER, permissions: [] };
  
  const whatsAppLink = formatWhatsAppLink(whatsAppNumber, "Hello Stanley's Cafeteria");
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(whatsAppLink)}`;

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 space-y-6">
        <div className="text-center">
          {logoUrl ? (
            <img src={logoUrl} alt="Company Logo" className="mx-auto h-16 w-auto" />
          ) : (
            <h1 className="text-4xl font-bold text-gray-800">Stanley's Cafeteria</h1>
          )}
          <p className="text-gray-500 mt-2">Welcome! Please select your role.</p>
        </div>
        
        <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700 border-b pb-2">Log in as...</h2>
            
            <Button onClick={() => onLogin(customerUser)} className="w-full justify-center">
              Customer
            </Button>
            
            <Button onClick={() => onLogin(adminUser)} variant="secondary" className="w-full justify-center">
              Admin
            </Button>

            <div className="space-y-2 pt-4">
                <h3 className="text-md font-semibold text-gray-600">Delivery Agent</h3>
                {agents.map((agent) => (
                    <Button key={agent.id} onClick={() => onLogin(agent)} variant="secondary" className="w-full justify-center">
                        {agent.name}
                    </Button>
                ))}
            </div>
        </div>

        <div className="text-center pt-4 border-t mt-6">
            <h3 className="text-md font-semibold text-gray-600 mb-4">Or connect on WhatsApp</h3>
            <div className="flex justify-center">
                <img 
                    src={qrCodeUrl} 
                    alt="WhatsApp QR Code"
                    className="w-40 h-40"
                />
            </div>
            <p className="text-xs text-gray-500 mt-2">Scan this code to chat with us on WhatsApp.</p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;