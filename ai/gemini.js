// Google Gemini AI Configuration
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || 'your_api_key_here';
const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

// ==================== STARTUP PITCH GENERATOR ====================

async function generateStartupPitch(startupName, description, targetMarket, fundingGoal) {
    try {
        const prompt = `
You are a pitch deck expert. Generate a compelling startup pitch for:

Startup Name: ${startupName}
Description: ${description}
Target Market: ${targetMarket}
Funding Goal: $${fundingGoal}

Create a structured pitch with:
1. Hook (1-2 lines)
2. Problem Statement
3. Solution (3-4 lines)
4. Target Market Size
5. Business Model
6. Competitive Advantage
7. Financial Projections

Keep it concise and persuasive.
`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return { success: true, pitch: response.text() };
    } catch (error) {
        console.error('Pitch generation error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== BUSINESS PLAN GENERATOR ====================

async function generateBusinessPlan(startupName, industry, targetAudience, budget) {
    try {
        const prompt = `
Create a detailed business plan for a startup with these details:

Startup: ${startupName}
Industry: ${industry}
Target Audience: ${targetAudience}
Initial Budget: $${budget}

Structure the plan with:
1. Executive Summary
2. Company Description & Mission
3. Market Analysis
4. Organization & Management
5. Service/Product Description
6. Marketing & Sales Strategy
7. Financial Projections (12-month forecast)
8. Funding Requirements
9. Risk Analysis & Mitigation

Format it as a professional business plan.
`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return { success: true, businessPlan: response.text() };
    } catch (error) {
        console.error('Business plan error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== MARKET ANALYSIS GENERATOR ====================

async function generateMarketAnalysis(product, targetMarket, competitors) {
    try {
        const prompt = `
Provide a detailed market analysis for:

Product: ${product}
Target Market: ${targetMarket}
Known Competitors: ${competitors}

Include:
1. Market Size & Growth Rate
2. Market Trends
3. Target Customer Profile
4. Competitive Landscape Analysis
5. Market Entry Strategy
6. SWOT Analysis
7. Revenue Opportunities
8. Potential Risks & Challenges

Use real data and examples where applicable.
`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return { success: true, analysis: response.text() };
    } catch (error) {
        console.error('Market analysis error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== COMPETITOR INTELLIGENCE ====================

async function generateCompetitorAnalysis(competitor) {
    try {
        const prompt = `
You are a rigorous startup competitive-intelligence analyst.
Analyze the competitor named below using your reliable knowledge.

Competitor: ${competitor}
Analysis date: ${new Date().toISOString().slice(0, 10)}

Return ONLY valid JSON with these string fields:
{
  "overview": "short factual overview",
  "strengths": "key strengths and moats",
  "weaknesses": "limitations or vulnerabilities",
  "opportunities": "market gaps and opportunities for a new entrant",
  "threats": "threats this competitor creates",
  "pricing": "known pricing approach; say unknown if not reliable",
  "differentiation": "specific wedge a startup could pursue"
}

Do not invent current prices, market share, customers, or financial figures.
Clearly say when information may be outdated or uncertain. Keep each field concise.
`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const rawText = response.text().replace(/^```json\s*|\s*```$/gi, '').trim();
        const analysis = JSON.parse(rawText);

        return { success: true, analysis };
    } catch (error) {
        console.error('Competitor analysis error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== AI CHATBOT ====================

const conversationHistory = new Map(); // Store conversation per user

async function chatWithAI(userId, userMessage) {
    try {
        // Get or create conversation history for this user
        if (!conversationHistory.has(userId)) {
            conversationHistory.set(userId, []);
        }

        const history = conversationHistory.get(userId);

        // Build conversation context
        const conversationContext = history
            .map((msg, idx) => `${idx % 2 === 0 ? 'User' : 'Assistant'}: ${msg}`)
            .join('\n');

        const systemPrompt = `You are StartupHub AI, a helpful business advisor for entrepreneurs and startup founders. 
You provide insights on business strategy, funding, market analysis, and startup growth.
Keep responses concise and actionable.`;

        const fullPrompt = conversationContext 
            ? `${systemPrompt}\n\n${conversationContext}\nUser: ${userMessage}` 
            : `${systemPrompt}\n\nUser: ${userMessage}`;

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const aiReply = response.text();

        // Store in conversation history (limit to last 20 messages)
        history.push(userMessage);
        history.push(aiReply);
        if (history.length > 20) {
            history.shift();
            history.shift();
        }

        return { success: true, reply: aiReply };
    } catch (error) {
        console.error('Chat error:', error.message);
        return { success: false, error: error.message };
    }
}

// Clear conversation history
function clearChatHistory(userId) {
    conversationHistory.delete(userId);
}

module.exports = {
    generateStartupPitch,
    generateBusinessPlan,
    generateMarketAnalysis,
    generateCompetitorAnalysis,
    chatWithAI,
    clearChatHistory
};
