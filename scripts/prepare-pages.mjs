import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const albums=JSON.parse(await readFile('src/data/albums.json','utf8'));
const html=await readFile('dist/index.html','utf8');
const paths=['cv','projects','albums','about','gallery','studio','contact',...albums.map(a=>'albums/'+a.id)];
for(const route of paths){await mkdir('dist/'+route,{recursive:true});await writeFile('dist/'+route+'/index.html',html.replace('https://xinshu.info/"','https://xinshu.info/'+route+'"'));}
// Pages resolves extensionless URLs to matching .html files before directories.
// Serve the app in these aliases to avoid self-redirect loops.
for(const route of ['cv','projects'])await writeFile('dist/'+route+'.html',html.replace('https://xinshu.info/"','https://xinshu.info/'+route+'"'));
for(const [old,to] of Object.entries({'insights.html':'/albums/','about.html':'/cv/'})){await writeFile('dist/'+old,`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${to}"><link rel="canonical" href="https://xinshu.info${to}"><a href="${to}">Continue</a>`);}
await writeFile('dist/404.html',html);
await writeFile('dist/.nojekyll','');
await writeFile('dist/CNAME','xinshu.info\n');
// /fretcase/ is a page of its own and comes from public/fretcase as it is. Its scripts get a mark that changes with what is in them,
// because Pages lets a browser keep files for ten minutes, and a new page must not run with an old script.
let page=await readFile('dist/fretcase/index.html','utf8');
for(const [tag,file] of page.matchAll(/<script src="([\w-]+\.js)">/g)){const mark=createHash('sha256').update(await readFile('dist/fretcase/'+file)).digest('hex').slice(0,8);page=page.replace(tag,`<script src="${file}?v=${mark}">`);}
// the same for the video and its cover: they keep their names when a new version comes, and half an old file with half a new one does not play
for(const file of ['fretcase-demo.mp4','fretcase-demo.jpg']){const mark=createHash('sha256').update(await readFile('dist/fretcase/'+file)).digest('hex').slice(0,8);page=page.replaceAll(`="${file}"`,`="${file}?v=${mark}"`);}
await writeFile('dist/fretcase/index.html',page);
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['',...paths,'fretcase/'].map(p=>'<url><loc>https://xinshu.info/'+p+'</loc></url>').join('')+'</urlset>');
for(const p of ['fonts/ArialUnicode.ttf','xinshu/Xin-Shu-CV.pdf'])await rm('dist/'+p,{force:true});
console.log('Prepared '+paths.length+' direct routes, redirects, sitemap and domain.');
