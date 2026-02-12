#!/usr/bin/env node
/**
 * Record Voice Bounty Board Demo Video
 *
 * Usage: node record-demo.js
 *
 * Requirements:
 *   npm install puppeteer puppeteer-screen-recorder
 *   ffmpeg must be installed (brew install ffmpeg)
 */

const puppeteer = require('puppeteer');
const { PuppeteerScreenRecorder } = require('puppeteer-screen-recorder');
const path = require('path');
const { spawn } = require('child_process');

const OUTPUT_FILE = path.join(__dirname, 'demo-video.mp4');
const DEMO_URL = 'http://localhost:8080?demo=true';
const RECORDING_DURATION = 60000; // 60 seconds

async function startServer() {
    return new Promise((resolve, reject) => {
        const server = spawn('python3', ['-m', 'http.server', '8080'], {
            cwd: __dirname,
            stdio: 'pipe'
        });

        server.stderr.on('data', (data) => {
            if (data.toString().includes('Serving')) {
                console.log('🌐 Server started on http://localhost:8080');
                resolve(server);
            }
        });

        setTimeout(() => resolve(server), 2000); // Fallback
    });
}

async function recordDemo() {
    console.log('🎬 Starting Voice Bounty Board Demo Recording...\n');

    // Start local server
    const server = await startServer();

    // Launch browser
    const browser = await puppeteer.launch({
        headless: false, // Need to see for demo
        args: [
            '--window-size=1280,720',
            '--disable-web-security',
            '--autoplay-policy=no-user-gesture-required'
        ],
        defaultViewport: {
            width: 1280,
            height: 720
        }
    });

    const page = await browser.newPage();

    // Configure recorder
    const recorder = new PuppeteerScreenRecorder(page, {
        fps: 30,
        ffmpeg_Path: null, // Uses system ffmpeg
        videoFrame: {
            width: 1280,
            height: 720
        },
        videoCrf: 18,
        videoCodec: 'libx264',
        videoPreset: 'ultrafast',
        audioBitrate: 128
    });

    try {
        // Start recording
        console.log('📹 Starting recording...');
        await recorder.start(OUTPUT_FILE);

        // Navigate to demo
        console.log('🌐 Loading demo page...');
        await page.goto(DEMO_URL, { waitUntil: 'networkidle0' });

        // Wait for demo to complete
        console.log(`⏳ Recording for ${RECORDING_DURATION / 1000} seconds...`);
        await new Promise(r => setTimeout(r, RECORDING_DURATION));

        // Stop recording
        await recorder.stop();
        console.log(`\n✅ Recording saved to: ${OUTPUT_FILE}`);

    } catch (error) {
        console.error('❌ Recording error:', error);
    } finally {
        await browser.close();
        server.kill();
    }
}

// Check dependencies
async function checkDependencies() {
    try {
        require('puppeteer');
        require('puppeteer-screen-recorder');
        return true;
    } catch (e) {
        console.log('📦 Installing dependencies...');
        const { execSync } = require('child_process');
        execSync('npm install puppeteer puppeteer-screen-recorder', {
            cwd: __dirname,
            stdio: 'inherit'
        });
        return true;
    }
}

// Main
(async () => {
    await checkDependencies();
    await recordDemo();
})();
