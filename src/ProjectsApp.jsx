import {useEffect} from 'react';
import PublicationDetails from './PublicationDetails.jsx';
import SiteHeader from './SiteHeader.jsx';
import data from './data/xinshu.json';
import {useLanguage} from './i18n.jsx';
import './styles/Albums.css';
import './styles/Projects.css';

function PublicationLink({url, children, className}) {
  if (!url) return children;
  return <a href={url} className={className} target="_blank" rel="noreferrer">{children}</a>;
}

function Project({paper, zh, t, first}) {
  const {title, url, figure} = paper;
  return <article id={paper.id}>
    <div className="project-figure">
      <PublicationLink url={url}>
        <img src={figure} alt={title} loading={first ? 'eager' : 'lazy'} decoding="async" />
      </PublicationLink>
    </div>
    <div>
      <h2><PublicationLink url={url}>{title}</PublicationLink></h2>
      <PublicationDetails paper={paper} zh={zh} />
      {url && <PublicationLink url={url} className="project-link">{t('VIEW PUBLICATION ↗︎','查看论文 ↗︎')}</PublicationLink>}
    </div>
  </article>;
}

export default function ProjectsApp() {
  const {t,zh}=useLanguage();
  useEffect(()=>{document.title=zh?'项目 — Xin Shu':'Projects — Xin Shu';},[zh]);
  return <main className="photography">
    <SiteHeader/>
    <div className="album-heading">
      <div>
        <p className="eyebrow">{t('HUMAN–COMPUTER INTERACTION · MUSIC · AI','人机交互 · 音乐 · 人工智能')}</p>
        <h1>{t('Projects','项目')}</h1>
      </div>
      <p>{t('Research, prototypes & publications.','研究、原型与论文。')}</p>
    </div>
    <div className="project-list">{data.projects.map((p,i) =>
      <Project key={p.id} paper={p} first={i===0} zh={zh} t={t} />)}</div>
    <footer>© {new Date().getFullYear()} Xin Shu</footer>
  </main>;
}
