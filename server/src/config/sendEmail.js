import nodemailer from "nodemailer";

// Uses the Gmail HTTPS API because Render's free plan blocks SMTP ports.
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const TIMEOUT_MS = 15000;

const emailUser = process.env.EMAIL_USER?.trim();
const clientId = process.env.GMAIL_CLIENT_ID?.trim();
const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
const refreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();

// Only builds the message; it never opens a connection
const composer = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: "windows",
});

const requestAccessToken = async () => {
    const response = await fetch(TOKEN_URL, {
        method: "POST",
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
            grant_type: "refresh_token",
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Google login responded ${response.status}: ${await response.text()}`);
    }

    const { access_token: token, expires_in: expiresIn } = await response.json();
    tokenExpiresAt = Date.now() + (expiresIn - 60) * 1000;
    return token;
};

// Shared so that emails sent together use one token request
let tokenRequest = null;
let tokenExpiresAt = 0;

const getAccessToken = () => {
    if (!tokenRequest || Date.now() >= tokenExpiresAt) {
        tokenExpiresAt = Infinity; // until the reply says when it expires
        tokenRequest = requestAccessToken().catch((error) => {
            tokenRequest = null;
            throw error;
        });
    }
    return tokenRequest;
};

const deliver = async ({ to, subject, html, text }) => {
    const { message } = await composer.sendMail({
        from: `"Padel Pulse" <${emailUser}>`,
        to,
        subject,
        text,
        html,
    });

    const response = await fetch(SEND_URL, {
        method: "POST",
        headers: {
            authorization: `Bearer ${await getAccessToken()}`,
            "content-type": "application/json",
        },
        body: JSON.stringify({ raw: message.toString("base64url") }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Gmail responded ${response.status}: ${await response.text()}`);
    }
};

/**
 * Sends in the background and returns immediately, so a slow mail service
 * never delays an API response. Failures are logged here.
 */
export const sendEmail = async (message) => {
    if (!emailUser || !clientId || !clientSecret || !refreshToken) {
        throw new Error(
            "Email configuration is missing EMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET or GMAIL_REFRESH_TOKEN."
        );
    }

    deliver(message).catch((error) => {
        console.error(`Email "${message.subject}" failed:`, error.message);
    });
};
