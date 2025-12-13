import { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, Shield, AlertTriangle, Zap, RefreshCw } from 'lucide-react';
import { aiAPI, securityAPI, alertAPI, threatAPI } from '@/lib/api';
import './AIBot.css';

interface Message {
    id: string;
    content: string;
    sender: 'bot' | 'user';
    timestamp: Date;
    suggestions?: string[];
}

interface SecurityData {
    score: number;
    alerts: number;
    criticalVulns: number;
    threats: number;
}

type EmotionState = 'happy' | 'neutral' | 'alert' | 'critical';

const AIBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isAnimatingIn, setIsAnimatingIn] = useState(true);
    const [isWaving, setIsWaving] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [emotion, setEmotion] = useState<EmotionState>('neutral');
    const [securityData, setSecurityData] = useState<SecurityData>({
        score: 0,
        alerts: 0,
        criticalVulns: 0,
        threats: 0
    });
    const [hasNewAlerts, setHasNewAlerts] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [chatAnimating, setChatAnimating] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Initialize with welcome message based on security status
    useEffect(() => {
        const initBot = async () => {
            await fetchSecurityData();
        };
        initBot();
    }, []);

    // Pop-in animation on mount
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsAnimatingIn(false);
            setIsWaving(true);
            setTimeout(() => setIsWaving(false), 1500);
        }, 600);
        return () => clearTimeout(timer);
    }, []);

    // Fetch security data and set emotion
    const fetchSecurityData = async () => {
        try {
            // Fetch multiple data sources in parallel
            const [scoreRes, alertsRes, threatsRes] = await Promise.allSettled([
                securityAPI.getScore(),
                alertAPI.getAll(),
                threatAPI.getStats()
            ]);

            const score = scoreRes.status === 'fulfilled' ? (scoreRes.value.data?.score ?? 50) : 50;
            const alerts = alertsRes.status === 'fulfilled' ? (scoreRes.value.data?.length ?? 0) : 0;
            const criticalVulns = threatsRes.status === 'fulfilled' ? (threatsRes.value.data?.critical ?? 0) : 0;

            setSecurityData({
                score,
                alerts,
                criticalVulns,
                threats: alerts
            });

            // Set emotion based on security score
            if (score < 30) {
                setEmotion('happy');
            } else if (score < 60) {
                setEmotion('neutral');
            } else if (score < 80) {
                setEmotion('alert');
            } else {
                setEmotion('critical');
            }

            // Set welcome message based on status
            const welcomeMsg = getWelcomeMessage(score, criticalVulns);
            setMessages([{
                id: '1',
                content: welcomeMsg,
                sender: 'bot',
                timestamp: new Date(),
                suggestions: ['Security Status', 'Run Scan', 'View Threats']
            }]);

            if (criticalVulns > 0 || score >= 70) {
                setHasNewAlerts(true);
            }

        } catch (error) {
            console.log('Could not fetch security data, using defaults');
            setMessages([{
                id: '1',
                content: "Hello! I'm CodeX AI, your security assistant. I can help you analyze threats, run scans, and provide security recommendations. How can I help?",
                sender: 'bot',
                timestamp: new Date(),
                suggestions: ['Security Status', 'Run Scan', 'Help']
            }]);
        }
    };

    const getWelcomeMessage = (score: number, criticalVulns: number): string => {
        if (criticalVulns > 0) {
            return `⚠️ Alert! I've detected ${criticalVulns} critical vulnerability${criticalVulns > 1 ? 'ies' : 'y'} in your network. Your security score is ${score}/100. Would you like me to provide details?`;
        } else if (score >= 80) {
            return `🚨 Warning: Your network security score is ${score}/100 (high risk). I recommend running a full security analysis immediately.`;
        } else if (score >= 60) {
            return `⚠️ Your security score is ${score}/100 (moderate risk). There are some issues that need attention. How can I help?`;
        } else if (score >= 30) {
            return `Your network is looking stable with a security score of ${score}/100. I'm here to help with any security questions!`;
        } else {
            return `✅ Excellent! Your network security score is ${score}/100. Everything looks secure. Need help with anything?`;
        }
    };

    // Refresh security data periodically
    useEffect(() => {
        const interval = setInterval(fetchSecurityData, 60000); // Every 60s
        return () => clearInterval(interval);
    }, []);

    // Auto-scroll to bottom of messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const toggleChat = () => {
        if (isOpen) {
            setChatAnimating(true);
            setTimeout(() => {
                setIsOpen(false);
                setChatAnimating(false);
            }, 150);
        } else {
            setIsOpen(true);
            setChatAnimating(true);
            setHasNewAlerts(false);
            setTimeout(() => setChatAnimating(false), 200);
        }
    };

    const handleSendMessage = async (customMessage?: string) => {
        const messageToSend = customMessage || inputValue.trim();
        if (!messageToSend || isThinking) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            content: messageToSend,
            sender: 'user',
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInputValue('');
        setIsThinking(true);

        try {
            // Check for special commands
            const lowerMsg = messageToSend.toLowerCase();

            if (lowerMsg.includes('security status') || lowerMsg.includes('status')) {
                // Provide live security status
                await fetchSecurityData();
                const statusMsg: Message = {
                    id: (Date.now() + 1).toString(),
                    content: `📊 **Current Security Status:**\n• Score: ${securityData.score}/100\n• Active Alerts: ${securityData.alerts}\n• Critical Issues: ${securityData.criticalVulns}\n\nYour network is ${securityData.score < 50 ? 'secure' : 'at risk'}. Would you like detailed analysis?`,
                    sender: 'bot',
                    timestamp: new Date(),
                    suggestions: ['Analyze Network', 'View Alerts', 'Get Recommendations']
                };
                setMessages(prev => [...prev, statusMsg]);
            } else if (lowerMsg.includes('analyze') || lowerMsg.includes('network scan')) {
                // Trigger network analysis
                try {
                    const { data } = await aiAPI.analyzeNetwork();
                    const analysisMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        content: `🔍 **Network Analysis Complete:**\n• Overall Risk: ${data.riskLevel?.toUpperCase() || 'UNKNOWN'}\n• Devices at Risk: ${data.devicesByRisk?.critical || 0} critical, ${data.devicesByRisk?.high || 0} high\n• Top Threats: ${data.topThreats?.slice(0, 3).map((t: any) => t.title).join(', ') || 'None detected'}\n\n${data.recommendations?.[0]?.message || 'Continue monitoring your network.'}`,
                        sender: 'bot',
                        timestamp: new Date(),
                        suggestions: ['More Details', 'Run Full Scan', 'View Recommendations']
                    };
                    setMessages(prev => [...prev, analysisMsg]);
                } catch {
                    const errorMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        content: "I couldn't complete the network analysis right now. The backend service may need authentication. Try running a scan from the Scan Engine page.",
                        sender: 'bot',
                        timestamp: new Date(),
                        suggestions: ['Security Status', 'Help']
                    };
                    setMessages(prev => [...prev, errorMsg]);
                }
            } else if (lowerMsg.includes('recommend') || lowerMsg.includes('tips') || lowerMsg.includes('suggestion')) {
                // Get recommendations
                try {
                    const { data } = await aiAPI.getRecommendations();
                    const recList = data?.slice(0, 3).map((r: any) => `• ${r.title}: ${r.description}`).join('\n') || 'No specific recommendations at this time.';
                    const recMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        content: `💡 **Security Recommendations:**\n${recList}`,
                        sender: 'bot',
                        timestamp: new Date(),
                        suggestions: ['Apply Fixes', 'Run Scan', 'View All']
                    };
                    setMessages(prev => [...prev, recMsg]);
                } catch {
                    // Fallback recommendations
                    const fallbackMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        content: "💡 **General Security Tips:**\n• Run regular network scans\n• Keep firmware updated\n• Close unnecessary open ports\n• Monitor for unusual traffic patterns",
                        sender: 'bot',
                        timestamp: new Date()
                    };
                    setMessages(prev => [...prev, fallbackMsg]);
                }
            } else {
                // Use AI chat endpoint
                try {
                    const { data } = await aiAPI.chat(messageToSend, { securityScore: securityData.score });
                    const botMessage: Message = {
                        id: (Date.now() + 1).toString(),
                        content: data.message || "I'm here to help with security analysis and recommendations.",
                        sender: 'bot',
                        timestamp: new Date(),
                        suggestions: data.suggestions || []
                    };
                    setMessages(prev => [...prev, botMessage]);
                } catch {
                    // Intelligent fallback response
                    const fallbackResponse = generateFallbackResponse(messageToSend);
                    const fallbackMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        content: fallbackResponse.message,
                        sender: 'bot',
                        timestamp: new Date(),
                        suggestions: fallbackResponse.suggestions
                    };
                    setMessages(prev => [...prev, fallbackMsg]);
                }
            }
        } catch (error) {
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                content: "I'm having trouble connecting. Please check if the backend is running.",
                sender: 'bot',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsThinking(false);
        }
    };

    const generateFallbackResponse = (message: string): { message: string; suggestions: string[] } => {
        const lower = message.toLowerCase();

        if (lower.includes('vulnerab') || lower.includes('cve')) {
            return {
                message: "I can help analyze vulnerabilities in your network. Check the AI Report page for detailed device analysis, or run a network scan to discover new issues.",
                suggestions: ['Run Scan', 'View AI Report', 'Security Status']
            };
        } else if (lower.includes('scan')) {
            return {
                message: "You can initiate network scans from the Scan Engine page. I recommend running regular scans to detect new devices and vulnerabilities.",
                suggestions: ['Go to Scan Engine', 'Security Status']
            };
        } else if (lower.includes('alert') || lower.includes('threat')) {
            return {
                message: `Currently tracking ${securityData.alerts} alerts and ${securityData.criticalVulns} critical issues. Visit the Intruder Feed for real-time threat monitoring.`,
                suggestions: ['View Intruder Feed', 'Analyze Network']
            };
        } else if (lower.includes('help')) {
            return {
                message: "I can help you with:\n• Security status checks\n• Network analysis\n• Vulnerability insights\n• Security recommendations\n\nJust ask me anything!",
                suggestions: ['Security Status', 'Analyze Network', 'Get Recommendations']
            };
        }

        return {
            message: "I'm your AI security assistant. I can help with security analysis, threat detection, and recommendations. What would you like to know?",
            suggestions: ['Security Status', 'Run Scan', 'Help']
        };
    };

    const handleSuggestionClick = (suggestion: string) => {
        handleSendMessage(suggestion);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // Get emotion-specific colors for SVG
    const getEmotionColors = () => {
        switch (emotion) {
            case 'happy':
                return { primary: '#00ff88', secondary: '#00ffcc', eye: '#00ff88' };
            case 'neutral':
                return { primary: '#00d4ff', secondary: '#00ffff', eye: '#00d4ff' };
            case 'alert':
                return { primary: '#ffaa00', secondary: '#ffcc00', eye: '#ffaa00' };
            case 'critical':
                return { primary: '#ff4444', secondary: '#ff6666', eye: '#ff4444' };
        }
    };

    const colors = getEmotionColors();

    // Futuristic Robot SVG - Compact
    const BotSVG = ({ size = 60 }: { size?: number }) => (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="46" stroke={colors.primary} strokeWidth="1" opacity="0.25" />
            <circle cx="50" cy="50" r="40" fill="url(#bg-gradient)" />

            {/* Robot head */}
            <rect x="30" y="28" width="40" height="34" rx="7" fill="url(#head-gradient)" stroke={colors.primary} strokeWidth="1.2" />

            {/* Antenna */}
            <line x1="50" y1="28" x2="50" y2="18" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
            <circle cx="50" cy="14" r="3.5" fill={colors.primary}>
                <animate attributeName="opacity" values="1;0.4;1" dur="2s" repeatCount="indefinite" />
            </circle>

            {/* Eyes */}
            <ellipse cx="40" cy="42" rx="5" ry="6" fill="#0a0f1a" />
            <ellipse cx="60" cy="42" rx="5" ry="6" fill="#0a0f1a" />
            <ellipse cx="40" cy="42" rx="3.5" ry="4.5" fill={colors.eye}>
                <animate attributeName="opacity" values="1;0.6;1" dur="1.5s" repeatCount="indefinite" />
            </ellipse>
            <ellipse cx="60" cy="42" rx="3.5" ry="4.5" fill={colors.eye}>
                <animate attributeName="opacity" values="1;0.6;1" dur="1.5s" repeatCount="indefinite" />
            </ellipse>
            <circle cx="38.5" cy="40.5" r="1.2" fill="white" opacity="0.8" />
            <circle cx="58.5" cy="40.5" r="1.2" fill="white" opacity="0.8" />

            {/* Mouth */}
            {emotion === 'happy' && (
                <path d="M42 52 Q50 58 58 52" stroke={colors.primary} strokeWidth="1.8" strokeLinecap="round" fill="none" />
            )}
            {emotion === 'neutral' && (
                <line x1="42" y1="53" x2="58" y2="53" stroke={colors.primary} strokeWidth="1.8" strokeLinecap="round" />
            )}
            {emotion === 'alert' && (
                <path d="M42 55 Q50 51 58 55" stroke={colors.primary} strokeWidth="1.8" strokeLinecap="round" fill="none" />
            )}
            {emotion === 'critical' && (
                <path d="M42 56 Q50 50 58 56" stroke={colors.primary} strokeWidth="1.8" strokeLinecap="round" fill="none" />
            )}

            {/* Side panels */}
            <rect x="23" y="38" width="5" height="14" rx="2.5" fill="url(#panel-gradient)" stroke={colors.primary} strokeWidth="0.4" />
            <rect x="72" y="38" width="5" height="14" rx="2.5" fill="url(#panel-gradient)" stroke={colors.primary} strokeWidth="0.4" />

            {/* Body */}
            <path d="M38 62 L42 70 L58 70 L62 62" stroke={colors.primary} strokeWidth="1.2" strokeLinecap="round" fill="url(#body-gradient)" />

            <defs>
                <radialGradient id="bg-gradient" cx="50%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#1a2535" />
                    <stop offset="100%" stopColor="#0a0f1a" />
                </radialGradient>
                <linearGradient id="head-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#2a3a4a" />
                    <stop offset="50%" stopColor="#1a2535" />
                    <stop offset="100%" stopColor="#0f1520" />
                </linearGradient>
                <linearGradient id="panel-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1a2535" />
                    <stop offset="100%" stopColor="#2a3a4a" />
                </linearGradient>
                <linearGradient id="body-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#1a2535" />
                    <stop offset="100%" stopColor="#0a0f1a" />
                </linearGradient>
            </defs>
        </svg>
    );

    const getEmotionIcon = () => {
        switch (emotion) {
            case 'happy': return <Shield className="w-2.5 h-2.5" />;
            case 'neutral': return <Sparkles className="w-2.5 h-2.5" />;
            case 'alert': return <AlertTriangle className="w-2.5 h-2.5" />;
            case 'critical': return <Zap className="w-2.5 h-2.5" />;
        }
    };

    const getAlertBannerType = () => {
        if (securityData.criticalVulns > 0) return 'critical';
        if (securityData.score >= 70) return 'warning';
        if (securityData.score < 30) return 'success';
        return null;
    };

    const alertBannerType = getAlertBannerType();

    return (
        <div className="ai-bot-container">
            {/* Chat Panel */}
            {isOpen && (
                <div className={`ai-bot-chat-panel ${chatAnimating ? (isOpen ? 'chat-expanding' : 'chat-collapsing') : ''}`}>
                    {/* Header */}
                    <div className="chat-header">
                        <div className="chat-header-info">
                            <div className="chat-header-avatar">
                                <BotSVG size={32} />
                            </div>
                            <div className="chat-header-text">
                                <h3>CodeX AI</h3>
                                <span>{isThinking ? 'Analyzing...' : `Score: ${securityData.score}/100`}</span>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                            <button className="chat-close-btn" onClick={fetchSecurityData} title="Refresh">
                                <RefreshCw size={14} />
                            </button>
                            <button className="chat-close-btn" onClick={toggleChat}>
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Alert Banner */}
                    {alertBannerType && (
                        <div className={`chat-alert-banner ${alertBannerType === 'warning' ? 'warning' : alertBannerType === 'success' ? 'success' : ''}`}>
                            {alertBannerType === 'critical' && <><AlertTriangle size={12} /> {securityData.criticalVulns} critical issue{securityData.criticalVulns > 1 ? 's' : ''} detected</>}
                            {alertBannerType === 'warning' && <><AlertTriangle size={12} /> Network at elevated risk</>}
                            {alertBannerType === 'success' && <><Shield size={12} /> Network secure</>}
                        </div>
                    )}

                    {/* Messages */}
                    <div className="chat-messages">
                        {messages.map((msg) => (
                            <div key={msg.id}>
                                <div className={`chat-message chat-message-${msg.sender}`}>
                                    {msg.content.split('\n').map((line, i) => (
                                        <span key={i}>{line}<br /></span>
                                    ))}
                                </div>
                                {msg.sender === 'bot' && msg.suggestions && msg.suggestions.length > 0 && (
                                    <div className="chat-suggestions">
                                        {msg.suggestions.map((sug, i) => (
                                            <button key={i} className="suggestion-btn" onClick={() => handleSuggestionClick(sug)}>
                                                {sug}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {isThinking && (
                            <div className="chat-message chat-message-bot">
                                <div className="thinking-indicator">
                                    <span className="thinking-dot"></span>
                                    <span className="thinking-dot"></span>
                                    <span className="thinking-dot"></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Actions */}
                    <div className="quick-actions">
                        <button className="quick-action-btn" onClick={() => handleSendMessage('Security Status')}>
                            📊 Status
                        </button>
                        <button className="quick-action-btn" onClick={() => handleSendMessage('Analyze Network')}>
                            🔍 Analyze
                        </button>
                        <button className="quick-action-btn" onClick={() => handleSendMessage('Get Recommendations')}>
                            💡 Tips
                        </button>
                    </div>

                    {/* Input */}
                    <div className="chat-input-container">
                        <input
                            type="text"
                            className="chat-input"
                            placeholder="Ask about security..."
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={handleKeyPress}
                            disabled={isThinking}
                        />
                        <button
                            className="chat-send-btn"
                            onClick={() => handleSendMessage()}
                            disabled={!inputValue.trim() || isThinking}
                        >
                            <Send size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Bot Avatar */}
            <div
                className={`ai-bot-avatar 
          ${isAnimatingIn ? 'ai-bot-pop-in' : 'ai-bot-floating'} 
          ${isWaving ? 'ai-bot-waving' : ''} 
          ${isThinking ? 'ai-bot-thinking' : ''}
          ai-bot-${emotion}`}
                onClick={toggleChat}
                title="Click to chat with CodeX AI"
            >
                <BotSVG />
                {hasNewAlerts && !isOpen && <div className="notification-dot" />}
                <div className={`security-badge security-badge-${emotion}`}>
                    {getEmotionIcon()}
                </div>
            </div>
        </div>
    );
};

export default AIBot;
