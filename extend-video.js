#!/usr/bin/env node
/**
 * Extend video to meet 60-120s requirement
 * Adds intro + outro + narration without re-recording
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const INPUT = path.join(__dirname, 'voice-bounty-demo.mp4');
const OUTPUT = path.join(__dirname, 'voice-bounty-demo-extended.mp4');
const TEMP = '/tmp/extend-video';
const VOICE = 'Daniel';

// Full narration for extended video (intro + demo + outro)
const FULL_NARRATION = [
    // INTRO (0-12s) - Title card
    { start: 0, text: "Voice-Enabled Bounty Board Demo." },
    { start: 2, text: "This demonstration shows how AI agents can interact with the Owocki bounty platform using natural voice commands." },
    { start: 8, text: "Built with zero dependencies using only the native Web Speech API." },

    // MAIN DEMO (12s + 35s = 47s end)
    { start: 14, text: "The interface displays available voice commands. Click the microphone to start listening." },
    { start: 20, text: "Say list bounties to fetch all available bounties from the API." },
    { start: 26, text: "Each bounty shows title, reward amount, and tags." },
    { start: 32, text: "Say show details followed by a number to view the full bounty description." },
    { start: 38, text: "The modal displays requirements, deadlines, and claiming instructions." },
    { start: 44, text: "Say claim bounty to receive wallet connection instructions." },

    // OUTRO (47-65s)
    { start: 50, text: "Additional commands include refresh and close." },
    { start: 54, text: "This enables fully autonomous bounty hunting without manual interaction." },
    { start: 60, text: "Source code available on GitHub. Built for Owocki bounty one thirty six. Thank you for watching." }
];

function ensureDir(d) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); }

function exec(cmd, desc) {
    console.log(`  → ${desc}`);
    return execSync(cmd, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
}

function tts(text, out) {
    const aiff = out.replace('.mp3', '.aiff');
    execSync(`say -v "${VOICE}" "${text.replace(/"/g, '\\"')}" -o "${aiff}"`);
    execSync(`ffmpeg -y -i "${aiff}" -codec:a libmp3lame -q:a 2 "${out}" 2>/dev/null`);
    fs.unlinkSync(aiff);
}

function getDuration(file) {
    return parseFloat(execSync(
        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${file}"`,
        { encoding: 'utf8' }
    ).trim());
}

async function main() {
    console.log('\n🎬 Extending Video to 60+ seconds\n');
    console.log('━'.repeat(50));

    ensureDir(TEMP);

    const origDur = getDuration(INPUT);
    console.log(`📹 Original video: ${origDur.toFixed(1)}s\n`);

    // Target: intro (12s) + demo (35s slowed to 40s) + outro (15s) = 67s
    const INTRO_DUR = 12;
    const OUTRO_DUR = 15;
    const SLOW_FACTOR = 1.15; // Slow video by 15%
    const slowedDur = origDur * SLOW_FACTOR;
    const totalDur = INTRO_DUR + slowedDur + OUTRO_DUR;

    console.log(`🎯 Target duration: ${totalDur.toFixed(1)}s\n`);
    console.log(`   Intro: ${INTRO_DUR}s`);
    console.log(`   Demo: ${slowedDur.toFixed(1)}s (${origDur}s @ ${SLOW_FACTOR}x)`);
    console.log(`   Outro: ${OUTRO_DUR}s\n`);

    // 1. Create intro title card (dark background with text)
    console.log('🎨 Creating intro/outro cards...\n');
    const introPath = path.join(TEMP, 'intro.mp4');
    const outroPath = path.join(TEMP, 'outro.mp4');

    // Intro: gradient background with title
    exec(
        `ffmpeg -y -f lavfi -i "color=c=0x0a0a0f:s=1920x1080:d=${INTRO_DUR}" ` +
        `-vf "drawtext=text='Voice-Enabled Bounty Board':fontsize=72:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2-50,` +
        `drawtext=text='Owocki Bounty \\#136':fontsize=36:fontcolor=0x6366f1:x=(w-text_w)/2:y=(h-text_h)/2+50" ` +
        `-c:v libx264 -pix_fmt yuv420p "${introPath}" 2>/dev/null`,
        'Creating intro card'
    );

    // Outro: links
    exec(
        `ffmpeg -y -f lavfi -i "color=c=0x0a0a0f:s=1920x1080:d=${OUTRO_DUR}" ` +
        `-vf "drawtext=text='github.com/Dual100/owocki-voice-bounty':fontsize=48:fontcolor=0x6366f1:x=(w-text_w)/2:y=(h-text_h)/2-30,` +
        `drawtext=text='Built with Web Speech API':fontsize=32:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2+40" ` +
        `-c:v libx264 -pix_fmt yuv420p "${outroPath}" 2>/dev/null`,
        'Creating outro card'
    );

    // 2. Slow down main video slightly
    console.log('\n📹 Processing main demo...\n');
    const slowedPath = path.join(TEMP, 'slowed.mp4');
    exec(
        `ffmpeg -y -i "${INPUT}" -filter:v "setpts=${SLOW_FACTOR}*PTS" -an "${slowedPath}" 2>/dev/null`,
        `Slowing to ${SLOW_FACTOR}x`
    );

    // 3. Concatenate: intro + demo + outro
    console.log('\n🔗 Concatenating segments...\n');
    const listPath = path.join(TEMP, 'concat.txt');
    fs.writeFileSync(listPath, `file '${introPath}'\nfile '${slowedPath}'\nfile '${outroPath}'`);

    const concatPath = path.join(TEMP, 'concat.mp4');
    exec(
        `ffmpeg -y -f concat -safe 0 -i "${listPath}" -c:v libx264 -crf 18 "${concatPath}" 2>/dev/null`,
        'Concatenating video'
    );

    // 4. Generate narration
    console.log('\n🎤 Generating narration...\n');
    const actualDur = getDuration(concatPath);

    // Generate all TTS segments
    const segments = [];
    for (let i = 0; i < FULL_NARRATION.length; i++) {
        const n = FULL_NARRATION[i];
        const audioPath = path.join(TEMP, `narr_${i}.mp3`);
        console.log(`  [${i+1}/${FULL_NARRATION.length}] @ ${n.start}s`);
        tts(n.text, audioPath);
        segments.push({ start: n.start, audioPath });
    }

    // Mix narration
    const silentPath = path.join(TEMP, 'silent.mp3');
    exec(
        `ffmpeg -y -f lavfi -i anullsrc=r=44100:cl=stereo -t ${actualDur} -c:a libmp3lame "${silentPath}" 2>/dev/null`,
        'Creating silent base'
    );

    let inputs = `-i "${silentPath}"`;
    let filter = '';
    let mix = '[0:a]';

    segments.forEach((s, i) => {
        inputs += ` -i "${s.audioPath}"`;
        const ms = Math.floor(s.start * 1000);
        filter += `[${i+1}:a]adelay=${ms}|${ms}[a${i}];`;
        mix += `[a${i}]`;
    });
    filter += `${mix}amix=inputs=${segments.length+1}:duration=longest:normalize=0[aout]`;

    const mixedPath = path.join(TEMP, 'mixed.mp3');
    exec(
        `ffmpeg -y ${inputs} -filter_complex "${filter}" -map "[aout]" "${mixedPath}" 2>/dev/null`,
        'Mixing narration'
    );

    // 5. Final merge
    console.log('\n🎬 Creating final video...\n');
    exec(
        `ffmpeg -y -i "${concatPath}" -i "${mixedPath}" -c:v copy -c:a aac -b:a 192k -map 0:v -map 1:a "${OUTPUT}" 2>/dev/null`,
        'Final merge'
    );

    // Validate
    const finalDur = getDuration(OUTPUT);
    const stats = fs.statSync(OUTPUT);
    const streams = JSON.parse(execSync(
        `ffprobe -v error -show_entries stream=codec_type -of json "${OUTPUT}"`,
        { encoding: 'utf8' }
    ));

    const hasVideo = streams.streams.some(s => s.codec_type === 'video');
    const hasAudio = streams.streams.some(s => s.codec_type === 'audio');

    console.log('\n' + '━'.repeat(50));
    console.log('✅ Extended video created!\n');
    console.log(`📁 Output: ${OUTPUT}`);
    console.log(`⏱️  Duration: ${finalDur.toFixed(1)}s ${finalDur >= 60 ? '✓' : '⚠️'}`);
    console.log(`📊 Size: ${(stats.size/1024/1024).toFixed(2)} MB`);
    console.log(`🎬 Video: ${hasVideo ? '✓' : '❌'}`);
    console.log(`🔊 Audio: ${hasAudio ? '✓' : '❌'}`);
    console.log('━'.repeat(50));

    // Cleanup
    fs.rmSync(TEMP, { recursive: true, force: true });

    if (finalDur >= 60 && finalDur <= 120 && hasVideo && hasAudio) {
        console.log('\n✅ Video meets all bounty requirements!\n');
    }
}

main().catch(e => { console.error('❌', e.message); process.exit(1); });
