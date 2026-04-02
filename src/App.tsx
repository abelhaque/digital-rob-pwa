// Digital Rob PWA - Main Application
import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Mic, 
  Send, 
  Trash2, 
  Phone, 
  Wifi, 
  WifiOff, 
  RefreshCw,
  Volume2,
  VolumeX,
  AlertCircle,
  Settings
} from 'lucide-react';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useOfflineQueue } from '@/hooks/useOfflineQueue';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { 
  saveMessage, 
  sendChatMessage, 
  checkConnection,
  isSupabaseConfigured
} from '@/lib/supabase';
import './App.css';

// Rob's contact info from environment
const ROB_FACETIME_NUMBER = import.meta.env.VITE_ROB_FACETIME_NUMBER || '+447700900123';

// Demo responses for when Supabase is not configured
const DEMO_RESPONSES: Record<string, string> = {
  wifi: `WiFi Password: YIH2024!

1. Open Settings > WiFi
2. Select "YIH-Staff"
3. Enter: YIH2024!
4. Tap Join

If this does not work, let me know, or call Rob if it is an emergency.`,

  open: `Opening Checklist:

1. Turn on lights
2. Start iPad (Digital Rob)
3. Check till has float
4. Unlock front door

If this does not work, let me know, or call Rob if it is an emergency.`,

  close: `Closing Checklist:

1. Lock front door
2. Count till
3. Turn off lights
4. Leave iPad charging

If this does not work, let me know, or call Rob if it is an emergency.`,

  till: `Till Help:

- Float: £150
- Receipt paper in drawer below
- If stuck: Press the red button on side
- For refunds: Call Rob

If this does not work, let me know, or call Rob if it is an emergency.`,

  card: `Card Machine:

1. Check it is plugged in
2. Wait for green light
3. If frozen: Unplug for 10 seconds
4. Plug back in and wait

If this does not work, let me know, or call Rob if it is an emergency.`,

  rob: `Contact Rob:

Emergency FaceTime: Tap the red button at top

Phone: 07700 900123

If this does not work, let me know, or call Rob if it is an emergency.`,

  return: `Returns:

1. Check receipt is within 28 days
2. Item must have tags
3. Call Rob to process refund
4. Do not use till for refunds

If this does not work, let me know, or call Rob if it is an emergency.`,

  delivery: `Deliveries:

1. Check items match invoice
2. Sign if correct
3. Put stock away immediately
4. Tell Rob what arrived

If this does not work, let me know, or call Rob if it is an emergency.`
};

function getDemoResponse(question: string): string {
  const q = question.toLowerCase();
  
  if (q.includes('wifi') || q.includes('internet') || q.includes('password') || q.includes('network')) {
    return DEMO_RESPONSES.wifi;
  }
  if (q.includes('open') && (q.includes('shop') || q.includes('store') || q.includes('morning'))) {
    return DEMO_RESPONSES.open;
  }
  if (q.includes('close') && (q.includes('shop') || q.includes('store') || q.includes('night'))) {
    return DEMO_RESPONSES.close;
  }
  if (q.includes('till') || q.includes('register') || q.includes('cash') || q.includes('float')) {
    return DEMO_RESPONSES.till;
  }
  if (q.includes('card') || q.includes('machine') || q.includes('payment') || q.includes('reader')) {
    return DEMO_RESPONSES.card;
  }
  if (q.includes('rob') && (q.includes('phone') || q.includes('call') || q.includes('contact') || q.includes('number'))) {
    return DEMO_RESPONSES.rob;
  }
  if (q.includes('return') || q.includes('refund') || q.includes('exchange')) {
    return DEMO_RESPONSES.return;
  }
  if (q.includes('delivery') || q.includes('stock') || q.includes('order') || q.includes('parcel')) {
    return DEMO_RESPONSES.delivery;
  }
  
  return `I am sorry, I do not have an answer for that right now.

Please call Rob using the red button at the top if you need help.

If this does not work, let me know, or call Rob if it is an emergency.`;
}

