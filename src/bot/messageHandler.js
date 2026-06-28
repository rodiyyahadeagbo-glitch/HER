import { verifyAlertWithAI, parseSaleWithAI } from '../services/ai.js';
import { supabase } from '../db/supabase.js';
import { downloadMediaMessage } from '@whiskeysockets/baileys'; // Importing the media download utility from Baileys to handle image messages

/**
 * Main Message Router for Lumira Bot
 * Now accepts the raw 'msg' object from Baileys to process media images.
 */
export async function handleIncomingMessage(sock, senderNumber, msg) {
    // 1. EXTRACT TEXT OR CAPTION
    // Captures standard conversations, extended message replies, and image captions!
    const rawText = 
        msg.message?.conversation || 
        msg.message?.extendedTextMessage?.text || 
        msg.message?.imageMessage?.caption || 
        "";

    const cleanText = rawText.trim();
    const isImage = !!msg.message?.imageMessage;

    // 2. PAYMENT ALERT TRACK (.check)
    if (cleanText.toLowerCase().startsWith('.check') || (isImage && cleanText.toLowerCase().includes('.check'))) {
        // Strip out the command text prefix if it exists
        const textToAnalyze = cleanText.replace('.check', '').trim();
        await sock.sendMessage(senderNumber, { text: 'Analyzing verification details with Lumira AI... ⏳' });
        
        try {
            let aiResult;

            // Check if user sent a screenshot image
            if (isImage) {
                await sock.sendMessage(senderNumber, { text: '📷 Receipt screenshot detected! Processing image pixels...' });
                
                // Download the raw image file into a buffer chunk
                const buffer = await downloadMediaMessage(msg, 'buffer', {});
                const base64Image = buffer.toString('base64');
                
                // Pass the image string down to your services pipeline 
                // Ensure your 'verifyAlertWithAI' function handles an options object or base64 data!
                aiResult = await verifyAlertWithAI(textToAnalyze, base64Image);
            } else {
                // Regular pure text verification alert path
                aiResult = await verifyAlertWithAI(textToAnalyze);
            }
            
            // Insert into the "alerts" table exactly as requested
            await supabase.from('alerts').insert([
                {
                    trader_phone: senderNumber,
                    alert_text: textToAnalyze || (isImage ? 'Uploaded Screenshot Alert' : 'Empty Alert'),
                    verdict: aiResult.verdict || 'UNKNOWN', // 'real' or 'fake'
                    confidence: aiResult.confidence || 0,
                    timestamp: new Date()
                }
            ]);
            
            const reply = `🛡️ *Lumira Alert Verification*:\n\n` +
                          `Verdict: ${aiResult.verdict?.toUpperCase() || 'PROCESSED'}\n` +
                          `Confidence: ${aiResult.confidence || '100'}%\n` +
                          `Analysis: ${aiResult.analysis || 'Completed.'}`;
                          
            await sock.sendMessage(senderNumber, { text: reply });
        } catch (err) {
            console.error('Alert Logging Error:', err.message);
            await sock.sendMessage(senderNumber, { text: '❌ Service error checking alert.' });
        }
    }

    // 3. SALES RECORDING TRACK (.sale)
    else if (cleanText.toLowerCase().startsWith('.sale')) {
        const textToAnalyze = cleanText.replace('.sale', '').trim();
        await sock.sendMessage(senderNumber, { text: 'Processing sale record... 📝' });
        
        try {
            const aiResult = await parseSaleWithAI(textToAnalyze);
            
            // Insert into the "sales" table exactly as requested
            await supabase.from('sales').insert([
                {
                    trader_phone: senderNumber,
                    item: aiResult.item || 'Generic Item',
                    quantity: Number(aiResult.quantity) || 1,
                    amount: Number(aiResult.amount) || 0,
                    timestamp: new Date()
                }
            ]);

            await sock.sendMessage(senderNumber, { 
                text: `✅ *Sale Logged!*\n\nItem: ${aiResult.item}\nAmount: ₦${aiResult.amount}\nYour dashboard has been updated.` 
            });
        } catch (err) {
            console.error('Sales Logging Error:', err.message);
            await sock.sendMessage(senderNumber, { text: '❌ Failed to save sale entry.' });
        }
    }
    
    // 4. DEFAULT HELP RESPONSE
    else if (cleanText.toLowerCase() === 'hello' || cleanText.toLowerCase() === 'help') {
        await sock.sendMessage(senderNumber, { 
            text: '👋 Welcome to Lumira!\n\nUse *.check [text]* or send an image with *.check* in the caption to verify an alert.\nUse *.sale [details]* to log a purchase.' 
        });
    }
}