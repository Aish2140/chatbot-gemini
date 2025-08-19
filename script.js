// Configuration
const API_KEY = 'AIzaSyCBJVJVKZVMniliwyvU06s8XsmUiU3XOMs';
const API_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${API_KEY}`;

// DOM Elements
const themeToggle = document.getElementById('themeToggle');
const messagesArea = document.getElementById('messagesArea');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const clearChatBtn = document.getElementById('clearChatBtn');
const characterCounter = document.getElementById('characterCounter');
const loadingContainer = document.getElementById('loadingContainer');

// State
let conversationHistory = [];
let isLoading = false;

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    initializeEventListeners();
    loadChatHistory();
    updateCharacterCounter();
});

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('bee-blossom-theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark');
    }
}

function toggleTheme() {
    document.body.classList.toggle('dark');
    const currentTheme = document.body.classList.contains('dark') ? 'dark' : 'light';
    localStorage.setItem('bee-blossom-theme', currentTheme);
    
    // Add a little animation feedback
    themeToggle.style.transform = 'scale(0.95)';
    setTimeout(() => {
        themeToggle.style.transform = 'scale(1)';
    }, 150);
}

// Event Listeners
function initializeEventListeners() {
    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);
    
    // Send message
    sendBtn.addEventListener('click', sendMessage);
    
    // Enter key to send (Shift+Enter for new line)
    messageInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Auto-resize textarea
    messageInput.addEventListener('input', function() {
        updateCharacterCounter();
        autoResizeTextarea();
    });
    
    // Clear chat
    clearChatBtn.addEventListener('click', clearChat);
}

// Character counter
function updateCharacterCounter() {
    const length = messageInput.value.length;
    const maxLength = messageInput.getAttribute('maxlength');
    characterCounter.textContent = `${length} / ${maxLength}`;
    
    if (length > maxLength * 0.9) {
        characterCounter.style.color = '#ef4444';
    } else {
        characterCounter.style.color = 'var(--text-light)';
    }
}

// Auto-resize textarea
function autoResizeTextarea() {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
}

// Send message function
async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message || isLoading) return;
    
    // Disable input and show loading
    setLoadingState(true);
    
    // Add user message to UI
    addMessage(message, 'user');
    
    // Clear input
    messageInput.value = '';
    updateCharacterCounter();
    autoResizeTextarea();
    
    try {
        // Call Gemini API
        const response = await callGeminiAPI(message);
        
        // Add Gemini response to UI
        addMessage(response, 'gemini');
        
        // Update conversation history
        conversationHistory.push(
            { role: 'user', content: message },
            { role: 'gemini', content: response }
        );
        
        // Save to localStorage
        saveChatHistory();
        
    } catch (error) {
        console.error('Error calling Gemini API:', error);
        addMessage('Sorry, I encountered an error while processing your request. Please try again! 🌸', 'gemini', true);
    } finally {
        setLoadingState(false);
    }
}

// Call Gemini API
async function callGeminiAPI(message) {
    const requestBody = {
        contents: [{
            parts: [{
                text: message
            }]
        }]
    };
    
    const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
        return data.candidates[0].content.parts[0].text;
    } else {
        throw new Error('Unexpected API response format');
    }
}

// Add message to UI
function addMessage(text, sender, isError = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    bubbleDiv.textContent = text;
    
    messageDiv.appendChild(bubbleDiv);
    
    // Add copy button for Gemini messages
    if (sender === 'gemini') {
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'message-actions';
        
        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.innerHTML = '📋 Copy';
        copyBtn.addEventListener('click', () => copyToClipboard(text, copyBtn));
        
        actionsDiv.appendChild(copyBtn);
        messageDiv.appendChild(actionsDiv);
    }
    
    // Remove welcome message if it exists
    const welcomeMessage = messagesArea.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }
    
    messagesArea.appendChild(messageDiv);
    scrollToBottom();
}

// Copy to clipboard
async function copyToClipboard(text, button) {
    try {
        await navigator.clipboard.writeText(text);
        const originalText = button.innerHTML;
        button.innerHTML = '✅ Copied!';
        button.style.color = '#10b981';
        
        setTimeout(() => {
            button.innerHTML = originalText;
            button.style.color = '';
        }, 2000);
    } catch (error) {
        console.error('Failed to copy text:', error);
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        button.innerHTML = '✅ Copied!';
        setTimeout(() => {
            button.innerHTML = '📋 Copy';
        }, 2000);
    }
}

// Scroll to bottom
function scrollToBottom() {
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Set loading state
function setLoadingState(loading) {
    isLoading = loading;
    sendBtn.disabled = loading;
    messageInput.disabled = loading;
    
    if (loading) {
        loadingContainer.classList.add('show');
        scrollToBottom();
    } else {
        loadingContainer.classList.remove('show');
    }
}

// Clear chat
function clearChat() {
    if (confirm('Are you sure you want to clear the chat history? 🌸')) {
        messagesArea.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">🌸🐝🌸</div>
                <p>Welcome to Bee & Blossom Chat! Ask me anything and I'll help you out. 🌻</p>
            </div>
        `;
        
        conversationHistory = [];
        localStorage.removeItem('bee-blossom-chat-history');
        
        // Add a little feedback animation
        clearChatBtn.style.transform = 'scale(0.95)';
        setTimeout(() => {
            clearChatBtn.style.transform = 'scale(1)';
        }, 150);
    }
}

