// Supabase Server-Side Configuration with PostgreSQL
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL = process.env.SUPABASE_URL || "https://ifslhizoeizrwswkoqdx.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."; // Add your service role key to .env

// Initialize Supabase client with service role key (server-side only)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// ==================== USER OPERATIONS ====================

// Get user by email
async function getUserByEmail(email) {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();

        if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows found
        return { success: true, user: data };
    } catch (error) {
        console.error('Get user error:', error.message);
        return { success: false, error: error.message };
    }
}

// Create user in PostgreSQL
async function createUserInDatabase(userId, email, name, startupName = '') {
    try {
        const { data, error } = await supabase
            .from('users')
            .insert([{
                id: userId,
                email: email,
                name: name,
                startup_name: startupName,
                role: 'Founder',
                cash_in_bank: 0,
                monthly_burn: 0
            }]);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Create user error:', error.message);
        return { success: false, error: error.message };
    }
}

// Update user in PostgreSQL
async function updateUser(userId, updates) {
    try {
        const { data, error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', userId);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Update user error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== STARTUP OPERATIONS ====================

// Get all startups
async function getStartups() {
    try {
        const { data, error } = await supabase
            .from('startups')
            .select('*');

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Get startups error:', error.message);
        return { success: false, error: error.message };
    }
}

// Create startup
async function createStartup(ownerId, name, description, stage) {
    try {
        const { data, error } = await supabase
            .from('startups')
            .insert([{
                owner_id: ownerId,
                name: name,
                description: description,
                stage: stage
            }]);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Create startup error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== METRICS OPERATIONS ====================

// Get metrics for user
async function getUserMetrics(userId) {
    try {
        const { data, error } = await supabase
            .from('metrics')
            .select('*')
            .eq('user_id', userId);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Get metrics error:', error.message);
        return { success: false, error: error.message };
    }
}

// Add metric entry
async function addMetric(userId, metricType, value) {
    try {
        const { data, error } = await supabase
            .from('metrics')
            .insert([{
                user_id: userId,
                metric_type: metricType,
                value: value
            }]);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Add metric error:', error.message);
        return { success: false, error: error.message };
    }
}

module.exports = {
    supabase,
    getUserByEmail,
    createUserInDatabase,
    updateUser,
    getStartups,
    createStartup,
    getUserMetrics,
    addMetric
};
