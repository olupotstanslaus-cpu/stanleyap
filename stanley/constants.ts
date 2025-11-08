import { MenuItem, Agent, Role, Permission } from './types';

export const INITIAL_MENU: MenuItem[] = [
  { id: 'm1', name: 'Classic Burger', price: 12.99, category: 'Burgers', imageUrl: 'https://placehold.co/100x100/FFC107/FFFFFF/png?text=Burger' },
  { id: 'm2', name: 'Cheese Burger', price: 14.50, category: 'Burgers', imageUrl: 'https://placehold.co/100x100/FF9800/FFFFFF/png?text=Cheese+Burger' },
  { id: 'm3', name: 'Veggie Burger', price: 11.99, category: 'Burgers', imageUrl: 'https://placehold.co/100x100/4CAF50/FFFFFF/png?text=Veggie' },
  { id: 'm4', name: 'Margherita Pizza', price: 15.00, category: 'Pizzas', imageUrl: 'https://placehold.co/100x100/F44336/FFFFFF/png?text=Pizza' },
  { id: 'm5', name: 'Pepperoni Pizza', price: 17.50, category: 'Pizzas', imageUrl: 'https://placehold.co/100x100/E91E63/FFFFFF/png?text=Pepperoni' },
  { id: 'm6', name: 'Caesar Salad', price: 9.99, category: 'Salads', imageUrl: 'https://placehold.co/100x100/8BC34A/FFFFFF/png?text=Salad' },
  { id: 'm7', name: 'French Fries', price: 4.50, category: 'Sides', imageUrl: 'https://placehold.co/100x100/FFEB3B/000000/png?text=Fries' },
  { id: 'm8', name: 'Coke', price: 2.50, category: 'Drinks', imageUrl: 'https://placehold.co/100x100/795548/FFFFFF/png?text=Coke' },
  { id: 'm9', name: 'Water', price: 1.50, category: 'Drinks', imageUrl: 'https://placehold.co/100x100/2196F3/FFFFFF/png?text=Water' },
];

export const AGENTS: Agent[] = [
  { id: 'agent1', name: 'John Doe', role: Role.AGENT, isAvailable: true, commission: 0, commissionRate: 0.05, isManuallyUnavailable: false, permissions: [] },
  { id: 'agent2', name: 'Jane Smith', role: Role.AGENT, isAvailable: true, commission: 0, commissionRate: 0.05, isManuallyUnavailable: false, permissions: [] },
];