// Save chat history
function saveChatHistory() {
    try {
        localStorage.setItem('bee-blossom-chat-history', JSON.stringify(conversationHistory));
    } catch (error) {
        console.warn('Failed to save chat history:', error);
    }
}

// Load chat history
function loadChatHistory() {
    try {
        const savedHistory = localStorage.getItem('bee-blossom-chat-history');
        if (savedHistory) {
            conversationHistory = JSON.parse(savedHistory);
            
            // Remove welcome message
            const welcomeMessage = messagesArea.querySelector('.welcome-message');
            if (welcomeMessage && conversationHistory.length > 0) {
                welcomeMessage.remove();
            }
            
            // Restore messages
            conversationHistory.forEach(msg => {
                addMessage(msg.content, msg.role === 'user' ? 'user' : 'gemini');
            });
        }
    } catch (error) {
        console.warn('Failed to load chat history:', error);
        conversationHistory = [];
    }
}

// Add some easter eggs and enhancements
document.addEventListener('keydown', function(e) {
    // Konami code easter egg (up, up, down, down, left, right, left, right, B, A)
    // Just kidding! Let's add a simple one: Ctrl + Shift + B for bee mode
    if (e.ctrlKey && e.shiftKey && e.key === 'B') {
        document.body.style.animation = 'buzz 0.5s ease-in-out 3';
        setTimeout(() => {
            document.body.style.animation = '';
        }, 1500);
    }
});

// Add a subtle parallax effect to floating elements
window.addEventListener('mousemove', function(e) {
    const beeIcons = document.querySelectorAll('.bee-icon, .flower-icon');
    const mouseX = e.clientX / window.innerWidth;
    const mouseY = e.clientY / window.innerHeight;
    
    beeIcons.forEach((icon, index) => {
        const factor = (index % 2 === 0 ? 1 : -1) * 10;
        icon.style.transform = `translate(${mouseX * factor}px, ${mouseY * factor}px) rotate(${mouseX * 5}deg)`;
    });
});

// Add touch support for mobile devices
let touchStartY = 0;
messagesArea.addEventListener('touchstart', function(e) {
    touchStartY = e.touches[0].clientY;
});

messagesArea.addEventListener('touchmove', function(e) {
    // Prevent bounce scrolling when reaching the top/bottom
    const scrollTop = messagesArea.scrollTop;
    const scrollHeight = messagesArea.scrollHeight;
    const height = messagesArea.clientHeight;
    const deltaY = e.touches[0].clientY - touchStartY;
    
    if ((scrollTop === 0 && deltaY > 0) || (scrollTop === scrollHeight - height && deltaY < 0)) {
        e.preventDefault();
    }
});

// Performance optimization: debounce resize events
let resizeTimeout;
window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        scrollToBottom();
    }, 100);
});

console.log('🐝🌸 Bee & Blossom Chat initialized! Welcome! 🌸🐝');