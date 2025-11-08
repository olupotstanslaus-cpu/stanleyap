

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, User, Order, OrderStatus, Agent, MenuItem, PaymentMethod, PaymentStatus } from '../types';
import { createChat, sendMessage, getGroundedResponse } from '../services/geminiService';
import { Chat, GenerateContentResponse, LiveServerMessage } from '@google/genai';
import Spinner from './common/Spinner';
import SendIcon from './icons/SendIcon';
import MicrophoneIcon from './icons/MicrophoneIcon';
import { connectLive } from '../services/geminiService';
import { decode, decodeAudioData, createBlob, encode, formatWhatsAppLink, calculateDeliveryFee } from '../utils/helpers';
import Modal from './common/Modal';
import Button from './common/Button';
import PhoneIcon from './icons/PhoneIcon';
import PencilIcon from './icons/PencilIcon';
import WhatsAppIcon from './icons/WhatsAppIcon';
import MapView from './MapView';
import SunIcon from './icons/SunIcon';
import MoonIcon from './icons/MoonIcon';

interface ChatInterfaceProps {
  user: User;
  orders: Order[];
  agents: Agent[];
  menuItems: MenuItem[];
  onPlaceOrder: (orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'history' | 'chatTranscript' | 'paymentStatus' | 'agentId'>) => string;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onUpdatePaymentStatus: (orderId: string, newStatus: PaymentStatus) => void;
  isCallSupportEnabled: boolean;
  chatHistory: ChatMessage[];
  onChatHistoryChange: (newHistory: ChatMessage[]) => void;
  whatsAppNumber: string;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  user, orders, agents, menuItems, onPlaceOrder, onUpdateOrderStatus, onUpdatePaymentStatus, isCallSupportEnabled,
  chatHistory, onChatHistoryChange, whatsAppNumber, isDarkMode, onToggleDarkMode
}) => {
  const [chat, setChat] = useState<Chat | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showCallConfirmation, setShowCallConfirmation] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [pendingCancellation, setPendingCancellation] = useState<Order | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [editedText, setEditedText] = useState('');
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [pendingCardPaymentOrderId, setPendingCardPaymentOrderId] = useState<string | null>(null);
  const [, forceUpdate] = useState({});

  const prevOrdersRef = useRef<Order[]>([]);
  
  const committedInputRef = useRef('');
  const liveTranscriptRef = useRef('');

  useEffect(() => {
    if (pendingCardPaymentOrderId) {
        const orderForPayment = orders.find(o => o.id === pendingCardPaymentOrderId);
        if (orderForPayment) {
            setPaymentOrder(orderForPayment);
            setPendingCardPaymentOrderId(null);
        }
    }
  }, [orders, pendingCardPaymentOrderId]);

  useEffect(() => {
    const customerOrders = orders.filter(o => o.customerName === user.name);
    const prevCustomerOrders = prevOrdersRef.current.filter(o => o.customerName === user.name);
  
    const newNotifications: ChatMessage[] = [];

    customerOrders.forEach(order => {
      const prevOrder = prevCustomerOrders.find(po => po.id === order.id);
      if (prevOrder && prevOrder.status !== order.status) {
        let notificationText = '';
        let isSimpleUpdate = true;

        switch(order.status) {
            case OrderStatus.CONFIRMED:
                const whatsappLink = formatWhatsAppLink(order.customerPhone, `Hi ${order.customerName}, your order #${order.id.slice(-6)} is confirmed! We're now preparing your meal.`);
                notificationText = `Great news! Your order #${order.id.slice(-6)} has been **confirmed** and is now being prepared. [Chat with us on WhatsApp](${whatsappLink}) if you have any questions.`;
                break;
            case OrderStatus.OUT_FOR_DELIVERY:
                 notificationText = `Your order #${order.id.slice(-6)} is **out for delivery**!`;
                 isSimpleUpdate = false; // special handling for tracking button
                 break;
            case OrderStatus.PENDING:
                notificationText = `Your order #${order.id.slice(-6)} has been approved and is **pending** preparation.`;
                break;
            case OrderStatus.CANCELLED:
                notificationText = `We're sorry, but your order #${order.id.slice(-6)} has been **cancelled**. Please contact support if you have questions.`;
                break;
        }
          
        if (notificationText) {
          const notificationMessageId = `notif-${order.id}-${order.status}`;
          if (!chatHistory.some(m => m.id === notificationMessageId)) {
            const notificationMessage: ChatMessage = {
              id: notificationMessageId,
              text: notificationText,
              sender: 'bot',
              isStatusUpdate: true,
            };
            newNotifications.push(notificationMessage);
          }
        }
      }
    });
  
    if (newNotifications.length > 0) {
      onChatHistoryChange([...chatHistory, ...newNotifications]);
    }

    prevOrdersRef.current = orders;
  }, [orders, user.name, chatHistory, onChatHistoryChange]);


  const sessionPromiseRef = useRef<ReturnType<typeof connectLive> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isLoading]);

  useEffect(() => {
    if (menuItems.length > 0 && !chat) {
        setChat(createChat(menuItems));
        if (chatHistory.length === 0) {
            onChatHistoryChange([
                { id: '1', text: "Hello! Welcome to Stanley's Cafeteria. How can I help you today? You can ask to see the menu, place an order, view your order history, or track an order (e.g., 'track my order #ord12345').", sender: 'bot' }
            ]);
        }
    }
  }, [menuItems, chat, chatHistory, onChatHistoryChange]);
  
  const handleEditClick = (message: ChatMessage) => {
    setEditingMessage(message);
    setEditedText(message.text);
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditedText('');
  };

  const handleSaveEdit = async () => {
    if (!editingMessage || !editedText.trim()) return;
    const messageIndex = chatHistory.findIndex(m => m.id === editingMessage.id);
    if (messageIndex === -1) return;
    const updatedMessage: ChatMessage = { ...editingMessage, text: editedText };
    const newMessagesHistory = [...chatHistory.slice(0, messageIndex), updatedMessage];
    onChatHistoryChange(newMessagesHistory);
    const textToProcess = editedText;
    setEditingMessage(null);
    setEditedText('');
    await processBotResponse(textToProcess);
  };

  const getEstimatedDeliveryTime = (order: Order): string => {
    switch (order.status) {
      case OrderStatus.AWAITING_APPROVAL: return 'Your order is awaiting approval. We will notify you once it is confirmed.';
      case OrderStatus.PENDING: return 'Estimated delivery in 35-45 minutes once confirmed.';
      case OrderStatus.CONFIRMED: return 'Estimated delivery in 30-40 minutes.';
      case OrderStatus.PREPARING: return 'Our chefs are preparing your order! Estimated delivery in 20-30 minutes.';
      case OrderStatus.OUT_FOR_DELIVERY:
        const agent = agents.find(a => a.id === order.agentId);
        const agentName = agent ? agent.name : 'our delivery agent';
        return `Your order is with ${agentName} and should arrive in 10-15 minutes.`;
      case OrderStatus.DELIVERED: return 'Your order has been delivered.';
      case OrderStatus.CANCELLED: return 'This order was cancelled.';
      default: return 'Estimating delivery time...';
    }
  };

  const formatRelativeTime = (date: Date): string => {
    const now = new Date();
    const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
    const minutes = Math.round(seconds / 60);
    const hours = Math.round(minutes / 60);
    const days = Math.round(hours / 24);
    if (seconds < 5) return "just now";
    if (seconds < 60) return `${seconds} seconds ago`;
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };
  
  const handleSend = async () => {
    if (!input.trim()) return;
    const currentInput = input;
    setInput('');
    const userMessage: ChatMessage = { id: Date.now().toString(), text: currentInput, sender: 'user' };
    onChatHistoryChange([...chatHistory, userMessage]);
    await processBotResponse(currentInput);
  }

  const processBotResponse = async (prompt: string, toolResponse?: any) => {
    if (pendingCancellation) {
        if (prompt.toLowerCase().trim() === 'yes') {
            onUpdateOrderStatus(pendingCancellation.id, OrderStatus.CANCELLED);
            const botMessage: ChatMessage = { id: Date.now().toString() + '-bot', text: `Your order #${pendingCancellation.id.slice(-6)} has been successfully cancelled.`, sender: 'bot' };
            onChatHistoryChange([...chatHistory, botMessage]);
        } else {
            const botMessage: ChatMessage = { id: Date.now().toString() + '-bot', text: `Cancellation aborted. Your order #${pendingCancellation.id.slice(-6)} is still active.`, sender: 'bot' };
            onChatHistoryChange([...chatHistory, botMessage]);
        }
        setPendingCancellation(null);
        return;
    }

    const trackOrderRegex = /track(?: my)? order #?([a-zA-Z0-9]+)/i;
    const trackMatch = prompt.match(trackOrderRegex);
    if (trackMatch) {
        const orderIdSuffix = trackMatch[1];
        const order = orders.find(o => o.id.toLowerCase().endsWith(orderIdSuffix.toLowerCase()));
        let botMessageText: string;
        if (order) {
            const estimatedTime = getEstimatedDeliveryTime(order);
            const formattedHistory = order.history.slice().reverse().map(h => `- **${h.status}** (${formatRelativeTime(h.timestamp)})`).join('\n');
            botMessageText = `I found your order! The status for order #${order.id.slice(-6)} is currently: **${order.status}**. ${estimatedTime}\n\nHere's the order's history:\n${formattedHistory}`;
            
            const botMessage: ChatMessage = { 
                id: Date.now().toString() + '-bot', 
                text: botMessageText, 
                sender: 'bot',
                isStatusUpdate: order.status === OrderStatus.OUT_FOR_DELIVERY 
            };
            onChatHistoryChange([...chatHistory, botMessage]);
        } else {
            botMessageText = `Sorry, I couldn't find an order with the ID ending in "${orderIdSuffix}". Please double-check the ID and try again.`;
            const botMessage: ChatMessage = { id: Date.now().toString() + '-bot', text: botMessageText, sender: 'bot' };
            onChatHistoryChange([...chatHistory, botMessage]);
        }
        return;
    }
    
    const cancelOrderRegex = /cancel(?: my)? order #?([a-zA-Z0-9]+)/i;
    const cancelMatch = prompt.match(cancelOrderRegex);
    if (cancelMatch) {
      const orderIdSuffix = cancelMatch[1];
      const order = orders.find(o => o.id.toLowerCase().endsWith(orderIdSuffix.toLowerCase()));
      let botMessageText: string;
      if (!order) {
        botMessageText = `Sorry, I couldn't find an order with the ID ending in "${orderIdSuffix}".`;
      } else if ([OrderStatus.AWAITING_APPROVAL, OrderStatus.PENDING, OrderStatus.CONFIRMED].includes(order.status)) {
        setPendingCancellation(order);
        botMessageText = `Are you sure you want to cancel order #${order.id.slice(-6)}? Please respond with 'yes' to confirm.`;
      } else if (order.status === OrderStatus.CANCELLED) {
        botMessageText = `Your order #${order.id.slice(-6)} has already been cancelled.`;
      } else {
        botMessageText = `Sorry, your order is already in progress (Status: ${order.status}) and cannot be cancelled.`;
      }
      const botMessage: ChatMessage = { id: Date.now().toString() + '-bot', text: botMessageText, sender: 'bot' };
      onChatHistoryChange([...chatHistory, botMessage]);
      return;
    }

    const historyRegex = /(?:show |view )?(?:my |my past )?order history|past orders|my orders/i;
    const historyMatch = prompt.match(historyRegex);
    if (historyMatch) {
      const customerOrders = orders.filter(o => o.customerName === user.name);
      let botMessageText: string;
      if (customerOrders.length > 0) {
        const formattedOrders = customerOrders
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map(order => {
            const subtotal = order.total - (order.deliveryFee || 0);
            return `**Order #${order.id.slice(-6)}** - ${order.createdAt.toLocaleDateString()}\n` +
                   `*   Status: **${order.status}**\n` +
                   `*   Subtotal: $${subtotal.toFixed(2)}\n` +
                   `*   Delivery Fee: $${(order.deliveryFee || 0).toFixed(2)}\n` +
                   `*   **Total: $${order.total.toFixed(2)}**\n` +
                   `*   Payment: ${order.paymentMethod} (${order.paymentStatus})`;
          }).join('\n\n---\n\n');
        
        botMessageText = `Here is your order history:\n\n${formattedOrders}`;
      } else {
        botMessageText = "It looks like you haven't placed any orders with us yet.";
      }
      const botMessage: ChatMessage = { id: Date.now().toString() + '-bot', text: botMessageText, sender: 'bot' };
      onChatHistoryChange([...chatHistory, botMessage]);
      return;
    }

    if (!chat) return;
    setIsLoading(true);

    try {
        let response: GenerateContentResponse;
        if (toolResponse) {
             response = await sendMessage(chat, '', [toolResponse]);
        } else if (prompt.toLowerCase().includes('near') || prompt.toLowerCase().includes('find')) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                const { latitude, longitude } = position.coords;
                response = await getGroundedResponse(prompt, true, {latitude, longitude});
                processApiResponse(response);
            }, async () => {
                response = await getGroundedResponse(prompt, false);
                processApiResponse(response);
            });
            return; 
        } else if (prompt.toLowerCase().startsWith('search for') || prompt.toLowerCase().startsWith('who is')) {
            response = await getGroundedResponse(prompt, false);
        } else {
            response = await sendMessage(chat, prompt);
        }
        processApiResponse(response);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: ChatMessage = { id: Date.now().toString(), text: 'Sorry, I encountered an error. Please try again.', sender: 'bot' };
      onChatHistoryChange([...chatHistory, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const processApiResponse = (response: GenerateContentResponse) => {
    if (response.functionCalls) {
        const fc = response.functionCalls[0];

        if (fc.name === 'getDeliveryFee') {
            const { deliveryAddress } = fc.args as { deliveryAddress: string };
            const fee = calculateDeliveryFee(deliveryAddress);
            const toolResponse = { toolResponse: { name: 'getDeliveryFee', id: fc.id, response: { result: { fee } } } };
            processBotResponse('', toolResponse);
            return;
        }

        if (fc.name === 'placeOrder') {
            const args = fc.args as { customerName: string; customerPhone: string; deliveryAddress: string; items: { itemName: string; quantity: number }[]; paymentMethod: PaymentMethod; deliveryFee: number };
            const { customerName, customerPhone, deliveryAddress, items, paymentMethod, deliveryFee } = args;
            const parsedItems = items.map((item: any) => {
                const menuItem = menuItems.find(m => m.name.toLowerCase() === item.itemName.toLowerCase());
                return { menuItemId: menuItem?.id, quantity: item.quantity, price: menuItem?.price };
            }).filter((item: any) => item.menuItemId);

            if (parsedItems.length !== items.length) {
                const toolResponse = { toolResponse: { name: 'placeOrder', id: fc.id, response: { result: "Error: One or more items were not found on the menu. Please list the invalid items to the user and ask them to order again." } } };
                processBotResponse('', toolResponse);
                return;
            }
            const itemsTotal = parsedItems.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);
            const total = itemsTotal + deliveryFee;
            const newOrderId = onPlaceOrder({ customerName, customerPhone, deliveryAddress, items: parsedItems.map(({menuItemId, quantity}: any) => ({menuItemId, quantity})), total, paymentMethod, deliveryFee });
            
            if (paymentMethod === PaymentMethod.CARD_PAYMENT) {
                setPendingCardPaymentOrderId(newOrderId);
            }

            const toolResponsePart = { toolResponse: { name: 'placeOrder', id: fc.id, response: { result: `Success! The order was placed with ID #${newOrderId.slice(-6)}. Inform the user that their order is awaiting approval.` } } };
            processBotResponse('', toolResponsePart);
        }
        return; 
    }
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources = groundingChunks?.map((chunk: any) => ({ uri: chunk.web?.uri || chunk.maps?.uri, title: chunk.web?.title || chunk.maps?.title })).filter((s: any) => s.uri);
    const botMessage: ChatMessage = { id: Date.now().toString() + '-bot', text: response.text.trim(), sender: 'bot', sources: sources?.length > 0 ? sources : undefined };
    onChatHistoryChange([...chatHistory, botMessage]);
  };
  
  const stopListening = () => {
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => session.close());
        sessionPromiseRef.current = null;
    }
    if(mediaStreamRef.current) { mediaStreamRef.current.getTracks().forEach(track => track.stop()); mediaStreamRef.current = null; }
    if(scriptProcessorRef.current) { scriptProcessorRef.current.disconnect(); scriptProcessorRef.current = null; }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') { audioContextRef.current.close(); audioContextRef.current = null; }
    // The onclose callback will handle merging text and setting isListening to false
  };

  const handleMicClick = async () => {
    if (isListening) {
      stopListening();
    } else {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        committedInputRef.current = input; // Save current input
        liveTranscriptRef.current = ''; // Reset live part
        setIsListening(true);
        startLiveSession();
      } catch (err) { console.error("Microphone access denied:", err); alert("Please allow microphone access to use this feature."); }
    }
  };

  const startLiveSession = async () => {
    if(!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') { outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 }); }
    const outputNode = outputAudioContextRef.current.createGain();
    outputNode.connect(outputAudioContextRef.current.destination);

    const callbacks = {
        onopen: async () => {
            console.log('Live session opened.');
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;
            const source = audioContextRef.current.createMediaStreamSource(stream);
            scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                const pcmBlob = createBlob(inputData);
                if (sessionPromiseRef.current) { sessionPromiseRef.current.then((session) => { session.sendRealtimeInput({ media: pcmBlob }); }); }
            };
            source.connect(scriptProcessorRef.current);
            scriptProcessorRef.current.connect(audioContextRef.current.destination);
        },
        onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription?.text) {
                const botMessage: ChatMessage = { id: Date.now().toString() + '-bot-transcript', text: message.serverContent.outputTranscription.text, sender: 'bot' };
                onChatHistoryChange([...chatHistory, botMessage]);
            }
            if (message.serverContent?.inputTranscription?.text) {
                liveTranscriptRef.current += message.serverContent.inputTranscription.text;
                forceUpdate({});
            }
             if (message.serverContent?.turnComplete) {
                liveTranscriptRef.current = liveTranscriptRef.current.trim() + ' ';
                forceUpdate({});
            }
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current, 24000, 1);
                const source = outputAudioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputNode);
                source.addEventListener('ended', () => { sourcesRef.current.delete(source); });
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                sourcesRef.current.add(source);
            }
        },
        onerror: (e: ErrorEvent) => {
            console.error('Live session error:', e)
            setIsListening(false);
            const finalTranscript = (committedInputRef.current + ' ' + liveTranscriptRef.current).trim();
            setInput(finalTranscript);
            liveTranscriptRef.current = '';
            committedInputRef.current = '';
        },
        onclose: (e: CloseEvent) => {
            console.log('Live session closed.');
            setIsListening(false);
            const finalTranscript = (committedInputRef.current + ' ' + liveTranscriptRef.current).trim();
            setInput(finalTranscript);
            liveTranscriptRef.current = '';
            committedInputRef.current = '';
        },
    };
    sessionPromiseRef.current = connectLive(callbacks, menuItems);
  };
  
  const handleConfirmCall = () => {
    setShowCallConfirmation(false);
    const phoneLink = `tel:${whatsAppNumber.replace(/\D/g, '')}`;
    window.location.href = phoneLink;
  };

  const handleOpenCallModal = () => {
    setShowCallConfirmation(true);
  };
  
  const handlePaymentSubmit = () => {
    if (!paymentOrder) return;

    setIsLoading(true);
    // Simulate API call to payment gateway
    setTimeout(() => {
        onUpdatePaymentStatus(paymentOrder.id, PaymentStatus.PAID);
        
        const successMessage: ChatMessage = {
            id: Date.now().toString(),
            text: `Payment of $${paymentOrder.total.toFixed(2)} for order #${paymentOrder.id.slice(-6)} was successful!`,
            sender: 'bot'
        };
        onChatHistoryChange([...chatHistory, successMessage]);

        setPaymentOrder(null);
        setIsLoading(false);
    }, 1500);
  };

  const renderMessageContent = (msg: ChatMessage) => {
    // Check for menu listing
    const menuRegex = /the menu is/i;
    if (msg.sender === 'bot' && menuRegex.test(msg.text)) {
      const mentionedItems = menuItems.filter(item => msg.text.includes(item.name));
      if (mentionedItems.length > 0) {
        const itemsByCategory = mentionedItems.reduce((acc, item) => {
          if (!acc[item.category]) acc[item.category] = [];
          acc[item.category].push(item);
          return acc;
        }, {} as Record<string, MenuItem[]>);

        return (
          <div className="space-y-4">
            <p className="mb-2 text-gray-800 dark:text-gray-200">Of course! Here's our menu:</p>
            {Object.entries(itemsByCategory).map(([category, items]) => (
              <div key={category}>
                <h3 className="font-bold text-lg mb-2 text-gray-900 dark:text-gray-100 border-b pb-1">{category}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {items.map(item => (
                    <div key={item.id} className="flex items-center space-x-3 bg-gray-50 dark:bg-gray-600 p-2 rounded-lg">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt={item.name} className="w-16 h-16 object-cover rounded-md flex-shrink-0" />
                      )}
                      <div className="flex-grow">
                        <p className="font-semibold text-gray-800 dark:text-gray-200">{item.name}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">${item.price.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        );
      }
    }
    
    // Check for order summary
    const summaryRegex = /subtotal is \$([\d.]+).*delivery fee is \$([\d.]+).*total of \$([\d.]+)/i;
    const summaryMatch = msg.text.match(summaryRegex);

    if (msg.sender === 'bot' && summaryMatch) {
      const [, subtotal, fee, total] = summaryMatch;
      // Extract the confirmation question part that comes after the summary
      const confirmationQuestion = msg.text.substring(summaryMatch[0].length).trim();
      return (
        <div className="space-y-2">
          <p className="text-gray-800 dark:text-gray-200">Please confirm your order details:</p>
          <div className="p-3 bg-gray-50 dark:bg-gray-600 rounded-lg border dark:border-gray-500">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span className="font-semibold">${parseFloat(subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Delivery Fee</span>
              <span className="font-semibold">${parseFloat(fee).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t dark:border-gray-500">
              <span>Total</span>
              <span>${parseFloat(total).toFixed(2)}</span>
            </div>
          </div>
          {confirmationQuestion && <p className="text-gray-800 dark:text-gray-200 pt-2">{confirmationQuestion}</p>}
        </div>
      );
    }

    const order = orders.find(o => msg.text.includes(o.id.slice(-6)) && o.status === OrderStatus.OUT_FOR_DELIVERY);

    // Regex to find markdown-style links
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts = msg.text.split(linkRegex);

    return (
        <>
            <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
              {parts.map((part, index) => {
                if (index % 3 === 1) { // This is the link text
                  const href = parts[index + 1];
                  return <a key={index} href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">{part}</a>;
                } else if (index % 3 === 0) { // This is regular text
                  return <span key={index} dangerouslySetInnerHTML={{ __html: part.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />;
                }
                return null;
              })}
            </p>
            {msg.isStatusUpdate && order && (
                <div className="mt-3">
                    <Button onClick={() => setTrackingOrder(order)}>
                        Track Live Location
                    </Button>
                </div>
            )}
        </>
    );
  };

  const activeOrders = orders.filter(o => 
      o.customerName === user.name && 
      ![OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(o.status)
  );

  let whatsAppMessage = "Hello Stanley's Cafeteria!";
  if (activeOrders.length > 0) {
      const orderIds = activeOrders.map(o => `#${o.id.slice(-6)}`).join(', ');
      whatsAppMessage = `Hello Stanley's Cafeteria, I have a question about my current order(s): ${orderIds}.`;
  }

  const whatsAppLink = formatWhatsAppLink(whatsAppNumber, whatsAppMessage);
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(whatsAppLink)}`;

  const currentInputValue = isListening ? (committedInputRef.current + ' ' + liveTranscriptRef.current).trim() : input;

  return (
    <div className={`flex flex-col h-screen bg-gray-100 ${isDarkMode ? 'dark' : ''}`}>
      <header className="bg-green-600 dark:bg-gray-800 text-white p-4 shadow-md grid grid-cols-3 items-center z-10">
        <div className="col-span-1">
          <h1 className="text-xl font-bold">Stanley's Cafeteria Chat</h1>
        </div>
        <div className="col-span-1 flex justify-center space-x-2">
          {isCallSupportEnabled && (
            <button onClick={handleOpenCallModal} className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-white bg-opacity-20 dark:bg-gray-700 text-white font-semibold hover:bg-opacity-30 dark:hover:bg-gray-600 transition-colors duration-200 text-sm" aria-label="Call customer support">
              <PhoneIcon className="w-5 h-5" />
              <span>Call Support</span>
            </button>
          )}
          <button onClick={() => setIsWhatsAppModalOpen(true)} className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-white bg-opacity-20 dark:bg-gray-700 text-white font-semibold hover:bg-opacity-30 dark:hover:bg-gray-600 transition-colors duration-200 text-sm" aria-label="Chat on WhatsApp">
              <WhatsAppIcon className="w-5 h-5" />
              <span>WhatsApp Us</span>
          </button>
        </div>
        <div className="col-span-1 flex justify-end">
          <button onClick={onToggleDarkMode} className="p-2 rounded-full bg-white bg-opacity-20 dark:bg-gray-700 text-white hover:bg-opacity-30 dark:hover:bg-gray-600 transition-colors duration-200" aria-label="Toggle dark mode">
            {isDarkMode ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
          </button>
        </div>
      </header>
      <div className="flex-1 p-4 overflow-y-auto bg-gray-100 dark:bg-gray-900">
        <div className="space-y-4">
          {chatHistory.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {editingMessage?.id === msg.id ? (
                 <div className="w-full max-w-lg p-2">
                    <textarea value={editedText} onChange={(e) => setEditedText(e.target.value)} className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" rows={3} />
                    <div className="flex justify-end space-x-2 mt-2">
                      <Button variant="secondary" onClick={handleCancelEdit}>Cancel</Button>
                      <Button onClick={handleSaveEdit} disabled={!editedText.trim()}>Save & Resend</Button>
                    </div>
                  </div>
              ) : (
                <div className={`relative group max-w-xs md:max-w-md lg:max-w-lg px-4 py-3 rounded-2xl shadow ${msg.sender === 'user' ? 'bg-green-200 dark:bg-green-800 animate-slide-in-right' : 'bg-white dark:bg-gray-700 animate-slide-in-left'}`}>
                  {msg.sender === 'user' && !isLoading && (
                     <button onClick={() => handleEditClick(msg)} className="absolute -left-8 top-1/2 -translate-y-1/2 p-1 rounded-full bg-gray-200 text-gray-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity dark:bg-gray-600 dark:text-gray-300" aria-label="Edit message">
                       <PencilIcon className="w-4 h-4" />
                     </button>
                  )}
                  {renderMessageContent(msg)}
                  {msg.isStatusUpdate && !msg.text.includes("WhatsApp") && (
                    <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                      <span>Order status updated.</span>
                    </div>
                  )}
                  {msg.sources && (
                      <div className="mt-2 border-t border-gray-200 dark:border-gray-600 pt-2">
                          <h4 className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Sources:</h4>
                          <ul className="space-y-1">
                              {msg.sources.map((source, index) => (
                                  <li key={index} className="text-xs flex items-start">
                                      <span className="text-gray-500 dark:text-gray-400 mr-1.5 shrink-0">{index + 1}.</span>
                                      <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline truncate">
                                          {source.title || source.uri}
                                      </a>
                                  </li>
                              ))}
                          </ul>
                      </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-xs px-4 py-2 rounded-2xl shadow bg-white dark:bg-gray-700 flex items-center space-x-2 animate-slide-in-left">
                <Spinner size="sm" />
                <span className="text-gray-500 dark:text-gray-400 text-sm">Typing...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <footer className="bg-white dark:bg-gray-800 p-4 border-t dark:border-gray-700 z-10">
        <div className="flex items-center space-x-2">
            <button onClick={handleMicClick} className={`p-2 rounded-full transition-colors ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-200 text-gray-600 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500'}`}>
                <MicrophoneIcon className="w-6 h-6"/>
            </button>
            <input 
              type="text" 
              value={currentInputValue} 
              onChange={(e) => {
                if (isListening) {
                    stopListening();
                }
                setInput(e.target.value);
              }} 
              onKeyPress={(e) => e.key === 'Enter' && handleSend()} 
              placeholder={isListening ? "Listening..." : "Type a message..."} 
              className="flex-1 p-3 border rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400 dark:focus:ring-green-600" 
              disabled={isLoading} />
            <button onClick={handleSend} disabled={isLoading || !input.trim() || isListening} className="bg-green-600 text-white p-3 rounded-full hover:bg-green-700 disabled:bg-green-300 disabled:cursor-not-allowed dark:bg-green-700 dark:hover:bg-green-600 dark:disabled:bg-green-800">
                <SendIcon className="w-6 h-6"/>
            </button>
        </div>
      </footer>

      <Modal isOpen={showCallConfirmation} onClose={() => setShowCallConfirmation(false)} title="Request a Call">
        <div>
          <p className="text-gray-700 dark:text-gray-300 mb-6">This will open your device's phone application to call our support line at {whatsAppNumber}.</p>
          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setShowCallConfirmation(false)}>Cancel</Button>
            <Button onClick={handleConfirmCall}>Call Now</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={isWhatsAppModalOpen} onClose={() => setIsWhatsAppModalOpen(false)} title="Chat with us on WhatsApp">
        <div className="flex flex-col items-center text-center p-4">
            <p className="text-gray-600 dark:text-gray-300 mb-4">Scan the QR code with your phone's camera or click the button below to start a chat with us on WhatsApp.</p>
            <img 
              src={qrCodeUrl} 
              alt="WhatsApp QR Code"
              className="w-48 h-48 rounded-lg shadow-md"
            />
            <a 
              href={whatsAppLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center"
            >
              <Button>
                <WhatsAppIcon className="w-5 h-5 mr-2" />
                Open WhatsApp
              </Button>
            </a>
          </div>
      </Modal>

       <Modal isOpen={!!paymentOrder} onClose={() => setPaymentOrder(null)} title={`Payment for Order #${paymentOrder?.id.slice(-6)}`}>
        {paymentOrder && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border dark:border-gray-600 text-center">
                <p className="text-lg text-gray-600 dark:text-gray-300">Total Amount</p>
                <p className="text-4xl font-bold text-gray-900 dark:text-white">${paymentOrder.total.toFixed(2)}</p>
            </div>
            <div className="space-y-3">
                <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Card Number</label><input type="text" placeholder="**** **** **** 1234" className="mt-1 block w-full p-2 border border-gray-300 rounded-md dark:bg-gray-600 dark:border-gray-500 dark:text-white" /></div>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Expiry Date</label><input type="text" placeholder="MM/YY" className="mt-1 block w-full p-2 border border-gray-300 rounded-md dark:bg-gray-600 dark:border-gray-500 dark:text-white" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300">CVC</label><input type="text" placeholder="123" className="mt-1 block w-full p-2 border border-gray-300 rounded-md dark:bg-gray-600 dark:border-gray-500 dark:text-white" /></div>
                </div>
            </div>
             <div className="flex justify-end space-x-2 pt-2 border-t dark:border-gray-600 mt-4">
                <Button variant="secondary" onClick={() => setPaymentOrder(null)}>Cancel Payment</Button>
                <Button onClick={handlePaymentSubmit} disabled={isLoading}>
                    {isLoading ? <Spinner size="sm"/> : 'Pay Now'}
                </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={!!trackingOrder} onClose={() => setTrackingOrder(null)} title={`Tracking Order #${trackingOrder?.id.slice(-6)}`}>
        {trackingOrder && (
          <MapView 
            agent={agents.find(a => a.id === trackingOrder.agentId)}
            destinationAddress={trackingOrder.deliveryAddress}
          />
        )}
      </Modal>
    </div>
  );
};

export default ChatInterface;
