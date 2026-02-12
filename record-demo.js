#!/usr/bin/env node
/**
 * Professional Voice Bounty Board Demo Recorder
 * Creates a high-quality 1-2 minute demo video
 */

const puppeteer = require('puppeteer');
const { PuppeteerScreenRecorder } = require('puppeteer-screen-recorder');
const path = require('path');

const OUTPUT_FILE = path.join(__dirname, 'voice-bounty-demo.mp4');
const DEMO_URL = 'https://dual100.github.io/owocki-voice-bounty/?demo=true';

async function recordDemo() {
    console.log('🎬 Voice-Enabled Bounty Board - Professional Demo Recording\n');
    console.log('━'.repeat(60));

    // Launch browser with visible window
    console.log('📱 Launching browser...');
    const browser = await puppeteer.launch({
        headless: false,
        args: [
            '--window-size=1920,1080',
            '--window-position=0,0',
            '--disable-web-security',
            '--autoplay-policy=no-user-gesture-required',
            '--no-sandbox',
            '--disable-setuid-sandbox'
        ],
        defaultViewport: {
            width: 1920,
            height: 1080
        }
    });

    const page = await browser.newPage();

    // High quality recorder settings
    const recorderConfig = {
        followNewTab: false,
        fps: 30,
        videoFrame: {
            width: 1920,
            height: 1080
        },
        videoCrf: 18,
        videoCodec: 'libx264',
        videoPreset: 'slow',
        aspectRatio: '16:9'
    };

    const recorder = new PuppeteerScreenRecorder(page, recorderConfig);

    try {
        console.log('🎥 Starting high-quality recording...');
        console.log(`   Output: ${OUTPUT_FILE}`);
        console.log(`   Resolution: 1920x1080 @ 30fps`);
        console.log('');

        await recorder.start(OUTPUT_FILE);

        // Navigate to demo
        console.log('🌐 Loading demo from GitHub Pages...');
        await page.goto(DEMO_URL, {
            waitUntil: 'networkidle0',
            timeout: 30000
        });

        // Wait for page to fully render
        await page.waitForSelector('#bounty-grid', { timeout: 10000 }).catch(() => {});
        console.log('✅ Page loaded successfully');

        // Demo duration - 70 seconds for a ~1 min video
        const demoDuration = 70000;
        console.log(`\n⏱️  Recording for ${demoDuration / 1000} seconds...`);
        console.log('   Demo is running automatically with simulated voice commands');
        console.log('');

        // Progress updates
        const startTime = Date.now();
        const progressInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            const remaining = Math.floor((demoDuration - (Date.now() - startTime)) / 1000);
            if (remaining > 0) {
                process.stdout.write(`\r   ⏳ Elapsed: ${elapsed}s | Remaining: ${remaining}s   `);
            }
        }, 1000);

        await new Promise(r => setTimeout(r, demoDuration));
        clearInterval(progressInterval);
        console.log('\n');

        // Stop recording
        console.log('🛑 Stopping recording...');
        await recorder.stop();

        console.log('━'.repeat(60));
        console.log('✅ Recording complete!\n');
        console.log(`📁 Video saved: ${OUTPUT_FILE}`);

        // Get file size
        const fs = require('fs');
        const stats = fs.statSync(OUTPUT_FILE);
        const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
        console.log(`📊 File size: ${fileSizeMB} MB`);
        console.log('');
        console.log('🎯 Next steps:');
        console.log('   1. Upload video to YouTube/Twitter/direct hosting');
        console.log('   2. Submit bounty with video URL');
        console.log('');

    } catch (error) {
        console.error('\n❌ Recording error:', error.message);
        throw error;
    } finally {
        await browser.close();
        console.log('🏁 Browser closed');
    }
}

// Run
console.log('\n');
recordDemo().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
