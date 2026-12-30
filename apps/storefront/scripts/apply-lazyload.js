#!/usr/bin/env node
/**
 * One-time helper: convert static HTML images to lazy-load markup
 * and inject vanilla-lazyload CDN scripts.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HTML_DIR = ROOT;
const SKIP_DIRS = new Set(['referensi', 'assets', 'scripts', 'node_modules']);

const LAZYLOAD_CDN = 'https://cdn.jsdelivr.net/npm/vanilla-lazyload@19.1.3/dist/lazyload.min.js';
const LAZYLOAD_INIT = 'assets/js/lazyload-init.js';
const SCRIPT_BLOCK = [
    '    <script src="' + LAZYLOAD_CDN + '"></script>',
    '    <script src="' + LAZYLOAD_INIT + '"></script>',
    ''
].join('\n');

function listHtmlFiles(dir) {
    const results = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (SKIP_DIRS.has(entry.name)) continue;
            results.push(...listHtmlFiles(path.join(dir, entry.name)));
            continue;
        }
        if (entry.isFile() && entry.name.endsWith('.html')) {
            results.push(path.join(dir, entry.name));
        }
    }
    return results;
}

function shouldSkipBlock(blockHtml) {
    return (
        /class=["'][^"']*loader-page/i.test(blockHtml) ||
        /<header[\s>]/i.test(blockHtml)
    );
}

function transformImgTag(attrs) {
    if (
        /\bdata-src=/i.test(attrs) ||
        /\bdata-no-lazy\b/i.test(attrs) ||
        /\blogo-img\b/i.test(attrs)
    ) {
        return '<img' + attrs + '>';
    }

    if (!/\bsrc=/i.test(attrs) || /\bsrc=["']\s*["']/i.test(attrs)) {
        return '<img' + attrs + '>';
    }

    let next = attrs.replace(/\bsrc=/i, 'data-src=');

    if (/\bclass=/i.test(next)) {
        next = next.replace(/\bclass=(["'])([^"']*)\1/i, function (_m, quote, classes) {
            if (/\blazy\b/.test(classes)) {
                return 'class=' + quote + classes + quote;
            }
            return 'class=' + quote + 'lazy ' + classes + quote;
        });
    } else {
        next = ' class="lazy"' + next;
    }

    return '<img' + next + '>';
}

function transformPictureBlock(match) {
    if (shouldSkipBlock(match)) {
        return match;
    }

    let inner = match.replace(/<source([^>]*?)\ssrcset=/gi, '<source$1 data-srcset=');
    inner = inner.replace(/<img([^>]*?)>/gi, function (_full, attrs) {
        return transformImgTag(attrs);
    });

    return inner;
}

function transformHtml(html) {
    const scripts = [];
    let safeHtml = html.replace(/<script[\s\S]*?<\/script>/gi, function (block) {
        scripts.push(block);
        return '<!--__TS_SCRIPT_' + (scripts.length - 1) + '__-->';
    });

    safeHtml = safeHtml.replace(/<picture>[\s\S]*?<\/picture>/gi, transformPictureBlock);
    safeHtml = safeHtml.replace(/<img([^>]*?)>/gi, function (_full, attrs) {
        return transformImgTag(attrs);
    });

    safeHtml = safeHtml.replace(/<!--__TS_SCRIPT_(\d+)__-->/g, function (_m, index) {
        return scripts[Number(index)];
    });

    return safeHtml;
}

function injectScripts(html) {
    if (html.includes('lazyload-init.js')) {
        return html;
    }

    const markers = [
        '<script src="assets/js/custom.js"',
        '<script src="assets/js/add.js"',
        '<script src="assets/js/bootstrap.bundle.min.js"',
        '<script src="assets/js/qris-scanner.js"',
        '<script src="assets/js/pwa-services.js"'
    ];

    for (const marker of markers) {
        const idx = html.indexOf(marker);
        if (idx !== -1) {
            return html.slice(0, idx) + SCRIPT_BLOCK + html.slice(idx);
        }
    }

    return html.replace('</body>', SCRIPT_BLOCK + '</body>');
}

function processFile(filePath) {
    const original = fs.readFileSync(filePath, 'utf8');
    let next = transformHtml(original);
    next = injectScripts(next);

    if (next !== original) {
        fs.writeFileSync(filePath, next, 'utf8');
        console.log('Updated:', path.relative(ROOT, filePath));
    }
}

listHtmlFiles(HTML_DIR).forEach(processFile);
