#!/usr/bin/env node
/**
 * Professional Voice Narration Generator
 * Adds AI-generated TTS narration to demo videos
 *
 * Uses: macOS 'say' command + ffmpeg
 * Output: Professional demo video with voice narration
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const VIDEO_PATH = path.join(__dirname, 'voice-bounty-demo.mp4');
const OUTPUT_PATH = path.join(__dirname, 'voice-bounty-demo-narrated.mp4');
const TEMP_DIR = '/tmp/voice-narration';
const VOICE = 'Daniel'; // Professional British voice

// Narration script with timestamps (in seconds)
// Matches the demo flow: intro -> list bounties -> show details -> claim
const NARRATION_SCRIPT = [
    {
        start: 0,
        text: "Welcome to the Voice-Enabled Bounty Board Demo. This application lets AI agents interact with the Owocki bounty board using natural voice commands."
    },
    {
        start: 6,
        text: "The interface uses the Web Speech API for both speech recognition and text-to-speech synthesis. No external dependencies required."
    },
    {
        start: 12,
        text: "Let's demonstrate the voice commands. First, we'll list all available bounties by saying: list bounties."
    },
    {
        start: 18,
        text: "The system fetches real-time data from the Owocki bounty board API and reads out each bounty with its reward amount."
    },
    {
        start: 24,
        text: "Now let's get details on a specific bounty. We say: show details one."
    },
    {
        start: 28,
        text: "The modal displays full bounty information including description, requirements, and reward. The system reads this aloud."
    },
    {
        start: 33,
        text: "This voice interface enables autonomous agents to discover and claim bounties hands-free. Built for Owocki bounty number one thirty-six."
    }
];

// Utility functions
function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function exec(cmd, description) {
    console.log(`  → ${description}`);
    try {
        return execSync(cmd, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
        console.error(`    Error: ${e.message}`);
        throw e;
    }
}

function generateTTSSegment(text, outputPath, voice = VOICE) {
    const aiffPath = outputPath.replace('.mp3', '.aiff');

    // Generate with macOS say
    execSync(`say -v "${voice}" "${text.replace(/"/g, '\\"')}" -o "${aiffPath}"`, {
        encoding: 'utf8'
    });

    // Convert to MP3
    execSync(`ffmpeg -y -i "${aiffPath}" -codec:a libmp3lame -qscale:a 2 "${outputPath}" 2>/dev/null`, {
        encoding: 'utf8'
    });

    // Get duration
    const durationOutput = execSync(
        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${outputPath}"`,
        { encoding: 'utf8' }
    );

    // Cleanup
    fs.unlinkSync(aiffPath);

    return parseFloat(durationOutput.trim());
}

function getVideoDuration(videoPath) {
    const output = execSync(
        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`,
        { encoding: 'utf8' }
    );
    return parseFloat(output.trim());
}

async function main() {
    console.log('\n🎬 Voice Narration Generator\n');
    console.log('━'.repeat(50));

    // Check prerequisites
    if (!fs.existsSync(VIDEO_PATH)) {
        console.error(`❌ Video not found: ${VIDEO_PATH}`);
        process.exit(1);
    }

    const videoDuration = getVideoDuration(VIDEO_PATH);
    console.log(`📹 Input video: ${videoDuration.toFixed(1)}s\n`);

    // Setup
    ensureDir(TEMP_DIR);

    // Generate TTS segments
    console.log('🎤 Generating voice narration segments...\n');
    const segments = [];

    for (let i = 0; i < NARRATION_SCRIPT.length; i++) {
        const segment = NARRATION_SCRIPT[i];
        const audioPath = path.join(TEMP_DIR, `segment_${i}.mp3`);

        console.log(`  [${i + 1}/${NARRATION_SCRIPT.length}] @ ${segment.start}s`);
        console.log(`     "${segment.text.substring(0, 50)}..."`);

        const duration = generateTTSSegment(segment.text, audioPath);
        segments.push({
            ...segment,
            audioPath,
            duration
        });

        console.log(`     ✓ Duration: ${duration.toFixed(1)}s\n`);
    }

    // Create complex filter for ffmpeg
    console.log('🔧 Building audio mix...\n');

    // Generate silent base audio matching video length
    const silentPath = path.join(TEMP_DIR, 'silent.mp3');
    exec(
        `ffmpeg -y -f lavfi -i anullsrc=r=44100:cl=stereo -t ${videoDuration} -codec:a libmp3lame "${silentPath}" 2>/dev/null`,
        'Creating silent base track'
    );

    // Build ffmpeg filter complex
    let filterInputs = `-i "${silentPath}"`;
    let filterComplex = '';
    let mixInputs = '[0:a]';

    segments.forEach((seg, i) => {
        filterInputs += ` -i "${seg.audioPath}"`;
        // Delay each segment to its start time (in milliseconds)
        filterComplex += `[${i + 1}:a]adelay=${Math.floor(seg.start * 1000)}|${Math.floor(seg.start * 1000)}[a${i}];`;
        mixInputs += `[a${i}]`;
    });

    // Mix all audio tracks
    filterComplex += `${mixInputs}amix=inputs=${segments.length + 1}:duration=longest[aout]`;

    const mixedAudioPath = path.join(TEMP_DIR, 'mixed_narration.mp3');
    exec(
        `ffmpeg -y ${filterInputs} -filter_complex "${filterComplex}" -map "[aout]" "${mixedAudioPath}" 2>/dev/null`,
        'Mixing narration tracks'
    );

    // Combine video with narration
    console.log('\n🎥 Combining video with narration...\n');
    exec(
        `ffmpeg -y -i "${VIDEO_PATH}" -i "${mixedAudioPath}" -c:v copy -c:a aac -map 0:v:0 -map 1:a:0 -shortest "${OUTPUT_PATH}" 2>/dev/null`,
        'Merging video and audio'
    );

    // Verify output
    const outputDuration = getVideoDuration(OUTPUT_PATH);
    const outputStats = fs.statSync(OUTPUT_PATH);
    const outputSizeMB = (outputStats.size / (1024 * 1024)).toFixed(2);

    // Verify audio stream exists
    const streamInfo = execSync(
        `ffprobe -v error -show_streams -select_streams a "${OUTPUT_PATH}" 2>&1 | head -5`,
        { encoding: 'utf8' }
    );
    const hasAudio = streamInfo.includes('codec_type=audio');

    console.log('\n' + '━'.repeat(50));
    console.log('✅ Narration added successfully!\n');
    console.log(`📁 Output: ${OUTPUT_PATH}`);
    console.log(`⏱️  Duration: ${outputDuration.toFixed(1)}s`);
    console.log(`📊 Size: ${outputSizeMB} MB`);
    console.log(`🔊 Audio: ${hasAudio ? '✓ Present' : '✗ Missing!'}`);

    // Cleanup temp files
    console.log('\n🧹 Cleaning up temp files...');
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });

    console.log('\n🎯 Next steps:');
    console.log('   1. Review the video with audio');
    console.log('   2. Upload to GitHub releases');
    console.log('   3. Update bounty submission\n');

    if (!hasAudio) {
        console.error('⚠️  WARNING: Audio track not detected in output!');
        process.exit(1);
    }
}

main().catch(err => {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
});
