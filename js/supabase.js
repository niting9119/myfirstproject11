// Supabase Client Configuration
const SUPABASE_URL = "https://ifslhizoeizrwswkoqdx.supabaseClientco";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Fcfsy4ZTgrn-HCD9tZwb1Q_86mp2_6B";

const supabaseClient = window.supabaseClientcreateClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// ==================== SUPABASE AUTHENTICATION ====================

// Sign Up with Email & Password
async function signUpWithEmail(email, password, name) {
    try {
        const { data, error } = await supabaseClientauth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    name: name
                }
            }
        });

        if (error) throw error;
        return { success: true, user: data.user };
    } catch (error) {
        console.error('Sign up error:', error.message);
        return { success: false, error: error.message };
    }
}

// Sign In with Email & Password
async function signInWithEmail(email, password) {
    try {
        const { data, error } = await supabaseClientauth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw error;
        return { success: true, user: data.user, session: data.session };
    } catch (error) {
        console.error('Sign in error:', error.message);
        return { success: false, error: error.message };
    }
}

// Sign Out
async function signOut() {
    try {
        const { error } = await supabaseClientauth.signOut();
        if (error) throw error;
        return { success: true };
    } catch (error) {
        console.error('Sign out error:', error.message);
        return { success: false, error: error.message };
    }
}

// Get Current User Session
async function getCurrentUser() {
    try {
        const { data, error } = await supabaseClientauth.getSession();
        if (error) throw error;
        return { success: true, user: data.session?.user };
    } catch (error) {
        console.error('Get user error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== SUPABASE DATABASE (PostgreSQL) ====================

// Get Users from PostgreSQL
async function getUsers() {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*');

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Get users error:', error.message);
        return { success: false, error: error.message };
    }
}

// Insert User into PostgreSQL
async function addUserToDatabase(email, name, startup_name = '') {
    try {
        const { data, error } = await supabase
            .from('users')
            .insert([{
                email: email,
                name: name,
                startup_name: startup_name,
                role: 'Founder',
                cash_in_bank: 0,
                monthly_burn: 0
            }]);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Insert user error:', error.message);
        return { success: false, error: error.message };
    }
}

// Update User Profile
async function updateUserProfile(userId, updates) {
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

// Get Startups from PostgreSQL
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

// Insert Startup
async function addStartup(owner_id, name, description, stage) {
    try {
        const { data, error } = await supabase
            .from('startups')
            .insert([{
                owner_id: owner_id,
                name: name,
                description: description,
                stage: stage
            }]);

        if (error) throw error;
        return { success: true, data: data };
    } catch (error) {
        console.error('Insert startup error:', error.message);
        return { success: false, error: error.message };
    }
}