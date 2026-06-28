import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

// Pull the AI service URL from environment variables, with a fallback to a default URL
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'https://lumira-9hoj.onrender.com';

/**
 * Sends message text and optional image data to Lumira AI to verify if a payment alert is real or fake
 * @param {string} textContent - The raw message from WhatsApp
 * @param {string|null} base64Image - Optional base64 string of the receipt screenshot
 * @returns {Promise<object>} - The AI classification result
 */
export async function verifyAlertWithAI(textContent, base64Image = null) {
    try {
        console.log(`🚀 [AI SERVICE]: Routing request to /verify-alert...`);
        
        // 1. Set up the body payload with required text key
        const payload = {
            alert_text: textContent || ".check"
        };

        // 2. Safely attach the base64 image data under the key 'image' if it exists
        if (base64Image) {
            payload.image = base64Image;
        }

        const response = await axios.post(`${AI_SERVICE_URL}/verify-alert`, payload);
        return response.data; // Returns the structured JSON verdict from the AI engineer
    } catch (error) {
        console.error('❌ AI Service Verification Error:', error.message);
        throw error;
    }
}

/**
 * Sends text to the Lumira AI to parse a product sale log
 * @param {string} textContent - The raw chat order details
 * @returns {Promise<object>} - The parsed items, quantities, and totals
 */
export async function parseSaleWithAI(textContent) {
    try {
        console.log(`📦 [AI SERVICE]: Routing text to /parse-sale...`);
        const response = await axios.post(`${AI_SERVICE_URL}/parse-sale`, {
            message: textContent
        });
        return response.data;
    } catch (error) {
        console.error('❌ AI Service Parsing Error:', error.message);
        throw error;
    }
}