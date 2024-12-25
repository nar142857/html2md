#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { convertUrlToMd } = require('./index');

const args = process.argv.slice(2);

if (args.length === 0) {
    console.log('使用方法: html2md <url> [output-file]');
    process.exit(1);
}

const url = args[0];
const outputFile = args[1] || 'output.md';

async function main() {
    try {
        console.log(`正在转换 ${url} ...`);
        const markdown = await convertUrlToMd(url);
        
        fs.writeFileSync(outputFile, markdown, 'utf-8');
        console.log(`转换完成！结果已保存到 ${outputFile}`);
    } catch (error) {
        console.error('转换失败:', error.message);
        process.exit(1);
    }
}

main(); 