function App() {
  // State
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline' | 'checking'>('checking');
  const [showVoiceMode, setShowVoiceMode] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Custom hooks
  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: isVoiceSupported,
    error: voiceError
  } = useSpeechRecognition();
  
  const {
    messages,
    queuedMessages,
    isOnline,
    isSyncing,
    addMessage,
    clearMessages
  } = useOfflineQueue(saveMessage, sendChatMessage);
  
  const {
    isSupported: isPushSupported,
    permission: pushPermission,
    requestPermission: requestPushPermission
  } = usePushNotifications();

  // Check connection on mount
  useEffect(() => {
    const checkOnline = async () => {
      if (!isSupabaseConfigured) {
        setConnectionStatus('offline');
        return;
      }
      const isConnected = await checkConnection();
      setConnectionStatus(isConnected ? 'online' : 'offline');
    };
    
    checkOnline();
    
    // Check connection periodically
    const interval = setInterval(checkOnline, 30000);
    return () => clearInterval(interval);
  }, []);

  // Update connection status when online/offline changes
  useEffect(() => {
    setConnectionStatus(isOnline ? 'online' : 'offline');
  }, [isOnline]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Handle voice transcript changes
  useEffect(() => {
    if (transcript && !isListening) {
      setInputText(transcript);
      setShowVoiceMode(false);
    }
  }, [transcript, isListening]);

  // Clear error messages after 5 seconds
  useEffect(() => {
    if (errorMessage) {
      const timeout = setTimeout(() => setErrorMessage(null), 5000);
      return () => clearTimeout(timeout);
    }
  }, [errorMessage]);

  // Request notification permission on first load
  useEffect(() => {
    if (isPushSupported && pushPermission === 'default') {
      requestPushPermission();
    }
  }, [isPushSupported, pushPermission, requestPushPermission]);

  // Handle sending a message
  const handleSendMessage = useCallback(async () => {
    const content = inputText.trim();
    if (!content || isLoading) return;

    // Clear input
    setInputText('');
    resetTranscript();
    
    // Add user message locally
    addMessage(content, 'user');
    
    // If offline and Supabase configured, message is queued
    if (!isOnline && isSupabaseConfigured) {
      setErrorMessage('Message saved. Will send when back online.');
      return;
    }

    setIsLoading(true);

    try {
      let response: string;
      
      if (isSupabaseConfigured) {
        // Get recent messages for context
        const recentMessages = messages.slice(-5).map(m => ({
          role: m.role,
          content: m.content
        }));

        // Send to AI
        const result = await sendChatMessage([
          ...recentMessages,
          { role: 'user', content }
        ]);
        response = result.response;

        if (result.error) {
          setErrorMessage('Having trouble connecting. Please try again.');
        }
      } else {
        // Demo mode - use local responses
        await new Promise(resolve => setTimeout(resolve, 500)); // Simulate delay
        response = getDemoResponse(content);
      }

      // Add AI response
      addMessage(response, 'assistant');
    } catch (error) {
      console.error('Error sending message:', error);
      setErrorMessage('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [inputText, isLoading, isOnline, messages, addMessage, resetTranscript]);

  // Handle voice input toggle
  const handleVoiceToggle = useCallback(() => {
    if (isListening) {
      stopListening();
      if (transcript) {
        setInputText(transcript);
        setShowVoiceMode(false);
      }
    } else {
      resetTranscript();
      startListening();
    }
  }, [isListening, transcript, startListening, stopListening, resetTranscript]);

  // Handle FaceTime call
  const handleFaceTime = useCallback(() => {
    window.location.href = `facetime://${ROB_FACETIME_NUMBER}`;
  }, []);

  // Handle clear chat
  const handleClearChat = useCallback(() => {
    if (confirm('Clear all messages? This cannot be undone.')) {
      clearMessages();
    }
  }, [clearMessages]);

  // Handle key press in input
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  // Format timestamp for display
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-GB', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="logo">
            <div className="logo-icon">
              <span className="robot-face">:)</span>
            </div>
            <div className="logo-text">
              <h1>Digital Rob</h1>
              <p>Young Ideas & Henmores Operations Assistant</p>
            </div>
          </div>
        </div>
        
        <div className="header-right">
          {/* Demo mode indicator */}
          {!isSupabaseConfigured && (
            <div className="demo-badge">
              <Settings size={16} />
              <span>Demo Mode</span>
            </div>
          )}

          {/* Connection Status */}
          <div className={`status-badge ${connectionStatus}`}>
            {connectionStatus === 'online' ? (
              <>
                <Wifi size={16} />
                <span>System Online</span>
              </>
            ) : connectionStatus === 'offline' ? (
              <>
                <WifiOff size={16} />
                <span>Offline</span>
              </>
            ) : (
              <>
                <RefreshCw size={16} className="spin" />
                <span>Checking...</span>
              </>
            )}
          </div>

          {/* Sync indicator */}
          {isSyncing && (
            <div className="sync-badge">
              <RefreshCw size={16} className="spin" />
              <span>Syncing...</span>
            </div>
          )}

          {/* Queue indicator */}
          {queuedMessages.length > 0 && (
            <div className="queue-badge">
              <AlertCircle size={16} />
              <span>{queuedMessages.length} queued</span>
            </div>
          )}

          {/* Setup button (demo mode) */}
          {!isSupabaseConfigured && (
            <button 
              className="icon-button"
              onClick={() => setShowSetupModal(true)}
              title="Setup"
              aria-label="Setup"
            >
              <Settings size={24} />
            </button>
          )}

          {/* Clear chat button */}
          <button 
            className="icon-button"
            onClick={handleClearChat}
            title="Clear chat"
            aria-label="Clear chat"
          >
            <Trash2 size={24} />
          </button>

          {/* Emergency FaceTime button */}
          <button 
            className="emergency-button"
            onClick={handleFaceTime}
            title="Emergency FaceTime Rob"
          >
            <Phone size={20} />
            <span>Emergency: FaceTime Rob</span>
          </button>
        </div>
      </header>

      {/* Error banner */}
      {errorMessage && (
        <div className="error-banner">
          <AlertCircle size={20} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Voice error */}
      {voiceError && isListening && (
        <div className="voice-error">
          <VolumeX size={20} />
          <span>{voiceError}</span>
        </div>
      )}

      {/* Setup Modal */}
      {showSetupModal && (
        <div className="modal-overlay" onClick={() => setShowSetupModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>Setup Required</h2>
            <p>This app needs Supabase configuration to work fully.</p>
            <ol>
              <li>Create a free account at <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a></li>
              <li>Create a new project</li>
              <li>Run the SQL migration in <code>supabase/migrations/001_initial_schema.sql</code></li>
              <li>Deploy the Edge Function in <code>supabase/functions/chat/</code></li>
              <li>Add your credentials to <code>.env</code> file</li>
              <li>Redeploy the app</li>
            </ol>
            <p>See <code>DEPLOYMENT_GUIDE.md</code> for detailed instructions.</p>
            <button className="modal-close" onClick={() => setShowSetupModal(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Messages area */}
      <main className="messages-container">
        {/* Welcome message */}
        {messages.length === 0 && (
          <div className="welcome-message">
            <div className="message assistant-message">
              <div className="message-avatar">
                <span className="robot-face">:)</span>
              </div>
              <div className="message-content">
                <p>Hello! I am Digital Rob. How can I help you in the shop today?</p>
                <span className="message-time">{formatTime(new Date().toISOString())}</span>
              </div>
            </div>
          </div>
        )}

        {/* Message list */}
        {messages.map((message) => (
          <div 
            key={message.id} 
            className={`message ${message.role === 'user' ? 'user-message' : 'assistant-message'}`}
          >
            <div className="message-avatar">
              {message.role === 'assistant' ? (
                <span className="robot-face">:)</span>
              ) : (
                <span className="user-icon">You</span>
              )}
            </div>
            <div className="message-content">
              <p>{message.content}</p>
              <div className="message-meta">
                <span className="message-time">{formatTime(message.createdAt)}</span>
                {!message.synced && (
                  <span className="unsynced-indicator">Not synced</span>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="message assistant-message loading">
            <div className="message-avatar">
              <span className="robot-face">:)</span>
            </div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* Input area */}
      <footer className="input-container">
        {/* Voice mode toggle */}
        <div className="input-mode-toggle">
          <button 
            className={`mode-button ${showVoiceMode ? 'active' : ''}`}
            onClick={() => setShowVoiceMode(true)}
          >
            <Volume2 size={20} />
            <span>Voice</span>
          </button>
          <button 
            className={`mode-button ${!showVoiceMode ? 'active' : ''}`}
            onClick={() => setShowVoiceMode(false)}
          >
            <span>ABC</span>
            <span>Type</span>
          </button>
        </div>

        {/* Voice input */}
        {showVoiceMode && isVoiceSupported && (
          <div className="voice-input-container">
            <button
              className={`voice-button ${isListening ? 'listening' : ''}`}
              onClick={handleVoiceToggle}
              aria-label={isListening ? 'Stop listening' : 'Start voice input'}
            >
              <Mic size={48} />
              <span>{isListening ? 'Listening...' : 'Tap to speak'}</span>
            </button>
            {isListening && (
              <div className="listening-indicator">
                <div className="sound-wave">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Text input */}
        {(!showVoiceMode || !isVoiceSupported) && (
          <div className="text-input-container">
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask Rob a question..."
              disabled={isLoading}
              className="text-input"
            />
            
            {/* Voice button in text mode */}
            {isVoiceSupported && (
              <button
                className={`input-voice-button ${isListening ? 'listening' : ''}`}
                onClick={handleVoiceToggle}
                aria-label="Voice input"
              >
                <Mic size={24} />
              </button>
            )}
            
            <button
              className="send-button"
              onClick={handleSendMessage}
              disabled={!inputText.trim() || isLoading}
              aria-label="Send message"
            >
              <Send size={24} />
            </button>
          </div>
        )}

        {/* Help text */}
        <p className="input-help">
          {showVoiceMode && isVoiceSupported 
            ? 'Tap the microphone and speak clearly'
            : 'Type your question or tap the microphone to speak'
          }
        </p>

        {/* Offline warning */}
        {!isOnline && isSupabaseConfigured && (
          <div className="offline-warning">
            <WifiOff size={16} />
            <span>You are offline. Messages will be sent when you reconnect.</span>
          </div>
        )}

        {/* Demo mode notice */}
        {!isSupabaseConfigured && (
          <div className="demo-notice">
            <AlertCircle size={16} />
            <span>Demo mode - limited responses. Tap settings to configure.</span>
          </div>
        )}
      </footer>
    </div>
  );
}

export default App;
