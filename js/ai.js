// StartupHub AI - Frontend Integration with Gemini
// Call these functions from your dashboard

const AI_BASE_URL = '/api/ai';

// ==================== STARTUP PITCH GENERATOR ====================

async function generatePitch(startupName, description, targetMarket = '', fundingGoal = 0) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return { success: false, error: 'Please log in first.' };
        }

        const response = await fetch(`${AI_BASE_URL}/generate-pitch`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                startupName,
                description,
                targetMarket,
                fundingGoal
            })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Pitch generation error:', error);
        return { success: false, error: error.message };
    }
}

// ==================== BUSINESS PLAN GENERATOR ====================

async function generateBusinessPlan(startupName, industry, targetAudience = '', budget = 0) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return { success: false, error: 'Please log in first.' };
        }

        const response = await fetch(`${AI_BASE_URL}/generate-business-plan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                startupName,
                industry,
                targetAudience,
                budget
            })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Business plan error:', error);
        return { success: false, error: error.message };
    }
}

// ==================== MARKET ANALYSIS ====================

async function generateMarketAnalysis(product, targetMarket, competitors = '') {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return { success: false, error: 'Please log in first.' };
        }

        const response = await fetch(`${AI_BASE_URL}/market-analysis`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                product,
                targetMarket,
                competitors
            })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Market analysis error:', error);
        return { success: false, error: error.message };
    }
}

// ==================== AI CHATBOT ====================

async function sendChatMessage(message) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return { success: false, error: 'Please log in first.' };
        }

        const response = await fetch(`${AI_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ message })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Chat error:', error);
        return { success: false, error: error.message };
    }
}

// Clear chat history
async function clearChatHistory() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return { success: false, error: 'Please log in first.' };
        }

        const response = await fetch(`${AI_BASE_URL}/clear-chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Clear chat error:', error);
        return { success: false, error: error.message };
    }
}

// ==================== EXAMPLE USAGE ====================

// Example: Generate Pitch
// const pitchResult = await generatePitch(
//     'TechStartup Inc',
//     'An AI-powered platform for startup management',
//     'Startup founders and entrepreneurs',
//     500000
// );
// if (pitchResult.success) {
//     console.log('Generated Pitch:', pitchResult.pitch);
// }

// Example: Generate Business Plan
// const planResult = await generateBusinessPlan(
//     'TechStartup Inc',
//     'Software/SaaS',
//     'Startup founders, small businesses',
//     100000
// );
// if (planResult.success) {
//     console.log('Generated Business Plan:', planResult.businessPlan);
// }

// Example: Market Analysis
// const analysisResult = await generateMarketAnalysis(
//     'AI Startup Management Platform',
//     'Startup & Entrepreneurship',
//     'Carta, Pulley, Fondo'
// );
// if (analysisResult.success) {
//     console.log('Market Analysis:', analysisResult.analysis);
// }

// Example: Chat with AI
// const chatResult = await sendChatMessage('How should I value my startup?');
// if (chatResult.success) {
//     console.log('AI Reply:', chatResult.reply);
// }
