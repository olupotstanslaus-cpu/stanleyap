
export enum Role {
  CUSTOMER = 'CUSTOMER',
  ADMIN = 'ADMIN',
  AGENT = 'AGENT',
}

export enum Permission {
  MANAGE_USERS = 'manage_users',
  MANAGE_SETTINGS = 'manage_settings',
  MANAGE_MENU = 'manage_menu',
  VIEW_REPORTS = 'view_reports',
  MANAGE_AGENTS = 'manage_agents',
}

export interface User {
  id: string;
  name: string;
  role: Role;
  permissions: Permission[];
}

export interface Agent extends User {
  role: Role.AGENT;
  isAvailable: boolean;
  isManuallyUnavailable?: boolean;
  commission: number;
  commissionRate: number;
  location?: { lat: number; lng: number; timestamp: number };
}

export interface MenuItem {
  id:string;
  name: string;
  price: number;
  category: string;
  imageUrl?: string;
}

export enum OrderStatus {
  AWAITING_APPROVAL = 'Awaiting Approval',
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  PREPARING = 'Preparing',
  OUT_FOR_DELIVERY = 'Out for Delivery',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled',
}

export enum PaymentMethod {
  CASH_ON_DELIVERY = 'Cash on Delivery',
  MOBILE_MONEY = 'Mobile Money',
  CARD_PAYMENT = 'Card Payment',
}

export enum PaymentStatus {
  PENDING = 'Pending',
  PAID = 'Paid',
  FAILED = 'Failed',
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;

  deliveryAddress: string;
  items: { menuItemId: string; quantity: number }[];
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  agentId?: string;
  createdAt: Date;
  history: { status: OrderStatus; timestamp: Date }[];
  chatTranscript?: ChatMessage[];
  deliveryFee?: number;
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  sources?: { uri: string; title: string }[];
  isStatusUpdate?: boolean;
}

export enum ActivityType {
  ORDER_STATUS_CHANGE = 'Order Status Change',
  ORDER_CREATED = 'Order Created',
  AGENT_CREATED = 'Agent Created',
  AGENT_DELETED = 'Agent Deleted',
  AGENT_AVAILABILITY_TOGGLED = 'Agent Availability Toggled',
  AGENT_DETAILS_UPDATED = 'Agent Details Updated',
  USER_ROLE_UPDATED = 'User Role Updated',
  MENU_ITEM_ADDED = 'Menu Item Added',
  MENU_ITEM_UPDATED = 'Menu Item Updated',
  MENU_ITEM_DELETED = 'Menu Item Deleted',
  SETTINGS_UPDATED = 'Settings Updated',
  ENCRYPTION_SETTINGS_UPDATED = 'Encryption Settings Updated',
}

export interface ActivityLog {
  id: string;
  timestamp: Date;
  text: string;
  type: ActivityType;
}