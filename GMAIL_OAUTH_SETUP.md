# Gmail OAuth2 Authentication Setup Guide

## Overview
This guide explains how to set up Gmail OAuth2 authentication for your StartupHub application.

## Step 1: Create Google OAuth2 Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google+ API**:
   - Go to APIs & Services → Library
   - Search for "Google+ API"
   - Click "Enable"

4. Create OAuth2 Credentials:
   - Go to APIs & Services → Credentials
   - Click "Create Credentials" → "OAuth client ID"
   - Choose "Web application"
   - Add authorized redirect URIs:
     - `http://localhost:3000/auth/google/callback` (for development)
     - `https://yourdomain.com/auth/google/callback` (for production)
   - Copy the **Client ID** and **Client Secret**

## Step 2: Update Environment Variables

Add to your `.env` file:

```env
# Google OAuth2 (Gmail Authentication)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

Replace:
- `your_client_id_here` - with your actual Client ID
- `your_client_secret_here` - with your actual Client Secret

## Step 3: Integrate into Login/Signup Page

Add the Gmail login component to your `index.html`:

```html
<!-- In your login form section -->
<div class="oauth-container">
    <div class="oauth-divider">OR</div>
    
    <a href="/auth/google" class="gmail-btn">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <!-- Gmail icon SVG -->
        </svg>
        Sign in with Gmail
    </a>
</div>
```

See `components/gmail-login.html` for the complete component with styling.

## Step 4: Features

### OAuth Routes Available:

1. **Login with Gmail**
   - URL: `/auth/google`
   - Initiates Google OAuth flow

2. **OAuth Callback**
   - URL: `/auth/google/callback`
   - Handles authentication response
   - Creates/updates user in database
   - Redirects to dashboard with JWT token

3. **Get OAuth User Info**
   - URL: `GET /auth/oauth/user`
   - Returns: Current authenticated user data
   - Requires: Valid session

4. **Logout**
   - URL: `POST /auth/logout`
   - Clears session and logs out user

### User Flow:

1. User clicks "Sign in with Gmail" button
2. Redirected to Google login page
3. User grants permissions
4. Redirected back to `/auth/google/callback`
5. User automatically created/updated in database
6. JWT token generated
7. Redirected to dashboard with token in URL
8. Token stored in localStorage for API calls

## Step 5: Test the Integration

1. Restart your server:
   ```bash
   npm start
   ```

2. Go to http://localhost:3000
3. Click "Sign in with Gmail"
4. Sign in with your Google account
5. You should be redirected to the dashboard

## Database Schema

The `users` table now includes:
- `google_id` - Google account ID (TEXT, optional)

When a user signs up via Gmail:
- Auto-generates avatar initials from name
- Sets role to 'Founder' by default
- Password hash is set to `oauth_[google_id]` (OAuth users don't have passwords)

## Security Features

 Session-based authentication with express-session
 HTTPS-ready (redirects to `https` in production)
 Secure cookies (httpOnly, maxAge 24 hours)
 CORS protection
 Rate limiting on auth routes
 JWT tokens for API authentication

## Troubleshooting

### Issue: Callback URL mismatch error
**Solution:** Make sure the redirect URI in Google Cloud Console matches exactly:
- Development: `http://localhost:3000/auth/google/callback`
- Production: Use your actual domain

### Issue: User data not syncing
**Solution:** Ensure the database column `google_id` exists:
```javascript
ensureColumn('users', 'google_id', 'TEXT');
```
This is automatically handled in database.js

### Issue: Token not stored
**Solution:** Check that JavaScript is running on the callback page and localStorage is accessible:
```javascript
localStorage.setItem('token', token);
localStorage.setItem('userName', name);
localStorage.setItem('userEmail', email);
```

## Production Deployment

1. Update `.env` with production URLs:
   ```env
   GOOGLE_CALLBACK_URL=https://yourdomain.com/auth/google/callback
   NODE_ENV=production
   ```

2. Add production domain to Google Cloud Console authorized redirect URIs

3. Update the Gmail login button URL if behind a proxy:
   ```javascript
   const oauthUrl = `/auth/google`; // or adjust based on your setup
   ```

## API Integration

Use the authenticated user info in your frontend:

```javascript
// After OAuth login, token will be in URL
const token = new URLSearchParams(window.location.search).get('token');
localStorage.setItem('token', token);

// Use token for API calls
fetch('/api/auth/me', {
    headers: {
        'Authorization': `Bearer ${token}`
    }
});
```

## Support

For more information on Google OAuth:
- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Passport Google Strategy](http://www.passportjs.org/packages/passport-google-oauth20/)
